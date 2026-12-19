import io
import logging
from typing import Dict, List

from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decrypt_document_envelope
from app.integrations.aws_s3.service import get_storage_backend
from app.modules.approvals.models import (
    Approval,
    ApprovalDecision,
    ApprovalDocument,
    ApprovalWorkflowStep,
)
from app.modules.organizations.models import Organization
from app.modules.users.models import User

logger = logging.getLogger(__name__)


def _image_bytes_to_pdf_page(img_bytes: bytes, title: str) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    page_w, page_h = A4

    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor("#17212B"))
    c.drawString(1.5 * cm, page_h - 1.5 * cm, f"Attachment: {title}")

    pil_img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    img_buf = io.BytesIO()
    pil_img.save(img_buf, format="JPEG", quality=92)
    img_buf.seek(0)

    max_w = page_w - 3 * cm
    max_h = page_h - 3.5 * cm
    c.drawImage(
        ImageReader(img_buf),
        1.5 * cm,
        1.5 * cm,
        width=max_w,
        height=max_h,
        preserveAspectRatio=True,
        anchor="c",
    )
    c.showPage()
    c.save()
    return buf.getvalue()


def _prepare_signature_reader(sig_bytes: bytes) -> ImageReader:
    pil_img = Image.open(io.BytesIO(sig_bytes))
    if pil_img.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", pil_img.size, (255, 255, 255))
        rgba = pil_img.convert("RGBA")
        bg.paste(rgba, mask=rgba.split()[3])
        pil_img = bg
    else:
        pil_img = pil_img.convert("RGB")
    out = io.BytesIO()
    pil_img.save(out, format="PNG")
    out.seek(0)
    return ImageReader(out)


def _build_signatures_pages(
    apr: Approval,
    org_name: str,
    entries: List[dict],
) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    page_w, page_h = A4
    margin_x = 1.8 * cm
    content_w = page_w - 2 * margin_x

    def draw_header(continued: bool = False) -> float:
        y = page_h - 1.8 * cm
        c.setFont("Helvetica-Bold", 15)
        c.setFillColor(colors.HexColor("#17212B"))
        heading = (
            "Reviewer Signatures & Comments (Continued)"
            if continued
            else "Reviewer Signatures & Comments"
        )
        c.drawString(margin_x, y, heading)
        y -= 0.55 * cm
        c.setFont("Helvetica", 10)
        c.setFillColor(colors.HexColor("#526170"))
        c.drawString(margin_x, y, f"{apr.request_code}  |  {apr.title}  |  {org_name}")
        y -= 0.45 * cm
        c.drawString(margin_x, y, f"Current Status: {apr.status.replace('_', ' ').title()}")
        y -= 0.35 * cm
        c.setStrokeColor(colors.HexColor("#D5DEE7"))
        c.setLineWidth(0.8)
        c.line(margin_x, y, page_w - margin_x, y)
        return y - 0.7 * cm

    y = draw_header(continued=False)

    if not entries:
        c.setFont("Helvetica", 11)
        c.setFillColor(colors.HexColor("#526170"))
        c.drawString(margin_x, y, "No reviewer decisions have been recorded for this approval yet.")
        c.showPage()
        c.save()
        return buf.getvalue()

    sig_w = 3.5 * cm
    sig_h = 1.5 * cm

    for item in entries:
        comment_text = (item["comment"] or "").strip() or "No comment provided."
        comment_lines = simpleSplit(comment_text, "Helvetica", 9.5, content_w - 4.4 * cm)
        block_h = max(3.0 * cm, 1.8 * cm + len(comment_lines) * 0.42 * cm)

        if y - block_h < 1.8 * cm:
            c.showPage()
            y = draw_header(continued=True)

        # Card border
        c.setStrokeColor(colors.HexColor("#E4EAF0"))
        c.setFillColor(colors.HexColor("#F8FAFC"))
        c.roundRect(margin_x, y - block_h, content_w, block_h, 6, stroke=1, fill=1)

        # Left column: Reviewer info + comment
        text_x = margin_x + 0.4 * cm
        cur_y = y - 0.55 * cm
        c.setFont("Helvetica-Bold", 11)
        c.setFillColor(colors.HexColor("#17212B"))
        c.drawString(text_x, cur_y, f"{item['reviewer_name']} ({item['reviewer_role']})")

        cur_y -= 0.45 * cm
        decision_label = item["decision"].replace("_", " ").upper()
        c.setFont("Helvetica-Bold", 9)
        c.setFillColor(
            colors.HexColor("#16845B")
            if item["decision"] == "approved"
            else colors.HexColor("#C3444D")
            if item["decision"] == "rejected"
            else colors.HexColor("#A96812")
        )
        c.drawString(text_x, cur_y, f"Decision: {decision_label}   |   {item['timestamp']}")

        cur_y -= 0.5 * cm
        c.setFont("Helvetica", 9.5)
        c.setFillColor(colors.HexColor("#17212B"))
        for line in comment_lines:
            c.drawString(text_x, cur_y, line)
            cur_y -= 0.4 * cm

        # Right column: Signature box (3.5cm x 1.5cm)
        sig_x = page_w - margin_x - sig_w - 0.35 * cm
        sig_y = y - 0.4 * cm - sig_h
        c.setStrokeColor(colors.HexColor("#D5DEE7"))
        c.setFillColor(colors.white)
        c.rect(sig_x, sig_y, sig_w, sig_h, stroke=1, fill=1)

        if item["signature_bytes"] is not None:
            try:
                reader = _prepare_signature_reader(item["signature_bytes"])
                c.drawImage(
                    reader,
                    sig_x + 0.05 * cm,
                    sig_y + 0.05 * cm,
                    width=sig_w - 0.1 * cm,
                    height=sig_h - 0.1 * cm,
                    preserveAspectRatio=True,
                    anchor="c",
                )
            except Exception:
                c.setFont("Helvetica-Oblique", 8)
                c.setFillColor(colors.HexColor("#7C8996"))
                c.drawCentredString(sig_x + sig_w / 2, sig_y + sig_h / 2 - 3, "Signature not uploaded")
        else:
            c.setFont("Helvetica-Oblique", 8)
            c.setFillColor(colors.HexColor("#7C8996"))
            c.drawCentredString(sig_x + sig_w / 2, sig_y + sig_h / 2 - 3, "Signature not uploaded")

        c.setFont("Helvetica", 7.5)
        c.setFillColor(colors.HexColor("#7C8996"))
        c.drawCentredString(sig_x + sig_w / 2, sig_y - 0.32 * cm, "Reviewer Signature")

        y -= block_h + 0.45 * cm

    c.showPage()
    c.save()
    return buf.getvalue()


async def build_approval_export_pdf(db: AsyncSession, apr: Approval) -> bytes:
    org_res = await db.execute(select(Organization).where(Organization.id == apr.organization_id))
    org = org_res.scalar_one()

    docs = list(
        (
            await db.execute(
                select(ApprovalDocument)
                .where(ApprovalDocument.approval_id == apr.id)
                .order_by(ApprovalDocument.created_at.asc())
            )
        )
        .scalars()
        .all()
    )

    storage, _ = get_storage_backend()
    writer = PdfWriter()

    # 1. Original uploaded document first, followed by any additional attachments
    for doc in docs:
        try:
            raw_stored = storage.get_bytes(doc.storage_key)
            plaintext = (
                decrypt_document_envelope(raw_stored, doc.wrapped_dek_b64)
                if doc.is_encrypted and doc.wrapped_dek_b64
                else raw_stored
            )
            if doc.mime_type == "application/pdf" or doc.filename.lower().endswith(".pdf"):
                reader = PdfReader(io.BytesIO(plaintext))
                for page in reader.pages:
                    writer.add_page(page)
            elif (doc.mime_type or "").startswith("image/"):
                img_pdf = _image_bytes_to_pdf_page(plaintext, f"{doc.filename} (v{doc.version})")
                reader = PdfReader(io.BytesIO(img_pdf))
                for page in reader.pages:
                    writer.add_page(page)
        except Exception as exc:
            logger.warning("Skipping document %s during PDF export: %s", doc.id, exc)

    # 2. Reviewer decisions, comments, and saved signatures
    dec_rows = (
        await db.execute(
            select(ApprovalDecision, ApprovalWorkflowStep, User)
            .join(ApprovalWorkflowStep, ApprovalWorkflowStep.id == ApprovalDecision.step_id)
            .join(User, User.id == ApprovalDecision.reviewer_id)
            .where(ApprovalDecision.approval_id == apr.id)
            .order_by(ApprovalDecision.created_at.asc())
        )
    ).all()

    sig_cache: Dict[str, bytes | None] = {}
    entries: List[dict] = []
    for decision, step, reviewer in dec_rows:
        sig_bytes: bytes | None = None
        if reviewer.signature_image_key:
            if reviewer.signature_image_key not in sig_cache:
                try:
                    sig_cache[reviewer.signature_image_key] = storage.get_bytes(
                        reviewer.signature_image_key
                    )
                except Exception:
                    sig_cache[reviewer.signature_image_key] = None
            sig_bytes = sig_cache[reviewer.signature_image_key]

        entries.append(
            {
                "reviewer_name": step.reviewer_name or reviewer.full_name,
                "reviewer_role": step.reviewer_role,
                "decision": decision.decision,
                "comment": decision.comment or step.comment or "",
                "timestamp": decision.created_at.strftime("%d %b %Y %H:%M UTC"),
                "signature_bytes": sig_bytes,
            }
        )

    sig_pdf_bytes = _build_signatures_pages(apr, org.name, entries)
    sig_reader = PdfReader(io.BytesIO(sig_pdf_bytes))
    for page in sig_reader.pages:
        writer.add_page(page)

    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()

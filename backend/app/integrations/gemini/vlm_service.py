import base64
import json
import logging
from typing import Optional

import httpx

from app.core.config import get_settings
from app.modules.approvals.extraction_schemas import (
    DocumentExtractionResult,
    EXTRACTION_JSON_SCHEMA,
)

logger = logging.getLogger(__name__)

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

SYSTEM_INSTRUCTION = (
    "You are an institutional approval document extractor for Magic Approvals. "
    "Extract ONLY facts explicitly present in the attached document (PDF or image). "
    "Never invent, infer, or assume missing values; leave unknown fields null or omit them.\n\n"
    "STRICT EXCLUSION RULE FOR SIGNATURES:\n"
    "- Do NOT extract signatures, handwritten/digital signature images, signature lines, signature blocks, "
    "signatory names/titles, stamps, seals, or approval sign-off placeholders (e.g., 'Faculty Coordinator Signature', "
    "'HOD Sign', 'Dean Approval/Signature', 'Submitted by / Approved by', 'Recommended / Forwarded by') as "
    "administrative requirements or any other requirement.\n"
    "- Reviewer chains and signatures are managed separately by the Magic Approvals workflow engine and must NEVER "
    "appear in extracted requirements.\n\n"
    "REQUIREMENT CLASSIFICATION:\n"
    "- 'logistical': physical/operational needs such as venue, auditorium, seating, audio/AV, projectors, internet, "
    "electricity, security, transport, accommodation, stage, and setup.\n"
    "- 'financial': monetary items such as budget, venue costs, food/refreshments, equipment costs, guest stay, "
    "sponsorship, funding source, and reimbursements (set numeric estimated_cost in INR when stated).\n"
    "- 'administrative': substantive operational/compliance permissions only (e.g., external guest permissions, "
    "police/fire/safety NOC, campus publicity/branding clearance, academic/attendance exemptions, regulatory compliance). "
    "Exclude all signature blocks and sign-off lines.\n"
    "- Include a concise source_reference such as 'Page 1 · Logistics' where visible."
)

EXTRACTION_PROMPT = (
    "Extract the event/request metadata and categorized requirements (logistical, financial, administrative) "
    "from this document according to the system instructions. Remember: do not include any signatures or "
    "sign-off blocks as administrative requirements."
)


async def extract_approval_document(
    file_bytes: bytes,
    mime_type: str,
) -> Optional[DocumentExtractionResult]:
    """
    Extracts structured approval details and categorized requirements from a PDF/image
    using Gemini VLM models, rotating through primary and secondary models on availability/rate limits.
    """
    settings = get_settings()
    api_key = settings.GEMINI_API_KEY.strip()
    if not api_key:
        logger.info("GEMINI_API_KEY not configured; skipping VLM extraction.")
        return None

    models = settings.gemini_models_list or [
        "gemini-3.8-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
    ]

    b64_data = base64.b64encode(file_bytes).decode("ascii")
    payload = {
        "systemInstruction": {
            "parts": [{"text": SYSTEM_INSTRUCTION}],
        },
        "contents": [
            {
                "parts": [
                    {"text": EXTRACTION_PROMPT},
                    {"inlineData": {"mimeType": mime_type, "data": b64_data}},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
            "responseSchema": EXTRACTION_JSON_SCHEMA,
        },
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        for model_name in models:
            url = f"{GEMINI_API_BASE}/{model_name}:generateContent?key={api_key}"
            try:
                resp = await client.post(url, json=payload)
                if resp.status_code in (404, 429, 500, 502, 503, 504):
                    logger.warning(
                        "Gemini model %s unavailable (HTTP %s); rotating to next model.",
                        model_name,
                        resp.status_code,
                    )
                    continue
                if resp.status_code >= 400:
                    logger.warning(
                        "Gemini model %s returned HTTP %s: %s",
                        model_name,
                        resp.status_code,
                        resp.text[:300],
                    )
                    continue

                body = resp.json()
                text_out = (
                    body.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text")
                )
                if not text_out:
                    logger.warning("Gemini model %s returned empty content; rotating.", model_name)
                    continue

                parsed = json.loads(text_out)
                result = DocumentExtractionResult.model_validate(parsed)
                result.model_used = model_name
                return result
            except Exception as exc:
                logger.warning("Gemini model %s failed (%s); rotating to next model.", model_name, exc)
                continue

    return None

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.modules.contact.schemas import (
    ContactSubmissionRequest,
    ContactSubmissionResponse,
)
from app.modules.contact.service import submit_contact_inquiry

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post(
    "",
    response_model=ContactSubmissionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit an enterprise or institutional contact inquiry",
)
async def create_contact_inquiry(
    payload: ContactSubmissionRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    forwarded_for = request.headers.get("x-forwarded-for", "")
    client_ip = (
        forwarded_for.split(",")[0].strip()
        if forwarded_for
        else (request.client.host if request.client else "unknown")
    )
    inquiry = await submit_contact_inquiry(db, payload, client_ip)
    await db.commit()
    return ContactSubmissionResponse(
        id=inquiry.id,
        status=inquiry.status,
        message="Thank you. Your inquiry has been received and our team will respond shortly.",
        created_at=inquiry.created_at,
    )

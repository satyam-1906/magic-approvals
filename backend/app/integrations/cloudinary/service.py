import logging
from typing import Optional

import cloudinary
import cloudinary.uploader

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def is_cloudinary_configured() -> bool:
    s = get_settings()
    return bool(s.CLOUDINARY_CLOUD_NAME and s.CLOUDINARY_API_KEY and s.CLOUDINARY_API_SECRET)


def upload_public_media(
    file_bytes: bytes,
    folder: str,
    public_id: str,
) -> Optional[str]:
    """
    Upload non-confidential media (organization logos, profile avatars) to Cloudinary.
    Never use for confidential approval documents.
    """
    if not is_cloudinary_configured():
        logger.info("Cloudinary not configured; skipping media upload")
        return None

    s = get_settings()
    cloudinary.config(
        cloud_name=s.CLOUDINARY_CLOUD_NAME,
        api_key=s.CLOUDINARY_API_KEY,
        api_secret=s.CLOUDINARY_API_SECRET,
        secure=True,
    )
    result = cloudinary.uploader.upload(
        file_bytes,
        folder=f"magic-approvals/{folder}",
        public_id=public_id,
        overwrite=True,
        resource_type="image",
    )
    return result.get("secure_url")

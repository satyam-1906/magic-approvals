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

EXTRACTION_PROMPT = (
    "You are an institutional approval document extractor for Magic Approvals. "
    "Analyze the attached approval document (PDF or image) and extract ONLY facts explicitly present in the document. "
    "Do NOT invent or assume missing values; leave unknown fields null or omit them. "
    "Classify all requirements strictly into: "
    "'logistical' (venue, auditorium, seating, audio/AV, projectors, internet, electricity, security, transport, accommodation, setup), "
    "'financial' (budget, venue costs, food/refreshments, equipment costs, guest stay, sponsorship, funding source, reimbursements; use numeric estimated_cost in INR when stated), "
    "and 'administrative' (faculty coordinator approval, HOD/department approval, dean clearance, guest permissions, publicity/branding, safety, compliance). "
    "Include concise source_reference like 'Page 1 · Logistics' where visible."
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

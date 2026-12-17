from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ExtractedEventDetailsSchema(BaseModel):
    title: Optional[str] = Field(default=None, max_length=240)
    event_type: Optional[str] = Field(default=None, max_length=100)
    event_date: Optional[str] = Field(default=None, max_length=100)
    venue: Optional[str] = Field(default=None, max_length=200)


class ExtractedSummarySchema(BaseModel):
    overview: Optional[str] = None
    purpose: Optional[str] = None
    organizing_body: Optional[str] = None
    faculty_coordinator: Optional[str] = None
    target_audience: Optional[str] = None
    expected_attendance: Optional[str] = None
    programme_highlights: List[str] = Field(default_factory=list)


class ExtractedImportantDateSchema(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    date: str = Field(min_length=1, max_length=100)


class ExtractedRequirementSchema(BaseModel):
    category: Literal["logistical", "financial", "administrative"]
    label: str = Field(min_length=1, max_length=200)
    value: str = Field(min_length=1, max_length=1000)
    quantity: Optional[str] = Field(default=None, max_length=80)
    estimated_cost: Optional[float] = Field(default=None, ge=0)
    responsible_department: Optional[str] = Field(default=None, max_length=160)
    source_reference: str = Field(default="Extracted from uploaded document", max_length=120)
    notes: Optional[str] = Field(default=None, max_length=500)


class DocumentExtractionResult(BaseModel):
    event_details: ExtractedEventDetailsSchema = Field(default_factory=ExtractedEventDetailsSchema)
    summary: ExtractedSummarySchema = Field(default_factory=ExtractedSummarySchema)
    important_dates: List[ExtractedImportantDateSchema] = Field(default_factory=list)
    requirements: List[ExtractedRequirementSchema] = Field(default_factory=list)
    model_used: Optional[str] = None


EXTRACTION_JSON_SCHEMA: Dict[str, Any] = {
    "type": "OBJECT",
    "properties": {
        "event_details": {
            "type": "OBJECT",
            "properties": {
                "title": {"type": "STRING", "nullable": True},
                "event_type": {"type": "STRING", "nullable": True},
                "event_date": {"type": "STRING", "nullable": True},
                "venue": {"type": "STRING", "nullable": True},
            },
        },
        "summary": {
            "type": "OBJECT",
            "properties": {
                "overview": {"type": "STRING", "nullable": True},
                "purpose": {"type": "STRING", "nullable": True},
                "organizing_body": {"type": "STRING", "nullable": True},
                "faculty_coordinator": {"type": "STRING", "nullable": True},
                "target_audience": {"type": "STRING", "nullable": True},
                "expected_attendance": {"type": "STRING", "nullable": True},
                "programme_highlights": {
                    "type": "ARRAY",
                    "items": {"type": "STRING"},
                },
            },
        },
        "important_dates": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "label": {"type": "STRING"},
                    "date": {"type": "STRING"},
                },
                "required": ["label", "date"],
            },
        },
        "requirements": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "category": {
                        "type": "STRING",
                        "enum": ["logistical", "financial", "administrative"],
                    },
                    "label": {"type": "STRING"},
                    "value": {"type": "STRING"},
                    "quantity": {"type": "STRING", "nullable": True},
                    "estimated_cost": {"type": "NUMBER", "nullable": True},
                    "responsible_department": {"type": "STRING", "nullable": True},
                    "source_reference": {"type": "STRING"},
                    "notes": {"type": "STRING", "nullable": True},
                },
                "required": ["category", "label", "value"],
            },
        },
    },
    "required": ["event_details", "summary", "important_dates", "requirements"],
}

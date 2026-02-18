from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime


class DocumentCreate(BaseModel):
    auction_id: UUID
    user_id: UUID
    doc_type: str
    file_ref: Optional[str] = None
    expires_at: Optional[datetime] = None


class DocumentResponse(BaseModel):
    id: UUID
    auction_id: UUID
    user_id: UUID
    doc_type: str
    file_ref: Optional[str]
    status: str
    expires_at: Optional[datetime]
    uploaded_at: datetime

    class Config:
        from_attributes = True

from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime


class AgentCreate(BaseModel):
    name: str
    region: str
    credentials: dict = {}
    availability: dict = {}
    fee_rate: Optional[float] = None


class AgentResponse(BaseModel):
    id: UUID
    name: str
    region: str
    credentials: dict
    rating: float
    review_count: int
    fee_rate: Optional[float]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class AgentMatchRequest(BaseModel):
    region: str
    auction_date: Optional[datetime] = None

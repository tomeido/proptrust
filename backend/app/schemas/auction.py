from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal

from app.models.models import AuctionChannel, AuctionStatus


class AuctionCreate(BaseModel):
    channel: AuctionChannel
    case_number: str
    court_name: Optional[str] = None
    status: AuctionStatus = AuctionStatus.UPCOMING
    commit_deadline: Optional[datetime] = None
    reveal_deadline: Optional[datetime] = None
    auction_date: Optional[datetime] = None
    min_bid_amount: Optional[Decimal] = None
    description: Optional[str] = None
    docs_required: list = []


class AuctionResponse(BaseModel):
    id: UUID
    channel: AuctionChannel
    case_number: str
    court_name: Optional[str]
    status: AuctionStatus
    commit_deadline: Optional[datetime]
    reveal_deadline: Optional[datetime]
    auction_date: Optional[datetime]
    min_bid_amount: Optional[Decimal]
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class AuctionListResponse(BaseModel):
    total: int
    items: list[AuctionResponse]

from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal

from app.models.models import BidStatus


class BidCommitCreate(BaseModel):
    auction_id: UUID
    user_id: UUID
    commit_hash: str  # 0x + 64 hex chars
    tx_hash: Optional[str] = None
    deposit: Decimal


class BidRevealRequest(BaseModel):
    auction_id: UUID
    user_id: UUID
    amount: Decimal
    salt: str


class BidResponse(BaseModel):
    id: UUID
    auction_id: UUID
    user_id: UUID
    commit_hash: str
    deposit: Decimal
    revealed: bool
    status: BidStatus
    commit_ts: datetime
    reveal_ts: Optional[datetime] = None
    # reveal_amount는 revealed=True일 때만 포함
    reveal_amount: Optional[Decimal] = None

    class Config:
        from_attributes = True

from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal

from app.models.models import OracleOutcome


class OracleDecisionCreate(BaseModel):
    auction_id: UUID
    outcome: OracleOutcome
    evidence_refs: list[str] = []
    signers: list[str] = []
    tx_hash: Optional[str] = None

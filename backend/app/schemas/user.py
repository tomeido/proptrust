from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime

from app.models.models import UserType


class UserCreate(BaseModel):
    wallet_address: str
    type: UserType = UserType.INDIVIDUAL
    name: Optional[str] = None
    email: Optional[str] = None


class UserResponse(BaseModel):
    id: UUID
    wallet_address: str
    type: UserType
    name: Optional[str]
    email: Optional[str]
    kyc_status: str
    created_at: datetime

    class Config:
        from_attributes = True

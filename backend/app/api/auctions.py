from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from uuid import UUID

from app.core.database import get_db
from app.models.models import AuctionCase, AuctionStatus, AuctionChannel
from app.schemas.auction import AuctionCreate, AuctionResponse, AuctionListResponse

router = APIRouter()


@router.get("", response_model=AuctionListResponse)
def list_auctions(
    channel: Optional[AuctionChannel] = None,
    status: Optional[AuctionStatus] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """경매 목록 조회 (필터/페이지네이션)."""
    query = db.query(AuctionCase)
    if channel:
        query = query.filter(AuctionCase.channel == channel)
    if status:
        query = query.filter(AuctionCase.status == status)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.get("/{auction_id}", response_model=AuctionResponse)
def get_auction(auction_id: UUID, db: Session = Depends(get_db)):
    """경매 상세 조회."""
    auction = db.query(AuctionCase).filter(AuctionCase.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    return auction


@router.post("", response_model=AuctionResponse, status_code=201)
def create_auction(payload: AuctionCreate, db: Session = Depends(get_db)):
    """경매 등록 (운영자/크롤러 전용)."""
    auction = AuctionCase(**payload.model_dump())
    db.add(auction)
    db.commit()
    db.refresh(auction)
    return auction

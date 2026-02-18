from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime

from app.core.database import get_db
from app.models.models import BidCommit, AuctionCase, AuctionStatus, BidStatus
from app.schemas.bid import BidCommitCreate, BidRevealRequest, BidResponse

router = APIRouter()


@router.post("/commit", response_model=BidResponse, status_code=201)
def commit_bid(payload: BidCommitCreate, db: Session = Depends(get_db)):
    """봉인입찰 기록 — 커밋해시만 저장, 금액 비공개."""
    auction = db.query(AuctionCase).filter(AuctionCase.id == payload.auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.status != AuctionStatus.COMMIT:
        raise HTTPException(status_code=400, detail="Auction is not in commit phase")
    if auction.commit_deadline and datetime.utcnow() > auction.commit_deadline:
        raise HTTPException(status_code=400, detail="Commit deadline has passed")

    bid = BidCommit(
        auction_id=payload.auction_id,
        user_id=payload.user_id,
        commit_hash=payload.commit_hash,
        tx_hash=payload.tx_hash,
        deposit=payload.deposit,
    )
    db.add(bid)
    db.commit()
    db.refresh(bid)
    return bid


@router.post("/reveal", response_model=BidResponse)
def reveal_bid(payload: BidRevealRequest, db: Session = Depends(get_db)):
    """입찰가 공개 — Reveal Phase에서만 허용."""
    bid = db.query(BidCommit).filter(
        BidCommit.auction_id == payload.auction_id,
        BidCommit.user_id == payload.user_id,
    ).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")
    if bid.revealed:
        raise HTTPException(status_code=400, detail="Already revealed")

    auction = bid.auction
    if auction.status != AuctionStatus.REVEAL:
        raise HTTPException(status_code=400, detail="Auction is not in reveal phase")

    # 서버 측 해시 검증 (온체인 검증의 보조)
    import hashlib
    verify_input = f"{payload.amount}{payload.salt}{payload.user_id}"
    computed = "0x" + hashlib.sha3_256(verify_input.encode()).hexdigest()
    if computed != bid.commit_hash:
        raise HTTPException(status_code=400, detail="Hash mismatch — invalid reveal")

    bid.revealed = True
    bid.reveal_amount = payload.amount
    bid.reveal_ts = datetime.utcnow()
    bid.status = BidStatus.REVEALED
    db.commit()
    db.refresh(bid)
    return bid


@router.get("/auction/{auction_id}")
def list_bids_for_auction(auction_id: UUID, db: Session = Depends(get_db)):
    """경매별 입찰 목록 (공개 후에만 금액 노출)."""
    auction = db.query(AuctionCase).filter(AuctionCase.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")

    bids = db.query(BidCommit).filter(BidCommit.auction_id == auction_id).all()
    result = []
    for b in bids:
        item = {
            "id": str(b.id),
            "user_id": str(b.user_id),
            "status": b.status,
            "commit_ts": b.commit_ts,
        }
        # Reveal 이후에만 금액 공개
        if b.revealed:
            item["reveal_amount"] = str(b.reveal_amount)
        result.append(item)
    return result

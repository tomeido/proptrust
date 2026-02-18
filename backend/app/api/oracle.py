from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime

from app.core.database import get_db
from app.models.models import (
    OracleDecision, OracleOutcome, AuctionCase, AuctionStatus,
    BidCommit, BidStatus, EscrowDeposit, EscrowStatus
)
from app.schemas.oracle import OracleDecisionCreate

router = APIRouter()


@router.post("/decide", status_code=201)
def set_outcome(payload: OracleDecisionCreate, db: Session = Depends(get_db)):
    """
    운영자 오라클: 경매 결과 확정 → 낙찰자 선정 + 패찰자 환불 처리.
    실제 온체인 setOutcome 트랜잭션은 프론트/백엔드에서 별도 실행.
    """
    auction = db.query(AuctionCase).filter(AuctionCase.id == payload.auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    if auction.status not in [AuctionStatus.REVEAL, AuctionStatus.PENDING_RESULT]:
        raise HTTPException(status_code=400, detail="Auction is not ready for settlement")

    existing = db.query(OracleDecision).filter(OracleDecision.auction_id == payload.auction_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Decision already exists")

    # 낙찰자 결정 — 공개된 입찰 중 최고가
    winner_bid = None
    if payload.outcome == OracleOutcome.WIN:
        winner_bid = (
            db.query(BidCommit)
            .filter(BidCommit.auction_id == payload.auction_id, BidCommit.revealed == True)
            .order_by(BidCommit.reveal_amount.desc())
            .first()
        )
        if not winner_bid:
            raise HTTPException(status_code=400, detail="No valid revealed bids found")
        winner_bid.status = BidStatus.WON

    # 패찰자 환불 처리
    all_bids = db.query(BidCommit).filter(BidCommit.auction_id == payload.auction_id).all()
    for bid in all_bids:
        if winner_bid and bid.id == winner_bid.id:
            continue
        bid.status = BidStatus.LOST
        # 에스크로 환불 상태 업데이트
        deposit = db.query(EscrowDeposit).filter(
            EscrowDeposit.auction_id == payload.auction_id,
            EscrowDeposit.user_id == bid.user_id,
        ).first()
        if deposit:
            deposit.status = EscrowStatus.REFUNDED
            deposit.settled_at = datetime.utcnow()

    # 낙찰자 에스크로 → SETTLED
    if winner_bid:
        winner_deposit = db.query(EscrowDeposit).filter(
            EscrowDeposit.auction_id == payload.auction_id,
            EscrowDeposit.user_id == winner_bid.user_id,
        ).first()
        if winner_deposit:
            winner_deposit.status = EscrowStatus.SETTLED

    decision = OracleDecision(
        auction_id=payload.auction_id,
        outcome=payload.outcome,
        winner_user_id=winner_bid.user_id if winner_bid else None,
        winning_amount=winner_bid.reveal_amount if winner_bid else None,
        evidence_refs=payload.evidence_refs,
        signers=payload.signers,
        tx_hash=payload.tx_hash,
    )
    db.add(decision)
    auction.status = AuctionStatus.SETTLED
    db.commit()
    db.refresh(decision)
    return decision


@router.get("/auction/{auction_id}")
def get_decision(auction_id: UUID, db: Session = Depends(get_db)):
    """경매 결과 조회."""
    decision = db.query(OracleDecision).filter(OracleDecision.auction_id == auction_id).first()
    if not decision:
        raise HTTPException(status_code=404, detail="No decision yet")
    return decision

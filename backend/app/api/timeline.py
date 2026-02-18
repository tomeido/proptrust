from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID

from app.core.database import get_db
from app.models.models import AuctionCase, BidCommit, EscrowDeposit, SubmissionProof, OracleDecision

router = APIRouter()


@router.get("/{auction_id}")
def get_timeline(auction_id: UUID, db: Session = Depends(get_db)):
    """경매 전체 타임라인 조회 — 입찰→제출→결과→정산 상태 추적."""
    auction = db.query(AuctionCase).filter(AuctionCase.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")

    bids = db.query(BidCommit).filter(BidCommit.auction_id == auction_id).count()
    deposits = db.query(EscrowDeposit).filter(EscrowDeposit.auction_id == auction_id).count()
    proofs = db.query(SubmissionProof).filter(SubmissionProof.auction_id == auction_id).all()
    decision = db.query(OracleDecision).filter(OracleDecision.auction_id == auction_id).first()

    return {
        "auction_id": str(auction_id),
        "status": auction.status,
        "timeline": [
            {
                "step": "1. 봉인입찰",
                "deadline": auction.commit_deadline,
                "count": bids,
                "done": bids > 0,
            },
            {
                "step": "2. 공개(Reveal)",
                "deadline": auction.reveal_deadline,
                "done": any(b.revealed for b in db.query(BidCommit).filter(BidCommit.auction_id == auction_id).all()),
            },
            {
                "step": "3. 대리인 제출 증빙",
                "count": len(proofs),
                "done": any(p.status == "verified" for p in proofs),
            },
            {
                "step": "4. 결과 확정(오라클)",
                "done": decision is not None,
                "outcome": decision.outcome if decision else None,
            },
            {
                "step": "5. 정산 완료",
                "done": auction.status == "settled",
            },
        ],
    }

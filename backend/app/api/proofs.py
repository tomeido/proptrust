from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
import uuid

from app.core.database import get_db
from app.models.models import SubmissionProof, AuctionCase
from app.services.ipfs_service import ipfs_service

router = APIRouter()


@router.post("/upload")
async def upload_proof(
    auction_id: str = Form(...),
    agent_id: Optional[str] = Form(None),
    proof_type: str = Form("submission"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    대리인 제출 증빙 파일을 IPFS에 업로드하고 DB에 기록합니다.
    지원 형식: PDF, JPG, PNG (최대 10MB)
    """
    # 파일 크기 검증 (10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="파일 크기는 10MB를 초과할 수 없습니다.")

    # 파일 형식 검증
    allowed_types = {"application/pdf", "image/jpeg", "image/png"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="PDF, JPG, PNG 파일만 업로드 가능합니다.")

    # 경매 존재 확인
    auction = db.query(AuctionCase).filter(AuctionCase.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="경매를 찾을 수 없습니다.")

    # IPFS 업로드
    metadata = {
        "auction_id": auction_id,
        "proof_type": proof_type,
        "original_filename": file.filename,
    }
    ipfs_hash = ipfs_service.upload_file(content, file.filename or "proof", metadata)

    if not ipfs_hash:
        raise HTTPException(status_code=500, detail="IPFS 업로드에 실패했습니다.")

    # DB 저장
    proof = SubmissionProof(
        auction_id=uuid.UUID(auction_id),
        agent_id=uuid.UUID(agent_id) if agent_id else None,
        ipfs_hash=ipfs_hash,
        proof_type=proof_type,
        status="pending",
    )
    db.add(proof)
    db.commit()
    db.refresh(proof)

    return {
        "id": str(proof.id),
        "ipfs_hash": ipfs_hash,
        "ipfs_url": ipfs_service.get_url(ipfs_hash),
        "status": proof.status,
        "proof_type": proof_type,
    }


@router.get("/auction/{auction_id}")
def list_proofs(auction_id: str, db: Session = Depends(get_db)):
    """경매의 제출 증빙 목록 조회."""
    proofs = (
        db.query(SubmissionProof)
        .filter(SubmissionProof.auction_id == auction_id)
        .all()
    )
    return [
        {
            "id": str(p.id),
            "ipfs_hash": p.ipfs_hash,
            "ipfs_url": ipfs_service.get_url(p.ipfs_hash) if p.ipfs_hash else None,
            "proof_type": p.proof_type,
            "status": p.status,
            "created_at": p.created_at,
            "verified_at": p.verified_at,
        }
        for p in proofs
    ]


@router.patch("/{proof_id}/verify")
def verify_proof(
    proof_id: str,
    approved: bool,
    notes: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """운영자가 제출 증빙을 승인/반려합니다."""
    proof = db.query(SubmissionProof).filter(SubmissionProof.id == proof_id).first()
    if not proof:
        raise HTTPException(status_code=404, detail="증빙을 찾을 수 없습니다.")

    proof.status = "verified" if approved else "rejected"
    db.commit()
    return {"id": proof_id, "status": proof.status}

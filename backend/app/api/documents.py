from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID

from app.core.database import get_db
from app.models.models import Document
from app.schemas.document import DocumentCreate, DocumentResponse

router = APIRouter()


@router.get("/{auction_id}", response_model=list[DocumentResponse])
def list_documents(auction_id: UUID, db: Session = Depends(get_db)):
    """경매별 서류 체크리스트 조회."""
    return db.query(Document).filter(Document.auction_id == auction_id).all()


@router.post("/upload", response_model=DocumentResponse, status_code=201)
def upload_document(payload: DocumentCreate, db: Session = Depends(get_db)):
    """서류 업로드."""
    doc = Document(**payload.model_dump())
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.patch("/{doc_id}/review")
def review_document(doc_id: UUID, approved: bool, reviewer_id: UUID, db: Session = Depends(get_db)):
    """운영자 서류 검수."""
    from datetime import datetime
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    doc.status = "approved" if approved else "rejected"
    doc.reviewed_by = reviewer_id
    doc.reviewed_at = datetime.utcnow()
    db.commit()
    return {"doc_id": str(doc_id), "status": doc.status}

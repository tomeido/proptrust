from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from uuid import UUID

from app.core.database import get_db
from app.models.models import ProxyAgent
from app.schemas.agent import AgentCreate, AgentResponse, AgentMatchRequest

router = APIRouter()


@router.get("", response_model=list[AgentResponse])
def list_agents(
    region: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """대리인 목록 조회."""
    query = db.query(ProxyAgent).filter(ProxyAgent.is_active == True)
    if region:
        query = query.filter(ProxyAgent.region.ilike(f"%{region}%"))
    return query.order_by(ProxyAgent.rating.desc()).offset(skip).limit(limit).all()


@router.get("/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: UUID, db: Session = Depends(get_db)):
    """대리인 상세 조회."""
    agent = db.query(ProxyAgent).filter(ProxyAgent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.post("", response_model=AgentResponse, status_code=201)
def create_agent(payload: AgentCreate, db: Session = Depends(get_db)):
    """대리인 등록."""
    agent = ProxyAgent(**payload.model_dump())
    db.add(agent)
    db.commit()
    db.refresh(agent)
    return agent


@router.post("/match")
def match_agent(payload: AgentMatchRequest, db: Session = Depends(get_db)):
    """지역 기반 대리인 매칭 추천."""
    agents = (
        db.query(ProxyAgent)
        .filter(
            ProxyAgent.is_active == True,
            ProxyAgent.region.ilike(f"%{payload.region}%"),
        )
        .order_by(ProxyAgent.rating.desc())
        .limit(5)
        .all()
    )
    return {"recommended": agents, "region": payload.region}

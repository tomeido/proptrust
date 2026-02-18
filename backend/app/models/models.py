import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime,
    ForeignKey, JSON, Enum, Text, Numeric
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum

from app.core.database import Base


class UserType(str, enum.Enum):
    INDIVIDUAL = "individual"
    CORPORATE = "corporate"
    AGENT = "agent"
    OPERATOR = "operator"


class AuctionChannel(str, enum.Enum):
    COURT = "court"       # 법원 경매
    ONBID = "onbid"       # 온비드 공매
    OVERSEAS = "overseas" # 해외


class AuctionStatus(str, enum.Enum):
    UPCOMING = "upcoming"       # 경매 예정
    COMMIT = "commit"           # 입찰(봉인) 진행 중
    REVEAL = "reveal"           # 공개 기간
    PENDING_RESULT = "pending_result"  # 결과 대기
    SETTLED = "settled"         # 정산 완료
    CANCELLED = "cancelled"     # 취소


class BidStatus(str, enum.Enum):
    COMMITTED = "committed"
    REVEALED = "revealed"
    WON = "won"
    LOST = "lost"
    REFUNDED = "refunded"


class EscrowStatus(str, enum.Enum):
    LOCKED = "locked"
    REFUNDED = "refunded"
    SETTLED = "settled"
    FROZEN = "frozen"


class ProofStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class OracleOutcome(str, enum.Enum):
    WIN = "win"
    LOSE = "lose"
    CANCELLED = "cancelled"


# ─────────────────────────────────────────────
# User
# ─────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    wallet_address = Column(String(42), unique=True, nullable=False, index=True)
    type = Column(Enum(UserType), default=UserType.INDIVIDUAL, nullable=False)
    name = Column(String(100))
    email = Column(String(255))
    kyc_status = Column(String(50), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    bids = relationship("BidCommit", back_populates="user")
    deposits = relationship("EscrowDeposit", back_populates="user")


# ─────────────────────────────────────────────
# AuctionCase
# ─────────────────────────────────────────────
class AuctionCase(Base):
    __tablename__ = "auction_cases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    channel = Column(Enum(AuctionChannel), nullable=False)
    case_number = Column(String(100), unique=True, nullable=False, index=True)
    court_name = Column(String(100))
    status = Column(Enum(AuctionStatus), default=AuctionStatus.UPCOMING)
    commit_deadline = Column(DateTime)
    reveal_deadline = Column(DateTime)
    auction_date = Column(DateTime)
    min_bid_amount = Column(Numeric(20, 0))  # 최저입찰가 (원)
    description = Column(Text)
    docs_required = Column(JSON, default=list)  # 필요 서류 목록
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    properties = relationship("PropertyItem", back_populates="auction")
    bids = relationship("BidCommit", back_populates="auction")
    deposits = relationship("EscrowDeposit", back_populates="auction")
    proofs = relationship("SubmissionProof", back_populates="auction")
    oracle_decision = relationship("OracleDecision", back_populates="auction", uselist=False)


# ─────────────────────────────────────────────
# PropertyItem
# ─────────────────────────────────────────────
class PropertyItem(Base):
    __tablename__ = "property_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False)
    address = Column(String(500))
    property_type = Column(String(50))  # 아파트, 토지, 상가 등
    area_sqm = Column(Float)
    floor = Column(Integer)
    photos = Column(JSON, default=list)   # IPFS CID 목록
    risk_tags = Column(JSON, default=list)  # 리스크 태그
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    auction = relationship("AuctionCase", back_populates="properties")


# ─────────────────────────────────────────────
# ProxyAgent
# ─────────────────────────────────────────────
class ProxyAgent(Base):
    __tablename__ = "proxy_agents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    name = Column(String(100), nullable=False)
    region = Column(String(100))  # 담당 지역
    credentials = Column(JSON, default=dict)  # 자격증 정보
    availability = Column(JSON, default=dict)  # 가용 일정
    rating = Column(Float, default=0.0)
    review_count = Column(Integer, default=0)
    fee_rate = Column(Float)  # 수수료율 (%)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    proofs = relationship("SubmissionProof", back_populates="agent")


# ─────────────────────────────────────────────
# BidCommit (봉인입찰)
# ─────────────────────────────────────────────
class BidCommit(Base):
    __tablename__ = "bid_commits"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    commit_hash = Column(String(66), nullable=False)  # bytes32 hex (0x + 64 chars)
    tx_hash = Column(String(66))  # 온체인 트랜잭션 해시
    deposit = Column(Numeric(20, 0))  # 예치 보증금
    revealed = Column(Boolean, default=False)
    reveal_amount = Column(Numeric(20, 0))  # 공개 후 실제 입찰가
    status = Column(Enum(BidStatus), default=BidStatus.COMMITTED)
    commit_ts = Column(DateTime, default=datetime.utcnow)
    reveal_ts = Column(DateTime)

    auction = relationship("AuctionCase", back_populates="bids")
    user = relationship("User", back_populates="bids")


# ─────────────────────────────────────────────
# EscrowDeposit
# ─────────────────────────────────────────────
class EscrowDeposit(Base):
    __tablename__ = "escrow_deposits"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    amount = Column(Numeric(20, 0), nullable=False)
    tx_hash = Column(String(66))
    status = Column(Enum(EscrowStatus), default=EscrowStatus.LOCKED)
    locked_at = Column(DateTime, default=datetime.utcnow)
    settled_at = Column(DateTime)

    auction = relationship("AuctionCase", back_populates="deposits")
    user = relationship("User", back_populates="deposits")


# ─────────────────────────────────────────────
# SubmissionProof (제출 증빙)
# ─────────────────────────────────────────────
class SubmissionProof(Base):
    __tablename__ = "submission_proofs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False)
    agent_id = Column(UUID(as_uuid=True), ForeignKey("proxy_agents.id"), nullable=False)
    file_refs = Column(JSON, default=list)  # IPFS CID 목록
    geo_metadata = Column(JSON)  # 위치/시간 메타데이터
    verified_by = Column(UUID(as_uuid=True))  # 운영자 ID
    status = Column(Enum(ProofStatus), default=ProofStatus.PENDING)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    verified_at = Column(DateTime)

    auction = relationship("AuctionCase", back_populates="proofs")
    agent = relationship("ProxyAgent", back_populates="proofs")


# ─────────────────────────────────────────────
# OracleDecision (운영자 결과 확정)
# ─────────────────────────────────────────────
class OracleDecision(Base):
    __tablename__ = "oracle_decisions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False, unique=True)
    outcome = Column(Enum(OracleOutcome), nullable=False)
    winner_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    winning_amount = Column(Numeric(20, 0))
    evidence_refs = Column(JSON, default=list)  # 증빙 IPFS CID
    signers = Column(JSON, default=list)  # 서명자 목록
    tx_hash = Column(String(66))  # 온체인 setOutcome 트랜잭션
    decision_ts = Column(DateTime, default=datetime.utcnow)

    auction = relationship("AuctionCase", back_populates="oracle_decision")


# ─────────────────────────────────────────────
# Document (서류 체크리스트)
# ─────────────────────────────────────────────
class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    auction_id = Column(UUID(as_uuid=True), ForeignKey("auction_cases.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    doc_type = Column(String(100), nullable=False)  # 위임장, 신분증, 인감 등
    file_ref = Column(String(500))  # IPFS CID or S3 key
    status = Column(String(50), default="pending")  # pending, approved, rejected
    expires_at = Column(DateTime)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    reviewed_by = Column(UUID(as_uuid=True))
    reviewed_at = Column(DateTime)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base
from app.api import auctions, bids, agents, proofs, oracle, documents, users, timeline, crawler


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 시작 시 DB 테이블 생성 (개발용 — 프로덕션에서는 Alembic 사용)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Web3 기반 글로벌 부동산 대리 경매 플랫폼 API",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 라우터 등록
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(auctions.router, prefix="/api/auctions", tags=["auctions"])
app.include_router(bids.router, prefix="/api/bids", tags=["bids"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(proofs.router, prefix="/api/proofs", tags=["proofs"])
app.include_router(oracle.router, prefix="/api/oracle", tags=["oracle"])
app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(crawler.router, prefix="/api/crawler", tags=["crawler"])


@app.get("/", tags=["health"])
async def root():
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION}


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "healthy"}

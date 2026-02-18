"""
백엔드 통합 테스트 — FastAPI TestClient + SQLite in-memory DB
실행: pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db

# 테스트용 SQLite in-memory DB
SQLALCHEMY_TEST_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_db():
    """각 테스트 전 테이블 생성, 후 삭제."""
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    return TestClient(app)


# ─── 헬스체크 ────────────────────────────────────────────────────────────────

class TestHealth:
    def test_root(self, client):
        res = client.get("/")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"


# ─── 사용자 API ──────────────────────────────────────────────────────────────

class TestUsers:
    WALLET = "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B"

    def test_create_user(self, client):
        res = client.post("/api/users", json={
            "wallet_address": self.WALLET,
            "user_type": "bidder",
        })
        assert res.status_code == 201
        data = res.json()
        assert data["wallet_address"] == self.WALLET

    def test_create_user_idempotent(self, client):
        """같은 지갑 주소로 두 번 생성해도 동일 유저 반환."""
        payload = {"wallet_address": self.WALLET, "user_type": "bidder"}
        r1 = client.post("/api/users", json=payload)
        r2 = client.post("/api/users", json=payload)
        assert r1.status_code == 201
        assert r2.status_code == 201
        assert r1.json()["id"] == r2.json()["id"]

    def test_get_user_by_wallet(self, client):
        client.post("/api/users", json={"wallet_address": self.WALLET, "user_type": "bidder"})
        res = client.get(f"/api/users/{self.WALLET}")
        assert res.status_code == 200
        assert res.json()["wallet_address"] == self.WALLET

    def test_get_user_not_found(self, client):
        res = client.get("/api/users/0x0000000000000000000000000000000000000000")
        assert res.status_code == 404


# ─── 경매 API ────────────────────────────────────────────────────────────────

class TestAuctions:
    def _create_auction(self, client, case_number="2026타경10001"):
        return client.post("/api/auctions", json={
            "channel": "court",
            "case_number": case_number,
            "court_name": "서울중앙지방법원",
            "min_bid_amount": "500000000",
            "status": "commit",
        })

    def test_create_auction(self, client):
        res = self._create_auction(client)
        assert res.status_code == 201
        assert res.json()["case_number"] == "2026타경10001"

    def test_list_auctions(self, client):
        self._create_auction(client, "2026타경10001")
        self._create_auction(client, "2026타경10002")
        res = client.get("/api/auctions")
        assert res.status_code == 200
        data = res.json()
        assert data["total"] >= 2

    def test_get_auction(self, client):
        created = self._create_auction(client).json()
        res = client.get(f"/api/auctions/{created['id']}")
        assert res.status_code == 200
        assert res.json()["id"] == created["id"]

    def test_get_auction_not_found(self, client):
        res = client.get("/api/auctions/00000000-0000-0000-0000-000000000000")
        assert res.status_code == 404


# ─── 입찰 API ────────────────────────────────────────────────────────────────

class TestBids:
    def setup_method(self):
        self.wallet = "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B"
        self.commit_hash = "0x" + "a" * 64

    def test_commit_bid(self, client):
        # 사용자 & 경매 생성
        user = client.post("/api/users", json={"wallet_address": self.wallet, "user_type": "bidder"}).json()
        auction = client.post("/api/auctions", json={
            "channel": "court", "case_number": "2026타경99999",
            "court_name": "테스트법원", "status": "commit",
        }).json()

        res = client.post("/api/bids/commit", json={
            "auction_id": auction["id"],
            "user_id": user["id"],
            "commit_hash": self.commit_hash,
            "deposit": "50000000000000000",
        })
        assert res.status_code == 201
        assert res.json()["commit_hash"] == self.commit_hash

    def test_list_bids(self, client):
        user = client.post("/api/users", json={"wallet_address": self.wallet, "user_type": "bidder"}).json()
        auction = client.post("/api/auctions", json={
            "channel": "court", "case_number": "2026타경88888",
            "court_name": "테스트법원", "status": "commit",
        }).json()
        client.post("/api/bids/commit", json={
            "auction_id": auction["id"],
            "user_id": user["id"],
            "commit_hash": self.commit_hash,
        })
        res = client.get(f"/api/bids/{auction['id']}")
        assert res.status_code == 200
        assert len(res.json()) >= 1


# ─── 대리인 API ──────────────────────────────────────────────────────────────

class TestAgents:
    def test_create_agent(self, client):
        res = client.post("/api/agents", json={
            "name": "김대리",
            "region": "서울",
            "license_number": "2024-서울-001",
            "fee_rate": "1.5",
        })
        assert res.status_code == 201
        assert res.json()["name"] == "김대리"

    def test_list_agents(self, client):
        client.post("/api/agents", json={"name": "김대리", "region": "서울"})
        client.post("/api/agents", json={"name": "이대리", "region": "부산"})
        res = client.get("/api/agents")
        assert res.status_code == 200
        assert len(res.json()) >= 2

    def test_match_agent_by_region(self, client):
        client.post("/api/agents", json={"name": "서울대리", "region": "서울 강남구"})
        res = client.post("/api/agents/match", json={"region": "서울"})
        assert res.status_code == 200
        assert len(res.json()["recommended"]) >= 1

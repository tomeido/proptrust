# PropTrust Backend

Web3 기반 부동산 대리 경매 플랫폼 FastAPI 백엔드

## 개발 환경 설정

```bash
# 가상환경 생성
python -m venv venv
.\venv\Scripts\activate  # Windows

# 의존성 설치
pip install -r requirements.txt

# 환경변수 설정
copy .env.example .env
# .env 파일에서 DATABASE_URL, SECRET_KEY 등 수정

# DB 마이그레이션
alembic upgrade head

# 개발 서버 실행
uvicorn app.main:app --reload --port 8000
```

## API 문서

서버 실행 후 http://localhost:8000/docs 에서 Swagger UI 확인

## 프로젝트 구조

```
app/
├── api/          # 라우터 (auctions, bids, agents, proofs, oracle, documents, users)
├── core/         # config, database
├── models/       # SQLAlchemy 모델
├── schemas/      # Pydantic 스키마
├── services/     # 비즈니스 로직
└── crawler/      # 법원 경매 크롤러
```

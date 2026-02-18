# PropTrust 배포 가이드

## 사전 요구사항

| 도구 | 버전 | 설치 |
|------|------|------|
| Node.js | 20+ | [nodejs.org](https://nodejs.org) |
| Python | 3.11+ | [python.org](https://python.org) |
| PostgreSQL | 15+ | [postgresql.org](https://postgresql.org) |
| Foundry | latest | `curl -L https://foundry.paradigm.xyz \| bash` |

---

## 1. 환경변수 설정

### 백엔드 (`backend/.env`)
```bash
cp backend/.env.example backend/.env
```
```env
DATABASE_URL=postgresql://user:password@localhost:5432/proptrust
SECRET_KEY=your-secret-key-here
WEB3_PROVIDER_URL=https://sepolia.base.org
PINATA_JWT=your-pinata-jwt-token
ALLOWED_ORIGINS=http://localhost:3000
```

### 프론트엔드 (`frontend/.env.local`)
```bash
cp frontend/.env.local.example frontend/.env.local
```
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...  # 컨트랙트 배포 후 입력
```

### 스마트 컨트랙트 (`contracts/.env`)
```env
PRIVATE_KEY=0x...          # 배포자 지갑 개인키
BASESCAN_API_KEY=...       # 컨트랙트 검증용
```

---

## 2. 백엔드 실행

```bash
cd backend

# 가상환경 생성 & 활성화
python -m venv venv
.\venv\Scripts\activate        # Windows
# source venv/bin/activate     # Mac/Linux

# 의존성 설치
pip install -r requirements.txt

# DB 마이그레이션 실행
alembic upgrade head

# 개발 서버 시작
uvicorn app.main:app --reload --port 8000
```

API 문서: http://localhost:8000/docs

---

## 3. 프론트엔드 실행

```bash
cd frontend
npm install
npm run dev    # http://localhost:3000
```

---

## 4. 스마트 컨트랙트 배포 (Base Sepolia)

### 4-1. Foundry 설치 확인
```bash
forge --version
```

### 4-2. 의존성 설치
```bash
cd contracts
forge install
```

### 4-3. 테스트 실행
```bash
forge test -v
```

### 4-4. Base Sepolia 배포
```bash
# contracts/.env 설정 후
source .env

forge script script/Deploy.s.sol \
  --rpc-url base_sepolia \
  --broadcast \
  --verify \
  -vvvv
```

배포 완료 후 `contracts/deployments/latest.json`에서 컨트랙트 주소 확인.

### 4-5. 테스트 경매 생성
```bash
export CONTRACT_ADDRESS=0x...  # 위에서 배포된 주소

forge script script/Deploy.s.sol:SetupTestAuction \
  --rpc-url base_sepolia \
  --broadcast
```

---

## 5. 샘플 데이터 적재 (개발용)

백엔드 서버 실행 후:
```bash
# 방법 1: API 호출
curl -X POST "http://localhost:8000/api/crawler/crawl?use_sample=true"

# 방법 2: 직접 실행
cd backend
python -m app.crawler.run_crawler --sample
```

또는 관리자 패널(http://localhost:3000/admin)에서 "샘플 데이터 적재" 버튼 클릭.

---

## 6. 전체 플로우 테스트

1. **지갑 연결** → MetaMask를 Base Sepolia로 설정
2. **경매 목록** → `/auctions`에서 샘플 경매 확인
3. **봉인입찰** → 경매 상세 페이지에서 입찰가 입력 → 해시 생성 → 제출
4. **입찰가 공개** → Reveal 기간에 `/auctions/[id]`에서 공개
5. **관리자 확정** → `/admin`에서 오라클 결과 확정
6. **에스크로 확인** → `/my-bids`에서 보증금 상태 확인

---

## 7. 주요 URL

| 서비스 | URL |
|--------|-----|
| 프론트엔드 | http://localhost:3000 |
| 백엔드 API | http://localhost:8000 |
| API 문서 (Swagger) | http://localhost:8000/docs |
| 관리자 패널 | http://localhost:3000/admin |
| Base Sepolia Explorer | https://sepolia.basescan.org |
| IPFS 게이트웨이 | https://gateway.pinata.cloud/ipfs/ |

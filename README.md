# PropTrust 🏗️

**Web3 기반 글로벌 부동산 대리 경매 플랫폼**

봉인입찰(Commit-Reveal) + 스마트컨트랙트 에스크로 + 대리인 매칭으로 투명하고 신뢰할 수 있는 부동산 경매 경험을 제공합니다.

## 프로젝트 구조

```
PropTrust/
├── frontend/     # Next.js + Wagmi (지갑 연결, 입찰 UI)
├── backend/      # FastAPI + PostgreSQL (API, 크롤러, 서류 관리)
├── contracts/    # Solidity (Commit-Reveal 에스크로 컨트랙트)
└── docs/         # 기획 문서
```

## 빠른 시작

### 백엔드
```bash
cd backend
python -m venv venv && .\venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env  # 환경변수 설정
uvicorn app.main:app --reload --port 8000
# API 문서: http://localhost:8000/docs
```

### 프론트엔드
```bash
cd frontend
npm install
npm run dev
# http://localhost:3000
```

### 스마트 컨트랙트
```bash
cd contracts
# Foundry 설치 필요: https://book.getfoundry.sh/
forge build
forge test
```

## 핵심 기능

| 기능 | 설명 |
|------|------|
| 봉인입찰 | `keccak256(amount + salt + address)` Commit-Reveal |
| 에스크로 | 보증금 자동 예치/환불/정산 (스마트 컨트랙트) |
| 대리인 매칭 | 지역·자격 기반 대리인 배정 |
| 오라클 | 운영자 멀티시그 결과 확정 → 자동 정산 |
| 타임라인 | 입찰→제출→결과→정산 전 과정 추적 |

## 기술 스택

- **Frontend**: Next.js 15, TypeScript, Wagmi, Ethers.js
- **Backend**: Python 3.12, FastAPI, SQLAlchemy, PostgreSQL
- **Blockchain**: Solidity 0.8.24, Base Sepolia (테스트넷)
- **Storage**: IPFS (증빙 파일)

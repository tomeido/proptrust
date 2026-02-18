# 🏗️ Web3 기반 글로벌 부동산 대리 경매 플랫폼 (PropTrust)

**Version:** 1.0.0  
**Date:** 2026-02-18  
**Author:** Kim Jae-seong  
**Status:** Planning (Draft)

---

## 1. 프로젝트 개요 (Overview)

### 1.1 배경
기존의 부동산 경매(특히 해외 및 원격지 경매)는 물리적 제약, 대리인의 신뢰성 문제, 그리고 입찰 과정의 불투명성이 존재함. 이를 블록체인 기술로 해결하고자 함.

### 1.2 핵심 목표
* **Trustless Escrow:** 스마트 컨트랙트를 통한 보증금 및 수수료 자동 관리.
* **Privacy Preserving:** 입찰 금액 비공개(Sealed Bid)를 통한 공정 경쟁 유도.
* **Borderless:** 한국 토지/주택뿐만 아니라 해외 부동산까지 접근성 확대.

---

## 2. 시스템 아키텍처 (System Architecture)

### 2.1 Tech Stack
* **Frontend:** Next.js (React) + Ethers.js / Wagmi (Wallet Connect)
* **Backend (Off-chain):** **Python (FastAPI or Django)**
    * 역할: 법원 경매 정보 크롤링, 매물 권리 분석 데이터 제공, 사용자 알림 서비스.
* **Blockchain (On-chain):** Ethereum Layer 2 (Polygon, Arbitrum) or Base
    * 이유: 빠른 트랜잭션 속도와 저렴한 가스비.
* **Smart Contract:** Solidity (EVM)
* **Database:** PostgreSQL (사용자 정보, 매물 메타데이터), IPFS (매물 이미지, 계약서 원본 분산 저장)

### 2.2 워크플로우 (High-Level Flow)
1.  **매물 등록:** Python 봇이 법원 경매 사이트 크롤링 -> DB 적재 -> 프론트엔드 노출.
2.  **입찰 (Commit):** 사용자가 보증금 예치 + `Hash(입찰가 + 비밀키)` 온체인 전송.
3.  **경매 종료 및 공개 (Reveal):** 입찰 기간 종료 후 사용자가 `입찰가`와 `비밀키` 공개 -> 컨트랙트 검증.
4.  **낙찰자 선정:** 검증된 입찰 중 최고가 선정 -> 차순위 및 패찰자 보증금 즉시 환불.
5.  **오프라인 대리 업무:** 현지 에이전트(법무사 등)가 낙찰 이행 -> 증빙 자료 IPFS 업로드.
6.  **인도 완료:** 사용자 승인 시 에이전트에게 수수료 지급 (Smart Contract 실행).

---

## 3. 핵심 기능 명세: 입찰 금액 비공개 (Sealed Bid System)

본 프로젝트의 핵심인 **입찰가 은닉**은 **Commit-Reveal Scheme**을 사용하여 구현한다.

### 3.1 Phase 1: 입찰 (Commit Phase)
* 사용자는 실제 입찰 금액(`Amount`)을 블록체인에 바로 올리지 않는다.
* 대신, 임의의 비밀키(`Salt`)를 생성하여 해시값을 만든다.
    * `CommitHash = keccak256(Amount + Salt + UserAddress)`
* 사용자는 **보증금(Deposit)**과 함께 `CommitHash`만 스마트 컨트랙트에 전송한다.
* **효과:** 경쟁자는 내가 얼마를 썼는지 절대 알 수 없다.

### 3.2 Phase 2: 공개 (Reveal Phase)
* 경매 마감 시간(End Time) 이후, 정해진 시간(Reveal Period) 내에 사용자는 본인의 `Amount`와 `Salt`를 트랜잭션으로 보낸다.
* 스마트 컨트랙트는 제출된 값으로 다시 해시를 생성하여, Phase 1에 저장된 `CommitHash`와 일치하는지 검증한다.
    * `IF keccak256(InputAmount + InputSalt + msg.sender) == StoredHash THEN Valid`
* 검증에 성공하면 해당 입찰가는 유효한 입찰로 인정된다.

### 3.3 Phase 3: 정산 (Settlement)
* **최고가 낙찰자(Winner):** 보증금은 매도자(또는 에이전트) 인출 가능 상태로 Lock. 잔금 납부 프로세스 시작.
* **패찰자(Loser):** 보증금 즉시 환불(Withdraw).

---

## 4. 데이터베이스 및 컨트랙트 구조 (Schema & Structure)

### 4.1 Smart Contract Struct (Solidity 예시)

```solidity
struct Bid {
    bytes32 commitHash;  // 입찰 해시값 (비공개)
    uint256 deposit;     // 예치된 보증금
    bool revealed;       // 공개 여부
    uint256 value;       // 공개된 후의 실제 입찰가
    address bidder;      // 입찰자 주소
}

mapping(uint256 => Bid[]) public auctionBids; // AuctionID => Bids List
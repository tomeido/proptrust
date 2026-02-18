// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PropTrustAuction
 * @notice Web3 기반 부동산 대리 경매 플랫폼 — Commit-Reveal 봉인입찰 + 에스크로
 * @dev MVP 버전: 법원 경매 단독, 운영자 오라클 멀티시그 기반 결과 확정
 */
contract PropTrustAuction {
    // ─────────────────────────────────────────────
    // 타입 정의
    // ─────────────────────────────────────────────
    enum AuctionStatus {
        COMMIT,          // 봉인입찰 진행 중
        REVEAL,          // 공개 기간
        PENDING_RESULT,  // 결과 대기
        SETTLED,         // 정산 완료
        CANCELLED        // 취소
    }

    enum Outcome { NONE, WIN, LOSE, CANCELLED }

    struct Bid {
        bytes32 commitHash;  // keccak256(amount + salt + bidder)
        uint256 deposit;     // 예치 보증금 (wei)
        bool revealed;       // 공개 여부
        uint256 value;       // 공개 후 실제 입찰가
        address bidder;      // 입찰자 주소
    }

    struct Auction {
        uint256 id;
        AuctionStatus status;
        uint256 commitDeadline;
        uint256 revealDeadline;
        uint256 minBidAmount;
        address winner;
        uint256 winningBid;
        bool frozen;         // 분쟁 동결
    }

    // ─────────────────────────────────────────────
    // 상태 변수
    // ─────────────────────────────────────────────
    address public owner;
    mapping(address => bool) public operators;  // 오라클 운영자

    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => Bid[]) public auctionBids;
    mapping(uint256 => mapping(address => uint256)) public bidderIndex; // auctionId => bidder => index+1

    uint256 public auctionCount;

    // ─────────────────────────────────────────────
    // 이벤트
    // ─────────────────────────────────────────────
    event AuctionCreated(uint256 indexed auctionId, uint256 commitDeadline, uint256 revealDeadline);
    event BidCommitted(uint256 indexed auctionId, address indexed bidder, bytes32 commitHash, uint256 deposit);
    event BidRevealed(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event AuctionSettled(uint256 indexed auctionId, address indexed winner, uint256 winningBid);
    event Refunded(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event AuctionFrozen(uint256 indexed auctionId);
    event AuctionUnfrozen(uint256 indexed auctionId);
    event OutcomeSet(uint256 indexed auctionId, Outcome outcome, bytes32 evidenceHash);

    // ─────────────────────────────────────────────
    // 수정자
    // ─────────────────────────────────────────────
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier onlyOperator() {
        require(operators[msg.sender] || msg.sender == owner, "Not operator");
        _;
    }

    modifier notFrozen(uint256 auctionId) {
        require(!auctions[auctionId].frozen, "Auction is frozen");
        _;
    }

    // ─────────────────────────────────────────────
    // 생성자
    // ─────────────────────────────────────────────
    constructor() {
        owner = msg.sender;
        operators[msg.sender] = true;
    }

    // ─────────────────────────────────────────────
    // 운영자 관리
    // ─────────────────────────────────────────────
    function addOperator(address op) external onlyOwner {
        operators[op] = true;
    }

    function removeOperator(address op) external onlyOwner {
        operators[op] = false;
    }

    // ─────────────────────────────────────────────
    // 경매 생성
    // ─────────────────────────────────────────────
    function createAuction(
        uint256 commitDeadline,
        uint256 revealDeadline,
        uint256 minBidAmount
    ) external onlyOperator returns (uint256) {
        require(commitDeadline > block.timestamp, "Commit deadline must be in future");
        require(revealDeadline > commitDeadline, "Reveal deadline must be after commit deadline");

        uint256 auctionId = ++auctionCount;
        auctions[auctionId] = Auction({
            id: auctionId,
            status: AuctionStatus.COMMIT,
            commitDeadline: commitDeadline,
            revealDeadline: revealDeadline,
            minBidAmount: minBidAmount,
            winner: address(0),
            winningBid: 0,
            frozen: false
        });

        emit AuctionCreated(auctionId, commitDeadline, revealDeadline);
        return auctionId;
    }

    // ─────────────────────────────────────────────
    // Phase 1: 봉인입찰 (Commit)
    // ─────────────────────────────────────────────
    /**
     * @notice 봉인입찰 제출 + 보증금 예치
     * @param auctionId 경매 ID
     * @param commitHash keccak256(abi.encodePacked(amount, salt, msg.sender))
     */
    function commitBid(uint256 auctionId, bytes32 commitHash) external payable notFrozen(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.COMMIT, "Not in commit phase");
        require(block.timestamp <= auction.commitDeadline, "Commit deadline passed");
        require(msg.value > 0, "Deposit required");
        require(bidderIndex[auctionId][msg.sender] == 0, "Already committed");

        auctionBids[auctionId].push(Bid({
            commitHash: commitHash,
            deposit: msg.value,
            revealed: false,
            value: 0,
            bidder: msg.sender
        }));
        bidderIndex[auctionId][msg.sender] = auctionBids[auctionId].length; // 1-indexed

        emit BidCommitted(auctionId, msg.sender, commitHash, msg.value);
    }

    // ─────────────────────────────────────────────
    // Phase 전환: Commit → Reveal
    // ─────────────────────────────────────────────
    function startRevealPhase(uint256 auctionId) external onlyOperator {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.COMMIT, "Not in commit phase");
        require(block.timestamp > auction.commitDeadline, "Commit phase not ended");
        auction.status = AuctionStatus.REVEAL;
    }

    // ─────────────────────────────────────────────
    // Phase 2: 공개 (Reveal)
    // ─────────────────────────────────────────────
    /**
     * @notice 입찰가 공개 — 해시 검증 후 유효 입찰로 인정
     * @param auctionId 경매 ID
     * @param amount 실제 입찰가 (wei)
     * @param salt 임의 비밀키
     */
    function revealBid(uint256 auctionId, uint256 amount, bytes32 salt) external notFrozen(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.REVEAL, "Not in reveal phase");
        require(block.timestamp <= auction.revealDeadline, "Reveal deadline passed");
        require(amount >= auction.minBidAmount, "Bid below minimum");

        uint256 idx = bidderIndex[auctionId][msg.sender];
        require(idx > 0, "No commit found");
        Bid storage bid = auctionBids[auctionId][idx - 1];
        require(!bid.revealed, "Already revealed");

        // 해시 검증: keccak256(amount + salt + bidder)
        bytes32 expectedHash = keccak256(abi.encodePacked(amount, salt, msg.sender));
        require(expectedHash == bid.commitHash, "Hash mismatch");

        bid.revealed = true;
        bid.value = amount;

        emit BidRevealed(auctionId, msg.sender, amount);
    }

    // ─────────────────────────────────────────────
    // Phase 3: 정산 (Settlement)
    // ─────────────────────────────────────────────
    /**
     * @notice 경매 정산 — 최고가 낙찰, 패찰자 즉시 환불
     * @dev 운영자가 오프체인 결과 확인 후 호출
     */
    function settleAuction(uint256 auctionId) external onlyOperator notFrozen(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(
            auction.status == AuctionStatus.REVEAL || auction.status == AuctionStatus.PENDING_RESULT,
            "Cannot settle"
        );
        require(block.timestamp > auction.revealDeadline, "Reveal phase not ended");

        Bid[] storage bids = auctionBids[auctionId];
        address winner = address(0);
        uint256 winningBid = 0;
        uint256 winnerIdx = type(uint256).max;

        // 최고가 낙찰자 선정
        for (uint256 i = 0; i < bids.length; i++) {
            if (bids[i].revealed && bids[i].value > winningBid) {
                winningBid = bids[i].value;
                winner = bids[i].bidder;
                winnerIdx = i;
            }
        }

        auction.winner = winner;
        auction.winningBid = winningBid;
        auction.status = AuctionStatus.SETTLED;

        // 패찰자 보증금 즉시 환불
        for (uint256 i = 0; i < bids.length; i++) {
            if (i != winnerIdx) {
                uint256 refundAmount = bids[i].deposit;
                bids[i].deposit = 0;
                if (refundAmount > 0) {
                    (bool ok, ) = payable(bids[i].bidder).call{value: refundAmount}("");
                    require(ok, "Refund failed");
                    emit Refunded(auctionId, bids[i].bidder, refundAmount);
                }
            }
        }

        emit AuctionSettled(auctionId, winner, winningBid);
    }

    // ─────────────────────────────────────────────
    // 에스크로 직접 예치/환불 (depositLock / refund)
    // ─────────────────────────────────────────────
    function depositLock(uint256 auctionId, bytes32 commitHash) external payable notFrozen(auctionId) {
        // commitBid와 동일 — 별칭 함수
        this.commitBid{value: msg.value}(auctionId, commitHash);
    }

    function refund(uint256 auctionId) external notFrozen(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(
            auction.status == AuctionStatus.CANCELLED ||
            (auction.status == AuctionStatus.SETTLED && auction.winner != msg.sender),
            "Not eligible for refund"
        );
        uint256 idx = bidderIndex[auctionId][msg.sender];
        require(idx > 0, "No bid found");
        Bid storage bid = auctionBids[auctionId][idx - 1];
        uint256 amount = bid.deposit;
        require(amount > 0, "Nothing to refund");
        bid.deposit = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Refund failed");
        emit Refunded(auctionId, msg.sender, amount);
    }

    // ─────────────────────────────────────────────
    // 오라클 결과 기록
    // ─────────────────────────────────────────────
    function setOutcome(
        uint256 auctionId,
        Outcome outcome,
        bytes32 evidenceHash
    ) external onlyOperator {
        emit OutcomeSet(auctionId, outcome, evidenceHash);
    }

    // ─────────────────────────────────────────────
    // 분쟁 동결/해제
    // ─────────────────────────────────────────────
    function freeze(uint256 auctionId) external onlyOperator {
        auctions[auctionId].frozen = true;
        emit AuctionFrozen(auctionId);
    }

    function unfreeze(uint256 auctionId) external onlyOperator {
        auctions[auctionId].frozen = false;
        emit AuctionUnfrozen(auctionId);
    }

    // ─────────────────────────────────────────────
    // 조회 함수
    // ─────────────────────────────────────────────
    function getBidCount(uint256 auctionId) external view returns (uint256) {
        return auctionBids[auctionId].length;
    }

    function getBid(uint256 auctionId, uint256 index) external view returns (Bid memory) {
        return auctionBids[auctionId][index];
    }

    // 낙찰자만 본인 보증금 인출 가능 (낙찰 후 잔금 납부 완료 시)
    function withdrawWinnerDeposit(uint256 auctionId) external {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.SETTLED, "Not settled");
        require(auction.winner == msg.sender, "Not winner");
        uint256 idx = bidderIndex[auctionId][msg.sender];
        Bid storage bid = auctionBids[auctionId][idx - 1];
        uint256 amount = bid.deposit;
        require(amount > 0, "Nothing to withdraw");
        bid.deposit = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Withdraw failed");
    }

    receive() external payable {}
}

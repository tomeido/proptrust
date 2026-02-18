// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PropTrustAuction.sol";

contract PropTrustAuctionTest is Test {
    PropTrustAuction public auction;

    address public operator = address(1);
    address public bidder1 = address(2);
    address public bidder2 = address(3);

    uint256 public auctionId;
    uint256 public commitDeadline;
    uint256 public revealDeadline;

    function setUp() public {
        auction = new PropTrustAuction();
        auction.addOperator(operator);

        commitDeadline = block.timestamp + 1 days;
        revealDeadline = block.timestamp + 2 days;

        vm.prank(operator);
        auctionId = auction.createAuction(commitDeadline, revealDeadline, 1 ether);

        // 입찰자에게 ETH 지급
        vm.deal(bidder1, 10 ether);
        vm.deal(bidder2, 10 ether);
    }

    // ─────────────────────────────────────────────
    // 경매 생성 테스트
    // ─────────────────────────────────────────────
    function test_CreateAuction() public view {
        (uint256 id, PropTrustAuction.AuctionStatus status, , , , , , ) = auction.auctions(auctionId);
        assertEq(id, 1);
        assertEq(uint256(status), uint256(PropTrustAuction.AuctionStatus.COMMIT));
    }

    // ─────────────────────────────────────────────
    // Commit Phase 테스트
    // ─────────────────────────────────────────────
    function test_CommitBid() public {
        uint256 amount = 3 ether;
        bytes32 salt = keccak256("secret1");
        bytes32 commitHash = keccak256(abi.encodePacked(amount, salt, bidder1));

        vm.prank(bidder1);
        auction.commitBid{value: 1 ether}(auctionId, commitHash);

        assertEq(auction.getBidCount(auctionId), 1);
        PropTrustAuction.Bid memory bid = auction.getBid(auctionId, 0);
        assertEq(bid.commitHash, commitHash);
        assertEq(bid.deposit, 1 ether);
        assertFalse(bid.revealed);
    }

    function test_CommitBid_RevertIfDeadlinePassed() public {
        vm.warp(commitDeadline + 1);
        bytes32 commitHash = keccak256("hash");
        vm.prank(bidder1);
        vm.expectRevert("Commit deadline passed");
        auction.commitBid{value: 1 ether}(auctionId, commitHash);
    }

    function test_CommitBid_RevertIfDuplicate() public {
        bytes32 commitHash = keccak256("hash");
        vm.startPrank(bidder1);
        auction.commitBid{value: 1 ether}(auctionId, commitHash);
        vm.expectRevert("Already committed");
        auction.commitBid{value: 1 ether}(auctionId, commitHash);
        vm.stopPrank();
    }

    // ─────────────────────────────────────────────
    // Reveal Phase 테스트
    // ─────────────────────────────────────────────
    function _setupRevealPhase() internal returns (uint256 amount1, bytes32 salt1, uint256 amount2, bytes32 salt2) {
        amount1 = 3 ether;
        salt1 = keccak256("secret1");
        bytes32 hash1 = keccak256(abi.encodePacked(amount1, salt1, bidder1));

        amount2 = 5 ether;
        salt2 = keccak256("secret2");
        bytes32 hash2 = keccak256(abi.encodePacked(amount2, salt2, bidder2));

        vm.prank(bidder1);
        auction.commitBid{value: 1 ether}(auctionId, hash1);
        vm.prank(bidder2);
        auction.commitBid{value: 1 ether}(auctionId, hash2);

        // Commit 마감 후 Reveal 시작
        vm.warp(commitDeadline + 1);
        vm.prank(operator);
        auction.startRevealPhase(auctionId);
    }

    function test_RevealBid() public {
        (uint256 amount1, bytes32 salt1, , ) = _setupRevealPhase();

        vm.prank(bidder1);
        auction.revealBid(auctionId, amount1, salt1);

        PropTrustAuction.Bid memory bid = auction.getBid(auctionId, 0);
        assertTrue(bid.revealed);
        assertEq(bid.value, amount1);
    }

    function test_RevealBid_RevertOnHashMismatch() public {
        _setupRevealPhase();

        vm.prank(bidder1);
        vm.expectRevert("Hash mismatch");
        auction.revealBid(auctionId, 99 ether, keccak256("wrong_salt"));
    }

    // ─────────────────────────────────────────────
    // Settlement 테스트
    // ─────────────────────────────────────────────
    function test_SettleAuction_WinnerAndRefund() public {
        (uint256 amount1, bytes32 salt1, uint256 amount2, bytes32 salt2) = _setupRevealPhase();

        vm.prank(bidder1);
        auction.revealBid(auctionId, amount1, salt1);
        vm.prank(bidder2);
        auction.revealBid(auctionId, amount2, salt2);

        // Reveal 마감 후 정산
        vm.warp(revealDeadline + 1);

        uint256 bidder1BalanceBefore = bidder1.balance;

        vm.prank(operator);
        auction.settleAuction(auctionId);

        // 낙찰자 확인 (bidder2가 5 ETH로 최고가)
        (, , , , , address winner, uint256 winningBid, ) = auction.auctions(auctionId);
        assertEq(winner, bidder2);
        assertEq(winningBid, amount2);

        // 패찰자(bidder1) 보증금 환불 확인
        assertEq(bidder1.balance, bidder1BalanceBefore + 1 ether);
    }

    // ─────────────────────────────────────────────
    // 동결 테스트
    // ─────────────────────────────────────────────
    function test_FreezeAndUnfreeze() public {
        vm.prank(operator);
        auction.freeze(auctionId);

        bytes32 commitHash = keccak256("hash");
        vm.prank(bidder1);
        vm.expectRevert("Auction is frozen");
        auction.commitBid{value: 1 ether}(auctionId, commitHash);

        vm.prank(operator);
        auction.unfreeze(auctionId);

        // 동결 해제 후 정상 입찰 가능
        vm.prank(bidder1);
        auction.commitBid{value: 1 ether}(auctionId, commitHash);
        assertEq(auction.getBidCount(auctionId), 1);
    }
}

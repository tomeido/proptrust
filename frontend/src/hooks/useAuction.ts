"use client";

import { useWriteContract, useWaitForTransactionReceipt, useAccount, useBalance } from "wagmi";
import { parseEther, keccak256, encodePacked } from "viem";
import { useState } from "react";

// 컨트랙트 ABI (핵심 함수만)
const AUCTION_ABI = [
    {
        name: "commitBid",
        type: "function",
        stateMutability: "payable",
        inputs: [
            { name: "auctionId", type: "uint256" },
            { name: "commitHash", type: "bytes32" },
        ],
        outputs: [],
    },
    {
        name: "revealBid",
        type: "function",
        stateMutability: "nonpayable",
        inputs: [
            { name: "auctionId", type: "uint256" },
            { name: "amount", type: "uint256" },
            { name: "salt", type: "bytes32" },
        ],
        outputs: [],
    },
    {
        name: "settleAuction",
        type: "function",
        stateMutability: "nonpayable",
        inputs: [{ name: "auctionId", type: "uint256" }],
        outputs: [],
    },
    {
        name: "getBidCount",
        type: "function",
        stateMutability: "view",
        inputs: [{ name: "auctionId", type: "uint256" }],
        outputs: [{ name: "", type: "uint256" }],
    },
] as const;

const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000") as `0x${string}`;

/**
 * 봉인입찰 커밋 훅
 * 스마트 컨트랙트 commitBid() 호출 + 보증금 예치
 */
export function useCommitBid() {
    const { writeContract, data: hash, isPending, error } = useWriteContract();
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

    const commit = (
        auctionId: bigint,
        amount: string,       // ETH 단위 입찰가
        salt: string,         // 비밀키
        deposit: string,      // ETH 단위 보증금
        bidderAddress: `0x${string}`
    ) => {
        const amountWei = parseEther(amount);
        const saltBytes = keccak256(encodePacked(["string"], [salt]));
        const commitHash = keccak256(
            encodePacked(["uint256", "bytes32", "address"], [amountWei, saltBytes, bidderAddress])
        );

        writeContract({
            address: CONTRACT_ADDRESS,
            abi: AUCTION_ABI,
            functionName: "commitBid",
            args: [auctionId, commitHash],
            value: parseEther(deposit),
        });

        return commitHash;
    };

    return { commit, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * 입찰가 공개 훅
 * 스마트 컨트랙트 revealBid() 호출
 */
export function useRevealBid() {
    const { writeContract, data: hash, isPending, error } = useWriteContract();
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

    const reveal = (auctionId: bigint, amount: string, salt: string) => {
        const amountWei = parseEther(amount);
        const saltBytes = keccak256(encodePacked(["string"], [salt]));

        writeContract({
            address: CONTRACT_ADDRESS,
            abi: AUCTION_ABI,
            functionName: "revealBid",
            args: [auctionId, amountWei, saltBytes],
        });
    };

    return { reveal, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * 지갑 잔액 조회 훅
 */
export function useWalletBalance() {
    const { address } = useAccount();
    const { data: balance } = useBalance({ address });
    return balance;
}

/**
 * 로컬 스토리지에 입찰 정보 저장/조회 (Salt 분실 방지)
 */
const BID_STORAGE_KEY = "proptrust_bids";

interface StoredBid {
    auctionId: string;
    amount: string;
    salt: string;
    commitHash: string;
    timestamp: number;
}

export function saveBidLocally(bid: StoredBid) {
    const existing: StoredBid[] = JSON.parse(localStorage.getItem(BID_STORAGE_KEY) || "[]");
    const updated = [...existing.filter((b) => b.auctionId !== bid.auctionId), bid];
    localStorage.setItem(BID_STORAGE_KEY, JSON.stringify(updated));
}

export function getStoredBid(auctionId: string): StoredBid | null {
    const bids: StoredBid[] = JSON.parse(localStorage.getItem(BID_STORAGE_KEY) || "[]");
    return bids.find((b) => b.auctionId === auctionId) || null;
}

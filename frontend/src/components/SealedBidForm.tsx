"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { keccak256, encodePacked, parseEther } from "viem";
import { useCommitBid, saveBidLocally } from "@/hooks/useAuction";

interface SealedBidFormProps {
    auctionId: string;
    onChainAuctionId?: bigint;
    minBidAmount?: string;
    onSuccess?: () => void;
}

export function SealedBidForm({
    auctionId,
    onChainAuctionId,
    minBidAmount,
    onSuccess,
}: SealedBidFormProps) {
    const { address, isConnected } = useAccount();
    const { commit, hash, isPending, isConfirming, isSuccess, error } = useCommitBid();

    const [amount, setAmount] = useState("");
    const [deposit, setDeposit] = useState("");
    const [salt] = useState(() => Math.random().toString(36).slice(2) + Date.now().toString(36));
    const [step, setStep] = useState<"form" | "confirm">("form");
    const [commitHash, setCommitHash] = useState("");

    const generateHash = () => {
        if (!amount || !address) return;
        const amountWei = parseEther(amount);
        const saltBytes = keccak256(encodePacked(["string"], [salt]));
        const hash = keccak256(
            encodePacked(["uint256", "bytes32", "address"], [amountWei, saltBytes, address])
        );
        setCommitHash(hash);
        // 보증금 기본값: 최저입찰가의 10% (ETH 기준)
        if (minBidAmount && !deposit) {
            const minEth = Number(minBidAmount) / 1e18;
            setDeposit((minEth * 0.1).toFixed(4));
        }
        setStep("confirm");
    };

    const handleCommit = async () => {
        if (!address || !amount || !deposit) return;

        // 온체인 트랜잭션 (컨트랙트 주소가 설정된 경우)
        if (onChainAuctionId) {
            commit(onChainAuctionId, amount, salt, deposit, address);
        }

        // 백엔드 기록 (항상 실행)
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/bids/commit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                auction_id: auctionId,
                user_id: address,
                commit_hash: commitHash,
                tx_hash: hash || null,
                deposit: parseEther(deposit).toString(),
            }),
        }).catch(console.error);

        // 로컬 스토리지에 Salt 저장 (분실 방지)
        saveBidLocally({
            auctionId,
            amount,
            salt,
            commitHash,
            timestamp: Date.now(),
        });

        onSuccess?.();
    };

    if (isSuccess) {
        return (
            <div className="p-6 bg-green-900/20 rounded-xl border border-green-700/50 text-center">
                <div className="text-4xl mb-3">✅</div>
                <h3 className="text-lg font-semibold text-green-400">봉인입찰 완료!</h3>
                <p className="text-sm text-gray-400 mt-2">입찰가는 공개 기간까지 비공개로 보호됩니다.</p>
                {hash && (
                    <a
                        href={`https://sepolia.basescan.org/tx/${hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline mt-3 block"
                    >
                        트랜잭션 확인 ↗
                    </a>
                )}
                <div className="mt-4 p-3 bg-gray-800 rounded-lg text-left">
                    <p className="text-xs text-yellow-400 mb-1">⚠️ 공개 기간에 필요합니다 — 반드시 저장하세요!</p>
                    <p className="text-xs font-mono text-gray-300">Salt: {salt}</p>
                    <p className="text-xs font-mono text-gray-300">Amount: {amount} ETH</p>
                </div>
            </div>
        );
    }

    if (!isConnected) {
        return (
            <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
                <p className="text-gray-400 text-sm">입찰하려면 지갑을 연결하세요.</p>
            </div>
        );
    }

    if (step === "confirm") {
        return (
            <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700 space-y-4">
                <h3 className="text-lg font-semibold">🔒 입찰 확인</h3>
                <dl className="space-y-2 text-sm">
                    {[
                        { label: "입찰가", value: `${amount} ETH`, highlight: true },
                        { label: "보증금", value: `${deposit} ETH` },
                        { label: "Salt", value: salt, mono: true },
                        { label: "커밋 해시", value: `${commitHash.slice(0, 20)}...`, mono: true },
                    ].map(({ label, value, highlight, mono }) => (
                        <div key={label} className="flex justify-between gap-4">
                            <dt className="text-gray-400">{label}</dt>
                            <dd className={`${highlight ? "text-blue-400 font-bold" : "text-gray-300"} ${mono ? "font-mono text-xs" : ""}`}>
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
                <div className="p-3 bg-yellow-900/20 border border-yellow-700/30 rounded-lg">
                    <p className="text-xs text-yellow-400">⚠️ Salt를 반드시 저장하세요. 공개 기간에 필요합니다.</p>
                </div>
                {error && (
                    <div className="p-3 bg-red-900/20 border border-red-700/30 rounded-lg">
                        <p className="text-xs text-red-400">오류: {error.message}</p>
                    </div>
                )}
                <div className="flex gap-3">
                    <button
                        onClick={() => setStep("form")}
                        className="flex-1 py-2 border border-gray-600 rounded-lg text-sm hover:bg-gray-700 transition-colors"
                    >
                        수정
                    </button>
                    <button
                        onClick={handleCommit}
                        disabled={isPending || isConfirming}
                        className="flex-1 py-2 bg-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                        {isPending ? "서명 대기..." : isConfirming ? "확인 중..." : "입찰 제출"}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700 space-y-4">
            <h3 className="text-lg font-semibold">🔒 봉인입찰</h3>
            <p className="text-sm text-gray-400">입찰가는 공개 기간 전까지 완전히 비공개입니다.</p>
            <div className="space-y-3">
                <div>
                    <label className="block text-sm text-gray-400 mb-1">입찰가 (ETH)</label>
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="예: 1.5"
                        step="0.01"
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>
                <div>
                    <label className="block text-sm text-gray-400 mb-1">보증금 (ETH)</label>
                    <input
                        type="number"
                        value={deposit}
                        onChange={(e) => setDeposit(e.target.value)}
                        placeholder="최저입찰가의 10%"
                        step="0.001"
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>
                <div>
                    <label className="block text-sm text-gray-400 mb-1">Salt (자동 생성)</label>
                    <input
                        type="text"
                        value={salt}
                        readOnly
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-sm font-mono text-gray-500"
                    />
                </div>
            </div>
            <button
                onClick={generateHash}
                disabled={!amount || !deposit}
                className="w-full py-3 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
                해시 생성 & 확인
            </button>
        </div>
    );
}

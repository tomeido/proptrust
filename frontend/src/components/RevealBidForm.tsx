"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { useRevealBid, getStoredBid } from "@/hooks/useAuction";

interface RevealBidFormProps {
    auctionId: string;
    onChainAuctionId: bigint;
}

export function RevealBidForm({ auctionId, onChainAuctionId }: RevealBidFormProps) {
    const { address, isConnected } = useAccount();
    const { reveal, isPending, isConfirming, isSuccess, error } = useRevealBid();

    const stored = getStoredBid(auctionId);
    const [amount, setAmount] = useState(stored?.amount || "");
    const [salt, setSalt] = useState(stored?.salt || "");
    const [step, setStep] = useState<"form" | "done">("form");

    const handleReveal = async () => {
        if (!amount || !salt) return;
        reveal(onChainAuctionId, amount, salt);

        // 백엔드에도 Reveal 기록
        if (address) {
            await fetch("/api/bids/reveal", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    auction_id: auctionId,
                    user_id: address,
                    amount,
                    salt,
                }),
            }).catch(console.error);
        }
    };

    if (isSuccess) {
        return (
            <div className="p-6 bg-green-900/20 rounded-xl border border-green-700/50 text-center">
                <div className="text-4xl mb-3">🎉</div>
                <h3 className="text-lg font-semibold text-green-400">공개 완료!</h3>
                <p className="text-sm text-gray-400 mt-2">입찰가가 성공적으로 공개되었습니다.</p>
            </div>
        );
    }

    if (!isConnected) {
        return (
            <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
                <p className="text-gray-400 text-sm">지갑을 연결하세요.</p>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gray-800/50 rounded-xl border border-yellow-700/30 space-y-4">
            <div className="flex items-center gap-2">
                <span className="text-xl">📣</span>
                <h3 className="text-lg font-semibold">입찰가 공개 (Reveal)</h3>
            </div>
            <p className="text-sm text-gray-400">
                입찰 시 저장한 금액과 Salt를 입력하여 입찰가를 공개합니다.
            </p>

            {stored && (
                <div className="p-3 bg-blue-900/20 border border-blue-700/30 rounded-lg">
                    <p className="text-xs text-blue-400">💾 저장된 입찰 정보가 자동으로 입력되었습니다.</p>
                </div>
            )}

            <div className="space-y-3">
                <div>
                    <label className="block text-sm text-gray-400 mb-1">입찰가 (ETH)</label>
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="커밋 시 입력한 금액"
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-sm focus:outline-none focus:border-yellow-500"
                    />
                </div>
                <div>
                    <label className="block text-sm text-gray-400 mb-1">Salt (비밀키)</label>
                    <input
                        type="text"
                        value={salt}
                        onChange={(e) => setSalt(e.target.value)}
                        placeholder="커밋 시 저장한 Salt"
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-sm font-mono focus:outline-none focus:border-yellow-500"
                    />
                </div>
            </div>

            {error && (
                <div className="p-3 bg-red-900/20 border border-red-700/30 rounded-lg">
                    <p className="text-xs text-red-400">오류: {error.message}</p>
                </div>
            )}

            <button
                onClick={handleReveal}
                disabled={!amount || !salt || isPending || isConfirming}
                className="w-full py-3 bg-yellow-600 rounded-lg font-semibold hover:bg-yellow-700 transition-colors disabled:opacity-50"
            >
                {isPending ? "서명 대기 중..." : isConfirming ? "블록 확인 중..." : "입찰가 공개"}
            </button>
        </div>
    );
}

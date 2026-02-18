"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { useWalletBalance } from "@/hooks/useAuction";

interface EscrowItem {
    id: string;
    auction_id: string;
    amount: string;
    status: string;
    tx_hash?: string;
    locked_at: string;
}

const STATUS_STYLE: Record<string, string> = {
    locked: "text-blue-400 bg-blue-900/20 border-blue-700/30",
    refunded: "text-green-400 bg-green-900/20 border-green-700/30",
    settled: "text-yellow-400 bg-yellow-900/20 border-yellow-700/30",
    frozen: "text-red-400 bg-red-900/20 border-red-700/30",
};

const STATUS_LABEL: Record<string, string> = {
    locked: "🔒 예치 중",
    refunded: "✅ 환불 완료",
    settled: "💰 정산 완료",
    frozen: "❄️ 동결",
};

function formatETH(wei: string) {
    const eth = Number(BigInt(wei)) / 1e18;
    return `${eth.toFixed(4)} ETH`;
}

export default function EscrowDashboard() {
    const { address, isConnected } = useAccount();
    const balance = useWalletBalance();
    const [deposits, setDeposits] = useState<EscrowItem[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!address) return;
        setLoading(true);
        // TODO: 사용자별 에스크로 조회 API 추가 (Sprint 7-8)
        // 현재는 빈 목록
        setLoading(false);
    }, [address]);

    const totalLocked = deposits
        .filter((d) => d.status === "locked")
        .reduce((sum, d) => sum + Number(BigInt(d.amount)), 0);

    if (!isConnected) {
        return (
            <div className="text-center py-20 text-gray-500">
                <div className="text-5xl mb-4">🔒</div>
                <p>지갑을 연결하면 에스크로 현황을 확인할 수 있습니다.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* 요약 카드 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                    <p className="text-xs text-gray-500 mb-1">지갑 잔액</p>
                    <p className="text-2xl font-bold text-blue-300">
                        {balance ? `${(Number(balance.value) / 1e18).toFixed(4)} ${balance.symbol}` : "—"}
                    </p>
                </div>
                <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                    <p className="text-xs text-gray-500 mb-1">예치 중인 보증금</p>
                    <p className="text-2xl font-bold text-yellow-300">
                        {(totalLocked / 1e18).toFixed(4)} ETH
                    </p>
                </div>
                <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                    <p className="text-xs text-gray-500 mb-1">진행 중인 입찰</p>
                    <p className="text-2xl font-bold">
                        {deposits.filter((d) => d.status === "locked").length}건
                    </p>
                </div>
            </div>

            {/* 에스크로 목록 */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4">보증금 내역</h2>
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-16 bg-gray-800 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : deposits.length === 0 ? (
                    <div className="text-center py-10 text-gray-500">
                        <p>예치된 보증금이 없습니다.</p>
                        <a href="/auctions" className="text-sm text-blue-400 hover:underline mt-2 block">
                            경매 목록에서 입찰하기 →
                        </a>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {deposits.map((deposit) => (
                            <div
                                key={deposit.id}
                                className="flex items-center gap-4 p-4 bg-gray-800/50 rounded-lg border border-gray-700/50"
                            >
                                <div className="flex-1">
                                    <p className="text-sm font-mono text-gray-400">{deposit.auction_id.slice(0, 8)}...</p>
                                    <p className="text-lg font-bold">{formatETH(deposit.amount)}</p>
                                    <p className="text-xs text-gray-500">
                                        {new Date(deposit.locked_at).toLocaleDateString("ko-KR")}
                                    </p>
                                </div>
                                <span className={`text-xs px-3 py-1 rounded-full border ${STATUS_STYLE[deposit.status] || STATUS_STYLE.locked}`}>
                                    {STATUS_LABEL[deposit.status] || deposit.status}
                                </span>
                                {deposit.tx_hash && (
                                    <a
                                        href={`https://sepolia.basescan.org/tx/${deposit.tx_hash}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-gray-500 hover:text-blue-400 transition-colors"
                                    >
                                        Tx ↗
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

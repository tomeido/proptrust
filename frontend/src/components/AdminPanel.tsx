"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";

interface PendingProof {
    id: string;
    auction_id: string;
    ipfs_hash: string;
    ipfs_url: string;
    proof_type: string;
    status: string;
    created_at: string;
}

interface PendingDecision {
    auction_id: string;
    case_number: string;
    status: string;
    bid_count: number;
}

export default function AdminPanel() {
    const { address, isConnected } = useAccount();
    const [proofs, setProofs] = useState<PendingProof[]>([]);
    const [pendingAuctions, setPendingAuctions] = useState<PendingDecision[]>([]);
    const [activeTab, setActiveTab] = useState<"proofs" | "oracle" | "crawler">("proofs");
    const [loading, setLoading] = useState(false);
    const [crawlStatus, setCrawlStatus] = useState<string | null>(null);

    const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    // 증빙 승인/반려
    const handleVerifyProof = async (proofId: string, approved: boolean) => {
        const res = await fetch(`${API}/api/proofs/${proofId}/verify?approved=${approved}`, {
            method: "PATCH",
        });
        if (res.ok) {
            setProofs((prev) => prev.filter((p) => p.id !== proofId));
        }
    };

    // 오라클 결과 확정
    const handleDecide = async (auctionId: string, outcome: string) => {
        const res = await fetch(`${API}/api/oracle/decide`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                auction_id: auctionId,
                operator_id: address,
                outcome,
                evidence_hash: null,
            }),
        });
        if (res.ok) {
            setPendingAuctions((prev) => prev.filter((a) => a.auction_id !== auctionId));
        }
    };

    // 크롤러 실행
    const handleCrawl = async (useSample: boolean) => {
        setLoading(true);
        setCrawlStatus(null);
        try {
            const res = await fetch(
                `${API}/api/crawler/crawl?use_sample=${useSample}&pages=1`,
                { method: "POST" }
            );
            const data = await res.json();
            setCrawlStatus(data.message);
        } catch {
            setCrawlStatus("크롤러 실행 실패 — 백엔드 서버를 확인하세요.");
        } finally {
            setLoading(false);
        }
    };

    if (!isConnected) {
        return (
            <div className="text-center py-20 text-gray-500">
                <div className="text-5xl mb-4">🔐</div>
                <p>운영자 지갑을 연결하세요.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* 탭 */}
            <div className="flex gap-2 border-b border-gray-800 pb-0">
                {[
                    { key: "proofs", label: "📄 증빙 검토" },
                    { key: "oracle", label: "⚖️ 결과 확정" },
                    { key: "crawler", label: "🕷️ 크롤러" },
                ].map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key as typeof activeTab)}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === key
                                ? "border-blue-500 text-blue-400"
                                : "border-transparent text-gray-500 hover:text-gray-300"
                            }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* 증빙 검토 탭 */}
            {activeTab === "proofs" && (
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">대기 중인 증빙</h2>
                    {proofs.length === 0 ? (
                        <div className="text-center py-10 text-gray-500">
                            <p>검토할 증빙이 없습니다.</p>
                        </div>
                    ) : (
                        proofs.map((proof) => (
                            <div
                                key={proof.id}
                                className="p-4 bg-gray-900 border border-gray-800 rounded-xl flex items-center gap-4"
                            >
                                <div className="flex-1">
                                    <p className="text-sm font-mono text-gray-400">{proof.proof_type}</p>
                                    <a
                                        href={proof.ipfs_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-blue-400 hover:underline"
                                    >
                                        IPFS: {proof.ipfs_hash?.slice(0, 20)}... ↗
                                    </a>
                                    <p className="text-xs text-gray-600 mt-1">
                                        {new Date(proof.created_at).toLocaleString("ko-KR")}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleVerifyProof(proof.id, true)}
                                        className="px-3 py-1.5 text-xs bg-green-700 hover:bg-green-600 rounded-lg transition-colors"
                                    >
                                        승인
                                    </button>
                                    <button
                                        onClick={() => handleVerifyProof(proof.id, false)}
                                        className="px-3 py-1.5 text-xs bg-red-800 hover:bg-red-700 rounded-lg transition-colors"
                                    >
                                        반려
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* 오라클 결과 확정 탭 */}
            {activeTab === "oracle" && (
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">결과 확정 대기 경매</h2>
                    {pendingAuctions.length === 0 ? (
                        <div className="text-center py-10 text-gray-500">
                            <p>결과 확정이 필요한 경매가 없습니다.</p>
                        </div>
                    ) : (
                        pendingAuctions.map((auction) => (
                            <div
                                key={auction.auction_id}
                                className="p-4 bg-gray-900 border border-gray-800 rounded-xl"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div>
                                        <p className="font-mono text-sm">{auction.case_number}</p>
                                        <p className="text-xs text-gray-500">입찰 {auction.bid_count}건</p>
                                    </div>
                                    <span className="text-xs px-2 py-1 bg-orange-900/30 text-orange-400 rounded-full border border-orange-700/30">
                                        결과 대기
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    {["success", "cancelled", "disputed"].map((outcome) => (
                                        <button
                                            key={outcome}
                                            onClick={() => handleDecide(auction.auction_id, outcome)}
                                            className={`flex-1 py-2 text-xs rounded-lg transition-colors ${outcome === "success"
                                                    ? "bg-green-700 hover:bg-green-600"
                                                    : outcome === "cancelled"
                                                        ? "bg-gray-700 hover:bg-gray-600"
                                                        : "bg-red-800 hover:bg-red-700"
                                                }`}
                                        >
                                            {outcome === "success" ? "✅ 낙찰" : outcome === "cancelled" ? "❌ 취소" : "⚠️ 분쟁"}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* 크롤러 탭 */}
            {activeTab === "crawler" && (
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">경매 데이터 수집</h2>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                            <h3 className="text-sm font-semibold mb-2">🧪 샘플 데이터</h3>
                            <p className="text-xs text-gray-400 mb-4">
                                실제 크롤링 없이 테스트용 샘플 경매 10건을 DB에 적재합니다.
                            </p>
                            <button
                                onClick={() => handleCrawl(true)}
                                disabled={loading}
                                className="w-full py-2 text-sm bg-blue-700 hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {loading ? "실행 중..." : "샘플 데이터 적재"}
                            </button>
                        </div>
                        <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                            <h3 className="text-sm font-semibold mb-2">🕷️ 실제 크롤링</h3>
                            <p className="text-xs text-gray-400 mb-4">
                                법원경매 사이트에서 실제 데이터를 수집합니다. (IP 차단 주의)
                            </p>
                            <button
                                onClick={() => handleCrawl(false)}
                                disabled={loading}
                                className="w-full py-2 text-sm bg-orange-700 hover:bg-orange-600 rounded-lg transition-colors disabled:opacity-50"
                            >
                                {loading ? "실행 중..." : "크롤링 시작"}
                            </button>
                        </div>
                    </div>
                    {crawlStatus && (
                        <div className="p-4 bg-gray-900 border border-gray-700 rounded-xl">
                            <p className="text-sm text-green-400">✓ {crawlStatus}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

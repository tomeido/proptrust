import { getAuction } from "@/lib/api";
import { SealedBidForm } from "@/components/SealedBidForm";
import { DocumentChecklist } from "@/components/DocumentChecklist";
import { notFound } from "next/navigation";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
    upcoming: { label: "경매 예정", color: "text-gray-400 bg-gray-800/60 border-gray-700" },
    commit: { label: "🔒 입찰 진행 중", color: "text-blue-400 bg-blue-900/30 border-blue-700/50" },
    reveal: { label: "📣 공개 기간", color: "text-yellow-400 bg-yellow-900/30 border-yellow-700/50" },
    pending_result: { label: "⏳ 결과 대기", color: "text-orange-400 bg-orange-900/30 border-orange-700/50" },
    settled: { label: "✅ 정산 완료", color: "text-green-400 bg-green-900/30 border-green-700/50" },
    cancelled: { label: "❌ 취소", color: "text-red-400 bg-red-900/30 border-red-700/50" },
};

function formatKRW(amount?: string | null) {
    if (!amount) return "—";
    const n = Number(amount);
    if (n >= 1_0000_0000) return `${(n / 1_0000_0000).toFixed(1)}억원`;
    if (n >= 1_0000) return `${(n / 1_0000).toFixed(0)}만원`;
    return `${n.toLocaleString()}원`;
}

function formatDate(dt?: string | null) {
    if (!dt) return "—";
    return new Date(dt).toLocaleString("ko-KR", {
        year: "numeric", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

export default async function AuctionDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    let auction;
    try {
        auction = await getAuction(id);
    } catch {
        notFound();
    }

    const statusInfo = STATUS_LABELS[auction.status] || STATUS_LABELS.upcoming;
    const isCommitPhase = auction.status === "commit";

    return (
        <div className="max-w-5xl mx-auto">
            {/* 헤더 */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-3">
                    <a href="/auctions" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
                        ← 경매 목록
                    </a>
                    <span className="text-gray-700">/</span>
                    <span className="text-sm font-mono text-gray-400">{auction.case_number}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold mb-2">
                            {auction.court_name || "법원 경매"}
                        </h1>
                        <p className="text-gray-400 font-mono text-sm">{auction.case_number}</p>
                    </div>
                    <span className={`px-4 py-2 rounded-xl text-sm font-semibold border ${statusInfo.color}`}>
                        {statusInfo.label}
                    </span>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* 왼쪽: 경매 정보 */}
                <div className="lg:col-span-2 space-y-6">
                    {/* 기본 정보 카드 */}
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                        <h2 className="text-lg font-semibold mb-4">📋 경매 정보</h2>
                        <dl className="grid grid-cols-2 gap-4">
                            {[
                                { label: "최저입찰가", value: formatKRW(auction.min_bid_amount) },
                                { label: "경매 채널", value: auction.channel === "court" ? "법원 경매" : auction.channel },
                                { label: "경매일", value: formatDate(auction.auction_date) },
                                { label: "입찰 마감", value: formatDate(auction.commit_deadline) },
                                { label: "공개 마감", value: formatDate(auction.reveal_deadline) },
                            ].map(({ label, value }) => (
                                <div key={label}>
                                    <dt className="text-xs text-gray-500 mb-1">{label}</dt>
                                    <dd className="text-sm font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        {auction.description && (
                            <div className="mt-4 pt-4 border-t border-gray-800">
                                <dt className="text-xs text-gray-500 mb-1">비고</dt>
                                <dd className="text-sm text-gray-300">{auction.description}</dd>
                            </div>
                        )}
                    </div>

                    {/* 입찰 타임라인 */}
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                        <h2 className="text-lg font-semibold mb-4">⏱️ 진행 타임라인</h2>
                        <div className="space-y-3">
                            {[
                                { step: "1", label: "봉인입찰 (Commit)", deadline: auction.commit_deadline, done: ["reveal", "pending_result", "settled"].includes(auction.status) },
                                { step: "2", label: "입찰가 공개 (Reveal)", deadline: auction.reveal_deadline, done: ["pending_result", "settled"].includes(auction.status) },
                                { step: "3", label: "대리인 제출 증빙", deadline: null, done: ["pending_result", "settled"].includes(auction.status) },
                                { step: "4", label: "결과 확정 (오라클)", deadline: null, done: auction.status === "settled" },
                                { step: "5", label: "정산 완료", deadline: null, done: auction.status === "settled" },
                            ].map(({ step, label, deadline, done }) => (
                                <div key={step} className="flex items-center gap-3">
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${done ? "bg-green-600 text-white" : "bg-gray-800 text-gray-400 border border-gray-700"}`}>
                                        {done ? "✓" : step}
                                    </div>
                                    <div className="flex-1">
                                        <p className={`text-sm ${done ? "text-gray-300" : "text-gray-400"}`}>{label}</p>
                                        {deadline && <p className="text-xs text-gray-600">{formatDate(deadline)}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 서류 체크리스트 */}
                    <DocumentChecklist auctionId={id} />
                </div>

                {/* 오른쪽: 입찰 패널 */}
                <div className="space-y-4">
                    {/* 최저입찰가 강조 */}
                    <div className="bg-gradient-to-br from-blue-900/40 to-cyan-900/20 border border-blue-700/30 rounded-xl p-5 text-center">
                        <p className="text-xs text-gray-400 mb-1">최저입찰가</p>
                        <p className="text-3xl font-bold text-blue-300">
                            {formatKRW(auction.min_bid_amount)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            보증금: {formatKRW(auction.min_bid_amount ? String(Math.floor(Number(auction.min_bid_amount) * 0.1)) : undefined)}
                        </p>
                    </div>

                    {/* 봉인입찰 폼 */}
                    {isCommitPhase ? (
                        <SealedBidForm
                            auctionId={id}
                            minBidAmount={auction.min_bid_amount || undefined}
                        />
                    ) : (
                        <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl text-center">
                            <p className="text-sm text-gray-400">
                                {auction.status === "upcoming" && "입찰 기간이 시작되지 않았습니다."}
                                {auction.status === "reveal" && "공개 기간입니다. 입찰가를 공개하세요."}
                                {auction.status === "pending_result" && "결과를 기다리는 중입니다."}
                                {auction.status === "settled" && "경매가 완료되었습니다."}
                                {auction.status === "cancelled" && "취소된 경매입니다."}
                            </p>
                        </div>
                    )}

                    {/* 대리인 안내 */}
                    <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
                        <h3 className="text-sm font-semibold mb-3">🤝 대리인 서비스</h3>
                        <p className="text-xs text-gray-400 mb-3">
                            현지 법원에 직접 방문하지 않아도 검증된 대리인이 입찰을 대신 진행합니다.
                        </p>
                        <a
                            href="/agents"
                            className="block w-full py-2 text-center text-sm border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors"
                        >
                            대리인 찾기 →
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}

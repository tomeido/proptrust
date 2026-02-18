import Link from "next/link";
import { getAuctions, type Auction } from "@/lib/api";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
    upcoming: { label: "예정", color: "text-gray-400 bg-gray-800" },
    commit: { label: "입찰 중", color: "text-blue-400 bg-blue-900/30" },
    reveal: { label: "공개 중", color: "text-yellow-400 bg-yellow-900/30" },
    pending_result: { label: "결과 대기", color: "text-orange-400 bg-orange-900/30" },
    settled: { label: "정산 완료", color: "text-green-400 bg-green-900/30" },
    cancelled: { label: "취소", color: "text-red-400 bg-red-900/30" },
};

export default async function AuctionsPage() {
    let auctions: { total: number; items: Auction[] } = { total: 0, items: [] };
    try {
        auctions = await getAuctions({ limit: 20 });
    } catch {
        // 백엔드 미연결 시 빈 목록 표시
    }

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold">경매 목록</h1>
                <p className="text-gray-400 mt-2">총 {auctions.total}건의 경매가 진행 중입니다.</p>
            </div>

            {auctions.items.length === 0 ? (
                <div className="text-center py-20 text-gray-500">
                    <div className="text-5xl mb-4">🏚️</div>
                    <p>등록된 경매가 없습니다.</p>
                    <p className="text-sm mt-2">백엔드 서버가 실행 중인지 확인하세요.</p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {auctions.items.map((auction) => {
                        const statusInfo = STATUS_LABELS[auction.status] || STATUS_LABELS.upcoming;
                        return (
                            <Link
                                key={auction.id}
                                href={`/auctions/${auction.id}`}
                                className="block p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-blue-600/50 hover:bg-gray-800/50 transition-all"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <span className="text-xs font-mono text-gray-500">{auction.case_number}</span>
                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusInfo.color}`}>
                                        {statusInfo.label}
                                    </span>
                                </div>
                                <h3 className="font-semibold text-sm mb-2">
                                    {auction.court_name || "법원 경매"}
                                </h3>
                                {auction.min_bid_amount && (
                                    <p className="text-xs text-gray-400">
                                        최저입찰가:{" "}
                                        <span className="text-blue-400 font-mono">
                                            {Number(auction.min_bid_amount).toLocaleString()}원
                                        </span>
                                    </p>
                                )}
                                {auction.auction_date && (
                                    <p className="text-xs text-gray-500 mt-1">
                                        경매일: {new Date(auction.auction_date).toLocaleDateString("ko-KR")}
                                    </p>
                                )}
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

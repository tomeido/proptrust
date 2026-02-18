"use client";

import { WatchlistPage } from "@/components/Watchlist";

export default function MyWatchlistPage() {
    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold">관심 목록</h1>
                <p className="text-gray-400 mt-2">저장한 경매 물건을 확인하세요.</p>
            </div>
            <WatchlistPage />
        </div>
    );
}

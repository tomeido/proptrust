"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { type Auction } from "@/lib/api";

const STORAGE_KEY = "proptrust_watchlist";

export function useWatchlist() {
    const [watchlist, setWatchlist] = useState<string[]>([]);

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) setWatchlist(JSON.parse(stored));
    }, []);

    const toggle = (auctionId: string) => {
        setWatchlist((prev) => {
            const next = prev.includes(auctionId)
                ? prev.filter((id) => id !== auctionId)
                : [...prev, auctionId];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            return next;
        });
    };

    const isWatching = (auctionId: string) => watchlist.includes(auctionId);

    return { watchlist, toggle, isWatching };
}

interface WatchlistButtonProps {
    auctionId: string;
}

export function WatchlistButton({ auctionId }: WatchlistButtonProps) {
    const { toggle, isWatching } = useWatchlist();
    const watching = isWatching(auctionId);

    return (
        <button
            onClick={() => toggle(auctionId)}
            title={watching ? "관심 목록에서 제거" : "관심 목록에 추가"}
            className={`p-2 rounded-lg border transition-colors ${watching
                    ? "border-yellow-600/50 text-yellow-400 bg-yellow-900/20"
                    : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"
                }`}
        >
            {watching ? "★" : "☆"}
        </button>
    );
}

export function WatchlistPage() {
    const { watchlist } = useWatchlist();
    const [auctions, setAuctions] = useState<Auction[]>([]);

    useEffect(() => {
        if (watchlist.length === 0) return;
        Promise.all(
            watchlist.map((id) =>
                fetch(`/api/auctions/${id}`).then((r) => r.json()).catch(() => null)
            )
        ).then((results) => setAuctions(results.filter(Boolean)));
    }, [watchlist]);

    if (watchlist.length === 0) {
        return (
            <div className="text-center py-20 text-gray-500">
                <div className="text-5xl mb-4">☆</div>
                <p>관심 목록이 비어있습니다.</p>
                <Link href="/auctions" className="text-sm text-blue-400 hover:underline mt-2 block">
                    경매 목록 보기 →
                </Link>
            </div>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {auctions.map((auction) => (
                <Link
                    key={auction.id}
                    href={`/auctions/${auction.id}`}
                    className="block p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-yellow-600/30 transition-all"
                >
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-yellow-400 text-sm">★</span>
                        <span className="text-xs font-mono text-gray-500">{auction.case_number}</span>
                    </div>
                    <h3 className="font-semibold text-sm">{auction.court_name || "법원 경매"}</h3>
                    <p className="text-xs text-gray-500 mt-1">{auction.status}</p>
                </Link>
            ))}
        </div>
    );
}

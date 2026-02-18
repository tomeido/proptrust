"use client";

import { useEffect, useState } from "react";
import { getTimeline, type Timeline } from "@/lib/api";

interface AuctionTimelineProps {
    auctionId: string;
}

export function AuctionTimeline({ auctionId }: AuctionTimelineProps) {
    const [timeline, setTimeline] = useState<Timeline | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getTimeline(auctionId)
            .then(setTimeline)
            .catch(() => setTimeline(null))
            .finally(() => setLoading(false));
    }, [auctionId]);

    if (loading) {
        return (
            <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl animate-pulse">
                <div className="h-4 bg-gray-800 rounded w-1/3 mb-4" />
                {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center gap-3 mb-3">
                        <div className="w-7 h-7 rounded-full bg-gray-800" />
                        <div className="h-3 bg-gray-800 rounded flex-1" />
                    </div>
                ))}
            </div>
        );
    }

    if (!timeline) return null;

    return (
        <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl">
            <h3 className="text-sm font-semibold mb-4">📊 실시간 진행 현황</h3>
            <div className="space-y-3">
                {timeline.timeline.map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                        <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${item.done
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-800 text-gray-500 border border-gray-700"
                                }`}
                        >
                            {item.done ? "✓" : i + 1}
                        </div>
                        <div className="flex-1">
                            <p className={`text-sm ${item.done ? "text-gray-200" : "text-gray-500"}`}>
                                {item.step}
                            </p>
                            {item.count !== undefined && (
                                <p className="text-xs text-gray-600">{item.count}건</p>
                            )}
                            {item.outcome && (
                                <p className="text-xs text-blue-400">결과: {item.outcome}</p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

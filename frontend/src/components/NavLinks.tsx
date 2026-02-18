"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
    { href: "/auctions", label: "경매 목록" },
    { href: "/my-bids", label: "내 입찰" },
    { href: "/watchlist", label: "관심 목록" },
    { href: "/agents", label: "대리인" },
    { href: "/admin", label: "관리자", adminOnly: true },
];

export function NavLinks() {
    const pathname = usePathname();

    return (
        <>
            {/* 데스크탑 */}
            <div className="hidden md:flex items-center gap-1">
                {NAV_ITEMS.map(({ href, label, adminOnly }) => {
                    const isActive = pathname === href || pathname.startsWith(href + "/");
                    return (
                        <Link
                            key={href}
                            href={href}
                            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${isActive
                                    ? "bg-blue-900/30 text-blue-300 font-medium"
                                    : adminOnly
                                        ? "text-gray-600 hover:text-gray-400"
                                        : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                                }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </div>

            {/* 모바일 — 하단 바 */}
            <div className="fixed bottom-0 left-0 right-0 md:hidden bg-gray-900/95 backdrop-blur-sm border-t border-gray-800 z-50">
                <div className="flex items-center justify-around py-2">
                    {NAV_ITEMS.filter((i) => !i.adminOnly).map(({ href, label }) => {
                        const isActive = pathname === href || pathname.startsWith(href + "/");
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-xs transition-colors ${isActive ? "text-blue-400" : "text-gray-500"
                                    }`}
                            >
                                <span>{label}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

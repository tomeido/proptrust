/**
 * PropTrust API 클라이언트
 * 백엔드 FastAPI 서버와 통신하는 유틸리티 함수 모음
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || "API Error");
    }
    return res.json();
}

// ─── Auctions ───────────────────────────────────────────────────────────────
export const getAuctions = (params?: { channel?: string; status?: string; skip?: number; limit?: number }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return apiFetch<{ total: number; items: Auction[] }>(`/api/auctions${qs ? `?${qs}` : ""}`);
};

export const getAuction = (id: string) => apiFetch<Auction>(`/api/auctions/${id}`);

// ─── Bids ────────────────────────────────────────────────────────────────────
export const commitBid = (payload: {
    auction_id: string;
    user_id: string;
    commit_hash: string;
    tx_hash?: string;
    deposit: string;
}) => apiFetch("/api/bids/commit", { method: "POST", body: JSON.stringify(payload) });

export const revealBid = (payload: {
    auction_id: string;
    user_id: string;
    amount: string;
    salt: string;
}) => apiFetch("/api/bids/reveal", { method: "POST", body: JSON.stringify(payload) });

// ─── Agents ──────────────────────────────────────────────────────────────────
export const getAgents = (region?: string) =>
    apiFetch<Agent[]>(`/api/agents${region ? `?region=${region}` : ""}`);

// ─── Timeline ────────────────────────────────────────────────────────────────
export const getTimeline = (auctionId: string) =>
    apiFetch<Timeline>(`/api/timeline/${auctionId}`);

// ─── Users ───────────────────────────────────────────────────────────────────
export const getOrCreateUser = (walletAddress: string) =>
    apiFetch<User>("/api/users", {
        method: "POST",
        body: JSON.stringify({ wallet_address: walletAddress }),
    });

// ─── Types ───────────────────────────────────────────────────────────────────
export interface Auction {
    id: string;
    channel: string;
    case_number: string;
    court_name?: string;
    status: string;
    commit_deadline?: string;
    reveal_deadline?: string;
    auction_date?: string;
    min_bid_amount?: string;
    description?: string;
    created_at: string;
}

export interface Agent {
    id: string;
    name: string;
    region: string;
    rating: number;
    review_count: number;
    fee_rate?: number;
    is_active: boolean;
}

export interface User {
    id: string;
    wallet_address: string;
    type: string;
    name?: string;
    kyc_status: string;
}

export interface Timeline {
    auction_id: string;
    status: string;
    timeline: Array<{
        step: string;
        deadline?: string;
        count?: number;
        done: boolean;
        outcome?: string;
    }>;
}

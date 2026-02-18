"use client";

import { useAccount } from "wagmi";
import EscrowDashboard from "@/components/EscrowDashboard";
import { WalletConnect } from "@/components/WalletConnect";

export default function MyBidsPage() {
    const { isConnected } = useAccount();

    return (
        <div>
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">내 입찰 현황</h1>
                    <p className="text-gray-400 mt-2">진행 중인 입찰과 보증금 에스크로를 관리합니다.</p>
                </div>
                {!isConnected && <WalletConnect />}
            </div>

            <EscrowDashboard />
        </div>
    );
}

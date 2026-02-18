"use client";

import AdminPanel from "@/components/AdminPanel";

export default function AdminPage() {
    return (
        <div>
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <span className="px-2 py-0.5 text-xs bg-red-900/30 text-red-400 border border-red-700/30 rounded-full">
                        운영자 전용
                    </span>
                </div>
                <h1 className="text-3xl font-bold">관리자 패널</h1>
                <p className="text-gray-400 mt-2">증빙 검토, 결과 확정, 데이터 수집을 관리합니다.</p>
            </div>
            <AdminPanel />
        </div>
    );
}

"use client";

import { useState } from "react";
import { useAccount } from "wagmi";

interface Document {
    id: string;
    doc_type: string;
    status: string;
    uploaded_at: string;
    file_ref?: string;
}

const REQUIRED_DOCS = [
    { type: "위임장", desc: "인감도장 날인 필수", required: true },
    { type: "인감증명서", desc: "3개월 이내 발급", required: true },
    { type: "신분증 사본", desc: "위임인 신분증", required: true },
    { type: "대리인 신분증", desc: "대리인 신분증 원본", required: true },
    { type: "입찰보증금 영수증", desc: "최저매각가격의 10%", required: true },
];

const STATUS_STYLE: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-900/20 border-yellow-700/30",
    approved: "text-green-400 bg-green-900/20 border-green-700/30",
    rejected: "text-red-400 bg-red-900/20 border-red-700/30",
};

const STATUS_LABEL: Record<string, string> = {
    pending: "검토 중",
    approved: "승인",
    rejected: "반려",
};

interface DocumentChecklistProps {
    auctionId: string;
}

export function DocumentChecklist({ auctionId }: DocumentChecklistProps) {
    const { address } = useAccount();
    const [docs, setDocs] = useState<Document[]>([]);
    const [uploading, setUploading] = useState<string | null>(null);

    const handleUpload = async (docType: string, file: File) => {
        if (!address) return;
        setUploading(docType);
        try {
            // TODO: 실제 파일 업로드 (IPFS 연동 — Sprint 7-8)
            // 현재는 메타데이터만 백엔드에 저장
            const res = await fetch("/api/documents/upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    auction_id: auctionId,
                    user_id: address,
                    doc_type: docType,
                    file_ref: `pending:${file.name}`,
                }),
            });
            if (res.ok) {
                const doc = await res.json();
                setDocs((prev) => [...prev.filter((d) => d.doc_type !== docType), doc]);
            }
        } finally {
            setUploading(null);
        }
    };

    const getDocStatus = (docType: string) =>
        docs.find((d) => d.doc_type === docType);

    const completedCount = REQUIRED_DOCS.filter((d) => {
        const doc = getDocStatus(d.type);
        return doc && doc.status === "approved";
    }).length;

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">📄 서류 체크리스트</h2>
                <span className="text-sm text-gray-400">
                    {completedCount}/{REQUIRED_DOCS.length} 완료
                </span>
            </div>

            {/* 진행률 바 */}
            <div className="h-1.5 bg-gray-800 rounded-full mb-5 overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
                    style={{ width: `${(completedCount / REQUIRED_DOCS.length) * 100}%` }}
                />
            </div>

            <div className="space-y-3">
                {REQUIRED_DOCS.map((doc) => {
                    const uploaded = getDocStatus(doc.type);
                    const isUploading = uploading === doc.type;

                    return (
                        <div
                            key={doc.type}
                            className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50"
                        >
                            {/* 상태 아이콘 */}
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${uploaded?.status === "approved" ? "bg-green-600 text-white" : uploaded ? "bg-yellow-600 text-white" : "bg-gray-700 text-gray-400"}`}>
                                {uploaded?.status === "approved" ? "✓" : uploaded ? "⏳" : "○"}
                            </div>

                            {/* 서류 정보 */}
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium">{doc.type}</p>
                                <p className="text-xs text-gray-500">{doc.desc}</p>
                            </div>

                            {/* 상태 배지 or 업로드 버튼 */}
                            {uploaded ? (
                                <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_STYLE[uploaded.status] || STATUS_STYLE.pending}`}>
                                    {STATUS_LABEL[uploaded.status] || "검토 중"}
                                </span>
                            ) : (
                                <label className={`cursor-pointer px-3 py-1.5 text-xs rounded-lg border transition-colors ${isUploading ? "opacity-50 cursor-not-allowed border-gray-600 text-gray-500" : "border-blue-600/50 text-blue-400 hover:bg-blue-900/20"}`}>
                                    {isUploading ? "업로드 중..." : "업로드"}
                                    <input
                                        type="file"
                                        className="hidden"
                                        disabled={isUploading || !address}
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleUpload(doc.type, file);
                                        }}
                                    />
                                </label>
                            )}
                        </div>
                    );
                })}
            </div>

            {!address && (
                <p className="text-xs text-gray-500 text-center mt-4">
                    서류를 업로드하려면 지갑을 연결하세요.
                </p>
            )}
        </div>
    );
}

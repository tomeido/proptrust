import { getAgents } from "@/lib/api";

export default async function AgentsPage() {
    let agents: Awaited<ReturnType<typeof getAgents>> = [];
    try {
        agents = await getAgents();
    } catch {
        // 백엔드 미연결 시 빈 목록
    }

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold">대리인 목록</h1>
                <p className="text-gray-400 mt-2">
                    검증된 현지 대리인이 법원 경매를 대신 진행합니다.
                </p>
            </div>

            {agents.length === 0 ? (
                <div className="text-center py-20 text-gray-500">
                    <div className="text-5xl mb-4">🤝</div>
                    <p>등록된 대리인이 없습니다.</p>
                    <p className="text-sm mt-2">백엔드 서버가 실행 중인지 확인하세요.</p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {agents.map((agent) => (
                        <div
                            key={agent.id}
                            className="p-5 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-all"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center text-lg font-bold">
                                    {agent.name[0]}
                                </div>
                                <div className="flex items-center gap-1 text-sm">
                                    <span className="text-yellow-400">★</span>
                                    <span className="font-medium">{agent.rating.toFixed(1)}</span>
                                    <span className="text-gray-500">({agent.review_count})</span>
                                </div>
                            </div>
                            <h3 className="font-semibold mb-1">{agent.name}</h3>
                            <p className="text-sm text-gray-400 mb-3">📍 {agent.region}</p>
                            {agent.fee_rate && (
                                <p className="text-xs text-gray-500">
                                    수수료: <span className="text-blue-400">{agent.fee_rate}%</span>
                                </p>
                            )}
                            <button className="mt-3 w-full py-2 text-sm border border-blue-600/50 text-blue-400 rounded-lg hover:bg-blue-900/20 transition-colors">
                                배정 요청
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

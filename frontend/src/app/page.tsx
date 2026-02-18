import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      {/* 히어로 섹션 */}
      <div className="text-center py-20">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900/30 border border-blue-700/50 rounded-full text-sm text-blue-400 mb-6">
          <span>🔒</span> 봉인입찰 + 스마트컨트랙트 에스크로
        </div>
        <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-white via-blue-200 to-cyan-400 bg-clip-text text-transparent">
          투명한 부동산 경매,<br />PropTrust
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
          블록체인 기술로 입찰 금액을 완전히 비공개로 보호하고,
          스마트컨트랙트로 보증금을 자동 관리합니다.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/auctions"
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            경매 목록 보기
          </Link>
          <Link
            href="/agents"
            className="px-8 py-3 border border-gray-600 text-gray-300 rounded-xl font-semibold hover:bg-gray-800 transition-colors"
          >
            대리인 찾기
          </Link>
        </div>
      </div>

      {/* 핵심 기능 카드 */}
      <div className="grid md:grid-cols-3 gap-6 mt-8">
        {[
          {
            icon: "🔒",
            title: "봉인입찰",
            desc: "Commit-Reveal 방식으로 마감 전까지 입찰가를 완전히 비공개로 보호합니다.",
          },
          {
            icon: "⛓️",
            title: "스마트 에스크로",
            desc: "보증금을 스마트컨트랙트에 자동 예치하고, 결과에 따라 즉시 환불 또는 정산합니다.",
          },
          {
            icon: "🤝",
            title: "대리인 매칭",
            desc: "검증된 현지 대리인이 법원 경매를 대신 진행하고, 증빙을 블록체인에 기록합니다.",
          },
        ].map((feature) => (
          <div
            key={feature.title}
            className="p-6 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors"
          >
            <div className="text-3xl mb-4">{feature.icon}</div>
            <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
            <p className="text-sm text-gray-400">{feature.desc}</p>
          </div>
        ))}
      </div>

      {/* 워크플로우 */}
      <div className="mt-16">
        <h2 className="text-2xl font-bold text-center mb-8">경매 진행 흐름</h2>
        <div className="flex flex-col md:flex-row items-center gap-4">
          {[
            { step: "1", label: "매물 탐색", icon: "🔍" },
            { step: "2", label: "봉인입찰", icon: "🔒" },
            { step: "3", label: "대리인 제출", icon: "📋" },
            { step: "4", label: "결과 공개", icon: "📣" },
            { step: "5", label: "자동 정산", icon: "💰" },
          ].map((item, i, arr) => (
            <div key={item.step} className="flex items-center gap-4">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-blue-900/50 border border-blue-700/50 flex items-center justify-center text-xl">
                  {item.icon}
                </div>
                <p className="text-xs text-gray-400 mt-2 text-center">{item.label}</p>
              </div>
              {i < arr.length - 1 && (
                <div className="hidden md:block text-gray-600 text-2xl">→</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

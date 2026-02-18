import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/lib/web3Provider";
import { WalletConnect } from "@/components/WalletConnect";
import { NavLinks } from "@/components/NavLinks";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PropTrust — Web3 부동산 대리 경매",
  description: "봉인입찰 + 스마트컨트랙트 에스크로 기반 투명한 부동산 경매 플랫폼",
  keywords: ["부동산", "경매", "Web3", "블록체인", "봉인입찰", "에스크로"],
  openGraph: {
    title: "PropTrust",
    description: "봉인입찰 + 스마트컨트랙트 에스크로 기반 투명한 부동산 경매",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-gray-950 text-gray-100 min-h-screen`}>
        <Web3Provider>
          {/* 네비게이션 바 */}
          <nav className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-8">
                  <a href="/" className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-2xl">🏗️</span>
                    <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                      PropTrust
                    </span>
                  </a>
                  <NavLinks />
                </div>
                <WalletConnect />
              </div>
            </div>
          </nav>

          {/* 메인 콘텐츠 */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>

          {/* 푸터 */}
          <footer className="border-t border-gray-800 mt-16 py-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏗️</span>
                  <span className="font-bold text-gray-300">PropTrust</span>
                  <span className="text-gray-600 text-sm">MVP v0.1</span>
                </div>
                <div className="flex gap-6 text-sm text-gray-500">
                  <a href="/auctions" className="hover:text-gray-300 transition-colors">경매 목록</a>
                  <a href="/agents" className="hover:text-gray-300 transition-colors">대리인</a>
                  <a href="https://sepolia.basescan.org" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors">BaseScan ↗</a>
                </div>
                <p className="text-xs text-gray-600">
                  Built on Base Sepolia · Powered by Wagmi + FastAPI
                </p>
              </div>
            </div>
          </footer>
        </Web3Provider>
      </body>
    </html>
  );
}

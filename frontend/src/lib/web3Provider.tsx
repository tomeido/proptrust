"use client";

import { WagmiProvider, createConfig, http } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { injected, metaMask, coinbaseWallet } from "wagmi/connectors";

const config = createConfig({
    chains: [baseSepolia],
    connectors: [
        injected(),
        metaMask(),
        coinbaseWallet({ appName: "PropTrust" }),
    ],
    transports: {
        [baseSepolia.id]: http("https://sepolia.base.org"),
    },
});

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: React.ReactNode }) {
    return (
        <WagmiProvider config={config}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </WagmiProvider>
    );
}

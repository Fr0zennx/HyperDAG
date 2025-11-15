import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

// Define localhost chain
const localhost = {
  id: 1337,
  name: 'Localhost',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: { http: ['http://127.0.0.1:8545'] },
    public: { http: ['http://127.0.0.1:8545'] },
  },
  testnet: true,
};

// Define BlockDAG chain (update with actual values)
const blockdag = {
  id: 0, // Update with actual chainId
  name: 'BlockDAG Awakening',
  nativeCurrency: {
    decimals: 18,
    name: 'BDAG',
    symbol: 'BDAG',
  },
  rpcUrls: {
    default: { http: ['https://rpc.awakening.bdagscan.com'] },
    public: { http: ['https://rpc.awakening.bdagscan.com'] },
  },
  blockExplorers: {
    default: { name: 'BDAGScan', url: 'https://awakening.bdagscan.com' },
  },
  testnet: true,
};

export const config = getDefaultConfig({
  appName: 'DeFi Lending Protocol',
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID',
  chains: [localhost, sepolia, blockdag],
  ssr: false,
});

export { localhost, blockdag, sepolia };









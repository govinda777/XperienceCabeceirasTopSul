import { createThirdwebClient, defineChain } from 'thirdweb';
import { inAppWallet } from 'thirdweb/wallets';

const clientId =
  process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || '00000000000000000000000000000000';

const customRpcUrl = process.env.NEXT_PUBLIC_RPC_URL;

/**
 * Cliente único do Thirdweb SDK v5 utilizado para autenticação por e-mail / social.
 */
export const thirdwebClient = createThirdwebClient({
  clientId,
});

/**
 * Chain opcional com endpoint RPC dedicado (ex: QuickNode) conforme ADR-0002.
 */
export const thirdwebChain = customRpcUrl
  ? defineChain({
      id: Number(process.env.NEXT_PUBLIC_CHAIN_ID || 8453),
      rpc: customRpcUrl,
    })
  : undefined;

export const thirdwebWallets = [
  inAppWallet({
    auth: {
      options: ['email', 'google', 'passkey'],
    },
  }),
];

export const isThirdwebConfigured = Boolean(process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID);

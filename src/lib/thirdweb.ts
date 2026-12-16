import { createThirdwebClient } from 'thirdweb';
import { inAppWallet } from 'thirdweb/wallets';

const clientId =
  process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || '00000000000000000000000000000000';

/**
 * Cliente único do Thirdweb SDK v5 utilizado para autenticação por e-mail / social.
 */
export const thirdwebClient = createThirdwebClient({
  clientId,
});

export const thirdwebWallets = [
  inAppWallet({
    auth: {
      options: ['email', 'google', 'passkey'],
    },
  }),
];

export const isThirdwebConfigured = Boolean(process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID);

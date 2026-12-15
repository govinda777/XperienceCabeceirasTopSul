import { createThirdwebClient } from 'thirdweb';

const clientId =
  process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || '00000000000000000000000000000000';

/**
 * Cliente único do Thirdweb SDK v5 utilizado para autenticação na área interna.
 */
export const thirdwebClient = createThirdwebClient({
  clientId,
});

export const isThirdwebConfigured = Boolean(process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID);

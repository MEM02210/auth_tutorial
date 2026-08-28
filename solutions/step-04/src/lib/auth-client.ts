import { createAuthClient } from 'better-auth/client';
import { passkeyClient } from '@better-auth/passkey/client';

/**
 * ブラウザ側から /api/auth/* を叩くためのクライアント。
 * baseURL を省略すると現在のオリジンが使われる。
 */
export const authClient = createAuthClient({
  plugins: [passkeyClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

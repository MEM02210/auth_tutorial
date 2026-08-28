import { createAuthClient } from 'better-auth/client';
// TODO(04-3): パスキー用のクライアントプラグインを import する
//   import { passkeyClient } from '@better-auth/passkey/client';

/**
 * ブラウザ側から /api/auth/* を叩くためのクライアント。
 * baseURL を省略すると現在のオリジンが使われる。
 */
export const authClient = createAuthClient({
  // TODO(04-4): plugins: [passkeyClient()] を追加する
});

export const { signIn, signUp, signOut, useSession } = authClient;

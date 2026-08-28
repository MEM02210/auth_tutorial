import { betterAuth } from 'better-auth';
import { env } from './env';
// TODO(02-1): drizzleAdapter と自前 DB スキーマを import する
//   import { drizzleAdapter } from '@better-auth/drizzle-adapter';
//   import { db } from '../db';
//   import * as schema from '../db/schema';
//
// TODO(04-1): パスキープラグインを import する
//   import { passkey } from '@better-auth/passkey';

const baseURL = env('BETTER_AUTH_URL') ?? 'http://localhost:4321';

/**
 * 【演習 Step 02 / 04 / 05】Better Auth のサーバー設定
 *
 * この状態では database も emailAndPassword も未設定なので、
 * サインアップすると "Email and password sign up is not enabled" が返ります。
 * （database 未指定のとき Better Auth はインメモリのアダプタで動きます）
 *
 * 解説: docs/02-better-auth-setup.md
 * 解答: npm run solve 02
 */
export const auth = betterAuth({
  baseURL,
  secret: env('BETTER_AUTH_SECRET'),

  // TODO(02-2): drizzleAdapter(db, { provider: 'sqlite', schema }) を database に渡す

  // TODO(02-3): emailAndPassword を有効化する（minPasswordLength: 8 も付けてみよう）

  // TODO(03-1): session の expiresIn / updateAge を設定する

  // TODO(05-1): socialProviders に github を追加する（docs/05-oauth-github.md）

  // TODO(04-2): plugins に passkey({ rpID, rpName, origin }) を追加する
});

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { passkey } from '@better-auth/passkey';
import { db } from '../db';
import * as schema from '../db/schema';
import { env } from './env';

const baseURL = env('BETTER_AUTH_URL') ?? 'http://localhost:4321';
const githubClientId = env('GITHUB_CLIENT_ID');
const githubClientSecret = env('GITHUB_CLIENT_SECRET');

export const auth = betterAuth({
  baseURL,
  secret: env('BETTER_AUTH_SECRET'),

  // 自前 DB。Drizzle のスキーマをそのまま渡すだけでテーブルが紐づく
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),

  // メール + パスワード認証を有効化
  emailAndPassword: {
    enabled: true,
    // 学習用にメール検証はオフ。本番では true + sendVerificationEmail を実装する
    requireEmailVerification: false,
    minPasswordLength: 8,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7日
    updateAge: 60 * 60 * 24, // 1日ごとに有効期限を延長
  },

  // GitHub の認証情報が .env にある時だけソーシャルログインを有効化する。
  // 未設定でもアプリが起動するようにしておくと、演習で詰まる人が出ない。
  socialProviders:
    githubClientId && githubClientSecret
      ? { github: { clientId: githubClientId, clientSecret: githubClientSecret } }
      : {},

  plugins: [
    passkey({
      // rpID は「パスキーが紐づくドメイン」。localhost は Secure Context 扱いなので
      // https 証明書なしで WebAuthn を試せる
      rpID: new URL(baseURL).hostname,
      rpName: 'Astro Better Auth Lab',
      origin: baseURL,
    }),
  ],
});

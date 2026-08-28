import { betterAuth } from 'better-auth';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { db } from '../db';
import * as schema from '../db/schema';
import { env } from './env';

const baseURL = env('BETTER_AUTH_URL') ?? 'http://localhost:4321';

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
});

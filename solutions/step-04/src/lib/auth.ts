import { betterAuth } from 'better-auth';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { passkey } from '@better-auth/passkey';
import { db } from '../db';
import * as schema from '../db/schema';
import { env } from './env';

const baseURL = env('BETTER_AUTH_URL') ?? 'http://localhost:4321';

export const auth = betterAuth({
  baseURL,
  secret: env('BETTER_AUTH_SECRET'),

  database: drizzleAdapter(db, { provider: 'sqlite', schema }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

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

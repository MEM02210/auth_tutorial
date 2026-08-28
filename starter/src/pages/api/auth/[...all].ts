import type { APIRoute } from 'astro';
// TODO(02-4): サーバー設定を import する
//   import { auth } from '../../../lib/auth';

/**
 * 【演習 Step 02】Better Auth のエンドポイントを Astro のルートに繋ぐ
 *
 * /api/auth/sign-up/email や /api/auth/get-session など、
 * Better Auth が持つすべてのエンドポイントがこの1ファイルに集約されます。
 * GET も POST も来るので `ALL` を使います。
 */
export const ALL: APIRoute = () => {
  // TODO(02-5): auth.handler(ctx.request) を返す
  return new Response('TODO: Better Auth のハンドラを繋いでください', { status: 501 });
};

// 認証は必ずリクエスト時に評価する必要があるので、事前レンダリングを無効化
export const prerender = false;

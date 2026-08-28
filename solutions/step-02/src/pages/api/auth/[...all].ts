import type { APIRoute } from 'astro';
import { auth } from '../../../lib/auth';

// Better Auth のエンドポイント（/api/auth/sign-in/email など）をまとめて受ける。
// ALL を使うのは GET / POST の両方が来るため。
export const ALL: APIRoute = (ctx) => auth.handler(ctx.request);

// 認証は必ずリクエスト時に評価する必要があるので、事前レンダリングを無効化
export const prerender = false;

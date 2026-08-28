// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build/config
//
// 認証は「リクエストごとに Cookie を読む」処理なので、静的生成では成立しません。
// output: 'server' で全ページをオンデマンドレンダリングにし、
// Node アダプタ（standalone）でローカル実行できるようにしています。
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { port: 4321 },
});

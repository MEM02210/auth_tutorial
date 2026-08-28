/**
 * 環境変数の読み取りヘルパー。
 *
 * Astro(Vite) は .env を `import.meta.env` に載せるが、
 * Better Auth CLI（`npx auth generate`）は素の Node でこの設定ファイルを読み込むため
 * `process.env` しか参照できない。両方から拾えるようにしている。
 */
export function env(key: string): string | undefined {
  const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string> }).env;
  return viteEnv?.[key] ?? process.env[key];
}

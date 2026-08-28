import { defineConfig } from 'drizzle-kit';

// drizzle-kit は「スキーマ(TS) と SQLite ファイルの差分」を見て DDL を流します。
// 学習用途では migration ファイルを作らず push（差分を即適用）で十分です。
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: 'file:./local.db' },
});

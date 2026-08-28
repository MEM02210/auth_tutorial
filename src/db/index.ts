import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

// SQLite ファイルは各自のリポジトリ直下に作られます（local.db / .gitignore 済み）。
// WAL にしておくと dev サーバーと drizzle-kit studio の同時アクセスで詰まりにくくなります。
const sqlite = new Database('local.db');
sqlite.pragma('journal_mode = WAL');

export const db = drizzle(sqlite, { schema });

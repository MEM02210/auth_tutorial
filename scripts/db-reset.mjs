#!/usr/bin/env node
/**
 * 登録済みのユーザー・セッション・パスキーを全部消して、まっさらな状態に戻す。
 * 演習中に「登録し直したい」時に使う。
 *
 * ファイルごと削除しないのは、dev サーバーが開いたままの SQLite ファイルを unlink すると
 * サーバー側が削除済みの古いファイルを掴み続けてしまうため（=消したのに消えない、が起きる）。
 * スキーマそのものを作り直したい時は `npm run db:push` を使うこと。
 */
import Database from 'better-sqlite3';

const db = new Database('local.db');

// 外部キーの依存順に消す
const tables = ['passkey', 'session', 'account', 'verification', 'user'];
const existing = new Set(
  db.prepare("select name from sqlite_master where type='table'").all().map((r) => r.name),
);

const deleted = db.transaction(() => {
  const counts = {};
  for (const table of tables) {
    if (!existing.has(table)) continue;
    counts[table] = db.prepare(`delete from ${table}`).run().changes;
  }
  return counts;
})();

console.table(deleted);
console.log('DB を初期状態に戻しました。ブラウザ側の Cookie も消すとより確実です。');

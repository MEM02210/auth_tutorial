#!/usr/bin/env node
/**
 * 演習の「模範解答の流し込み」と「スターター状態への巻き戻し」を行うスクリプト。
 *
 *   npm run solve 03      … Step 02〜03 の解答を src/ に適用（累積）
 *   npm run solve all     … 全ステップの解答を適用（完成状態）
 *   npm run reset         … src/ をスターター状態に戻す
 *
 * solutions/step-NN/ は「そのステップ完了時点のファイル全文」を持っています。
 * 途中から参加した人・詰まった人が追いつけるように、指定ステップまでを順に上書きします。
 */
import { cp, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const solutionsDir = path.join(root, 'solutions');
const starterDir = path.join(root, 'starter');

const STEP_TITLES = {
  '02': 'Better Auth の初期セットアップ（DB接続 / メール+パスワード）',
  '03': 'セッション管理と保護ルート',
  '04': 'パスキー（WebAuthn）の登録と認証',
  '05': 'GitHub OAuth ログイン',
};

async function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir)) {
    const full = path.join(dir, entry);
    if ((await stat(full)).isDirectory()) out.push(...(await listFiles(full, base)));
    else out.push(path.relative(base, full));
  }
  return out;
}

async function apply(fromDir, label) {
  // 各ステップの説明用 README などを誤ってリポジトリ直下へコピーしないよう、
  // src/ 配下のファイルだけを対象にする
  const files = (await listFiles(fromDir)).filter(
    (rel) => rel === 'src' || rel.startsWith(`src${path.sep}`),
  );
  for (const rel of files) {
    await cp(path.join(fromDir, rel), path.join(root, rel), { force: true });
    console.log(`  ✓ ${rel}`);
  }
  console.log(`${label}: ${files.length} ファイルを適用しました\n`);
}

function usage() {
  console.log('使い方:');
  console.log('  npm run solve <step>   例) npm run solve 03');
  console.log('  npm run solve all      すべてのステップを適用（完成状態）');
  console.log('  npm run reset          スターター状態に戻す\n');
  console.log('ステップ一覧:');
  for (const [id, title] of Object.entries(STEP_TITLES)) console.log(`  ${id}  ${title}`);
}

const arg = process.argv[2]?.replace(/^--/, '');

if (!arg) {
  usage();
  process.exit(0);
}

if (arg === 'reset') {
  console.log('スターター状態に戻します（演習前の src/ に置き換え）\n');
  await apply(starterDir, 'reset');
  console.log('DB も初期化するなら: npm run db:reset');
  process.exit(0);
}

const steps = Object.keys(STEP_TITLES).sort();
const target = arg === 'all' ? steps.at(-1) : arg.padStart(2, '0');

if (!steps.includes(target)) {
  console.error(`未知のステップです: ${arg}\n`);
  usage();
  process.exit(1);
}

// 指定ステップまでを順に適用（累積）
for (const step of steps.filter((s) => s <= target)) {
  const dir = path.join(solutionsDir, `step-${step}`);
  if (!existsSync(dir)) continue;
  console.log(`--- Step ${step}: ${STEP_TITLES[step]} ---`);
  await apply(dir, `Step ${step}`);
}

console.log('適用が終わりました。dev サーバーが動いていればそのまま反映されます。');

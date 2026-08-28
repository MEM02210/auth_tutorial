# 🔐 Astro Better Auth Lab

**Astro + Better Auth（自前DB型）** をチームで手を動かして学ぶための学習用プロジェクトです。
セッション管理・パスキー（WebAuthn）・OAuth を、SQLite + Drizzle ORM の最小構成で動かします。

- **題材アプリ**: 新規登録 / ログイン / 保護ページ / パスキー管理 だけを持つ小さなアプリ
- **学習形式**: `src/` の `TODO` を埋める「演習」＋ いつでも流し込める「模範解答」の2点セット
- 公式ドキュメント（[Better Auth](https://www.better-auth.com/docs) / [Astro](https://docs.astro.build/)）に準拠

---

## 🎯 この教材で学べること

| Step | テーマ | 主な演習ファイル | 解説 |
|------|--------|----------------|------|
| — | DB / ORM の選定判断 | （読み物） | [`docs/01`](./docs/01-db-orm-choices.md) |
| **02** | Better Auth の初期セットアップ | `src/lib/auth.ts` / `src/pages/api/auth/[...all].ts` | [`docs/02`](./docs/02-better-auth-setup.md) |
| **03** | セッション管理と保護ルート | `src/middleware.ts` / `src/pages/dashboard.astro` | [`docs/03`](./docs/03-session.md) |
| **04** | パスキー（WebAuthn） | `src/pages/account.astro` / `src/pages/login.astro` | [`docs/04`](./docs/04-passkey.md) |
| **05** | GitHub OAuth（発展） | `src/lib/auth.ts` / `src/pages/login.astro` | [`docs/05`](./docs/05-oauth-github.md) |
| — | SaaS 型認証との比較 | （読み物） | [`docs/06`](./docs/06-saas-comparison.md) |

> **この教材の軸**は「認証を**自分の DB の中**で動かすと何が見えるか」です。
> ログインするたびに `session` テーブルに行が増え、パスキーを登録すると `passkey` テーブルに
> **公開鍵だけ**が入る — それを Drizzle Studio で毎回目視で確認しながら進めます。

---

## 🚀 セットアップ

```bash
# 1. 依存をインストール
npm install

# 2. 環境変数を用意（BETTER_AUTH_SECRET を生成して貼る）
cp .env.example .env
openssl rand -base64 32

# 3. SQLite にテーブルを作る
npm run db:push

# 4. 起動（http://localhost:4321）
npm run dev
```

詳しい手順・トラブルシュートは [`docs/00-setup.md`](./docs/00-setup.md) を参照。

> **Node.js 24 系**が前提です（`.nvmrc` / `.node-version` あり）。
> パスキー演習には Touch ID などの生体認証があると快適ですが、
> **無くても Chrome DevTools の仮想認証器で代替できます**（[`docs/04`](./docs/04-passkey.md#端末に生体認証がない場合)）。

---

## 📜 npm scripts

| コマンド | 説明 |
|----------|------|
| `npm run dev` | 開発サーバー（http://localhost:4321） |
| `npm run build` | 本番ビルド |
| `npm run check` | `astro check` で型チェック |
| `npm run db:push` | `src/db/schema.ts` を SQLite に反映 |
| `npm run db:studio` | Drizzle Studio でテーブルの中身を見る |
| `npm run db:reset` | 登録済みユーザー・セッション・パスキーを全削除 |
| `npm run auth:generate` | Better Auth CLI で DB スキーマを再生成 |
| `npm run solve <step>` | **模範解答を流し込む**（累積。`npm run solve 04` は 02〜04） |
| `npm run reset` | `src/` を演習前のスターター状態に戻す |

---

## 🗂️ ディレクトリ構成

```
astro-better-auth-lab/
├── src/
│   ├── lib/
│   │   ├── auth.ts            # ★Step 02/04/05: Better Auth のサーバー設定
│   │   ├── auth-client.ts     # ★Step 04: ブラウザ用クライアント
│   │   └── env.ts             # 環境変数の読み取りヘルパー
│   ├── db/
│   │   ├── index.ts           # better-sqlite3 + Drizzle の接続
│   │   └── schema.ts          # `npx auth generate` が生成した5テーブル
│   ├── middleware.ts          # ★Step 03: 全リクエストでセッションを解決
│   ├── env.d.ts               # App.Locals の型（user / session）
│   ├── layouts/BaseLayout.astro
│   └── pages/
│       ├── index.astro
│       ├── signup.astro       # ★Step 02
│       ├── login.astro        # ★Step 02/04/05
│       ├── dashboard.astro    # ★Step 03: 保護ページ
│       ├── account.astro      # ★Step 04: パスキー管理
│       └── api/auth/[...all].ts  # ★Step 02: Better Auth のルート
│
├── starter/                   # スターター状態のスナップショット（npm run reset の元）
├── solutions/                 # ステップごとの模範解答
│   ├── step-02/ … step-05/
├── scripts/
│   ├── solve.mjs              # 解答の流し込み / リセット
│   └── db-reset.mjs           # DB の中身を空に
├── docs/                      # 📖 学習ガイド（下記）
├── drizzle.config.ts
└── astro.config.ts            # output: 'server' + @astrojs/node
```

---

## 📖 学習ガイド（docs/）

順番に読み進める構成です。

1. [`00-setup.md`](./docs/00-setup.md) — 環境構築・前提・トラブルシュート
2. [`01-db-orm-choices.md`](./docs/01-db-orm-choices.md) — なぜ SQLite + Drizzle なのか / Better Auth が作る5テーブル
3. [`02-better-auth-setup.md`](./docs/02-better-auth-setup.md) — 初期セットアップ（登録とログイン）
4. [`03-session.md`](./docs/03-session.md) — セッション管理と保護ルート
5. [`04-passkey.md`](./docs/04-passkey.md) — パスキー（WebAuthn）の登録と認証
6. [`05-oauth-github.md`](./docs/05-oauth-github.md) — GitHub OAuth（発展 / 持ち帰り）
7. [`06-saas-comparison.md`](./docs/06-saas-comparison.md) — Clerk / Auth0 / Supabase Auth との比較
8. [`99-cheatsheet.md`](./docs/99-cheatsheet.md) — 早見表（API / エンドポイント / SQL）

---

## 👥 学習会の進め方（90分）

| 時間 | 内容 |
|------|------|
| 0–10分 | セットアップ確認（`npm install` → `db:push` → `npm run dev` → スターター状態を眺める） |
| 10–15分 | [`docs/01`](./docs/01-db-orm-choices.md) を読む（DB/ORM 選定と5テーブルの役割） |
| 15–35分 | **Step 02**: Better Auth を組み込む → 登録とログインを通す |
| 35–55分 | **Step 03**: middleware でセッションを解決 → 保護ページを作る → Cookie と DB を目視確認 |
| 55–80分 | **Step 04**: パスキーの登録と、パスワードなしログイン |
| 80–90分 | 振り返り（DB に何が残ったか） + [`docs/06`](./docs/06-saas-comparison.md) の比較表を眺める |

**Step 05（GitHub OAuth）と `docs/06` の実践は持ち帰り課題**です。
OAuth App の作成に各自5分ほどかかるため、90分の本編からは外しています。

### 遅れても大丈夫な仕組み

各ステップの区切りで、ファシリテーターが次を案内してください。

```bash
npm run solve 02   # Step 02 までの解答を流し込んで、全員を同じ状態に揃える
```

`solve` は**累積適用**なので、`npm run solve 04` を打てば Step 02〜04 が一度に揃います。
途中参加でも1コマンドで追いつけます。やり直したくなったら `npm run reset`。

### ファシリテーター向けの事前確認

当日までに、配布する環境で次が通ることを確認しておくと安全です。

```bash
npm install && npm run db:push && npm run check   # 0 errors（hint は出ます）
npm run solve all && npm run check                # 0 errors / 0 hints
npm run build                                      # Complete!
npm run reset                                      # 配布状態に戻す
```

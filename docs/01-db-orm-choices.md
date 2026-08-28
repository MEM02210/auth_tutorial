# 01. DB / ORM をどう選ぶか

> この章は読み物です（目安5分）。手は動かしません。

Better Auth は「自前 DB にユーザーとセッションを持つ」ライブラリです。
つまり **DB と ORM の選定が最初の設計判断**になります。

## 結論：この教材は SQLite + Drizzle ORM

| 観点 | 採用 | 理由 |
|------|------|------|
| DB | **SQLite**（`better-sqlite3`） | 起動するものがゼロ。`local.db` が1ファイルできるだけ |
| ORM | **Drizzle ORM** | スキーマがただの TypeScript。生成物や別プロセスが要らない |

本番でそのまま SQLite を使うかは別の判断ですが、**Better Auth 側のコードは DB を変えてもほぼ変わりません**。
`drizzleAdapter(db, { provider: 'sqlite' })` の `provider` を `'pg'` にして接続先を差し替えるだけです。

## SQLite か PostgreSQL か

| | SQLite | PostgreSQL |
|---|--------|-----------|
| セットアップ | ファイル1つ、ゼロ設定 | サーバー起動 or マネージドサービスが必要 |
| 同時書き込み | 1プロセスに実質シリアライズ（WAL でマシになる） | 本来の並行制御 |
| ホスティング | Fly.io / VPS のような**永続ディスクがある環境**が前提 | どこでも |
| サーバーレス | 相性が悪い（Turso / libSQL などで回避） | Neon / Supabase などが充実 |
| 向いている場面 | 学習、個人アプリ、単一インスタンス運用 | 複数インスタンス、本番運用一般 |

判断の軸はほぼ **「アプリを何プロセス動かすか」** です。
Vercel / Cloudflare のようにインスタンスが増減する環境なら PostgreSQL 系（または Turso）、
単一の VM やコンテナで動かすなら SQLite でも十分実用になります。

この教材で SQLite にしたのは、**参加者全員が同じ状態から30秒で始められる**からです。
Docker も接続文字列の共有も要りません。

## Drizzle か Prisma か

どちらも Better Auth の公式アダプタがあります（`@better-auth/drizzle-adapter` / `@better-auth/prisma-adapter`）。

| | Drizzle | Prisma |
|---|---------|--------|
| スキーマの書き方 | TypeScript のオブジェクト | 独自 DSL（`schema.prisma`） |
| 生成ステップ | 不要（型はスキーマから直接推論） | `prisma generate` が必要 |
| ランタイム | 薄い。SQL に近い | クエリエンジンを挟む（バージョンにより実装が変わる） |
| マイグレーション | `drizzle-kit generate` / `push` | `prisma migrate` |
| Astro との相性 | Vite でそのままバンドルできる | 生成物・ネイティブ依存の扱いに一手間 |
| 学習コスト | SQL を知っていれば早い | DSL とクライアント API を覚える |

**この教材が Drizzle を選ぶ理由**は3つです。

1. **Better Auth CLI の出力がそのまま読める**
   `npx auth generate` が吐くのは普通の TypeScript です。`user` / `session` / `account` /
   `verification` / `passkey` の5テーブルが**何をどう持っているか**を、生成物を読むだけで理解できます。
   Prisma の DSL だと「生成された型」を追う一手間が挟まります。
2. **中間生成物がない**
   90分の演習で `prisma generate` の待ちと「生成し忘れてエラー」を挟みたくありません。
3. **Astro（Vite）のバンドルで詰まらない**
   Prisma Client は生成物と実行環境の組み合わせで嵌まりどころがあります。

逆に **Prisma を選ぶべき場面**もあります。既にチームが Prisma に習熟している、
Prisma Studio や migrate のワークフローが定着している、複数言語から同じスキーマを参照している、など。
「Better Auth のために ORM を乗り換える」必要はありません。

## Better Auth が作るテーブル

`src/db/schema.ts` を開いてみてください。`npx auth generate` が生成したものです。

| テーブル | 役割 |
|---------|------|
| `user` | ユーザー本体（`email`、`name`、`emailVerified` など） |
| `session` | 発行中のセッション。`token`・`expiresAt`・`ipAddress`・`userAgent` |
| `account` | 認証手段ごとの行。パスワードも OAuth も**ここ**に入る |
| `verification` | メール検証やパスワードリセットの一時トークン |
| `passkey` | 公開鍵・`credentialID`・`counter`・`deviceType`（パスキープラグインが追加） |

設計上のポイントが2つあります。

- **`user` と認証手段が分かれている**
  「メールとパスワードで登録した人が、後から GitHub とパスキーを紐づける」が、
  `account` / `passkey` に行を足すだけで表現できます。1ユーザー = 複数の認証手段。
- **`session` が DB にある**
  JWT を配って終わりではなく、セッションの実体がサーバー側にあります。
  だから**即時失効**（行を消す）や「ログイン中の端末一覧」が素直に作れます。
  代わりに毎リクエストで DB を1回引きます（Better Auth には Cookie キャッシュのオプションもあります）。

> パスワードは `user` ではなく `account.password` に、
> `ソルト:ハッシュ` の形（既定は scrypt）で入ります。生パスワードはどこにも残りません。
> 実際に覗いてみると、こんな行になっています。
>
> ```
> issuer = local:credential / provider_id = credential
> password = f99cfef5ed312021c33b0a391922d825:800018fc739…
> ```

次へ: [`02-better-auth-setup.md`](./02-better-auth-setup.md)

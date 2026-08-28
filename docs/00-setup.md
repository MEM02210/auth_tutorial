# 00. セットアップと前提

## 前提知識

- TypeScript / npm の基本操作
- HTTP と Cookie の基礎（`Set-Cookie`、HttpOnly くらいのイメージがあれば十分）
- Astro・Better Auth・WebAuthn は未経験でもOK（必要な範囲は都度説明します）

## 必要なもの

| もの | バージョン | 備考 |
|------|-----------|------|
| Node.js | **24 LTS** | `.nvmrc` / `.node-version` に `24` を指定済み |
| ブラウザ | Chrome / Edge / Safari の最新版 | パスキー演習で WebAuthn を使う |
| 生体認証 or 画面ロック | Touch ID / Windows Hello / スマホ | パスキー登録に必要（後述の代替手段あり） |

> **パスキーが使えない端末の人へ**
> Touch ID などが無くても、Chrome DevTools の **WebAuthn** タブから
> 仮想認証器（Virtual Authenticator）を追加すれば演習を進められます。
> 手順は [`04-passkey.md`](./04-passkey.md#端末に生体認証がない場合) に書いてあります。

## インストール

```bash
nvm use          # Node を 24 系へ（任意だが推奨）
npm install      # 依存をインストール（better-sqlite3 のネイティブビルドを含む）
```

### 環境変数

`.env.example` をコピーして `.env` を作り、秘密鍵を生成して入れます。

```bash
cp .env.example .env
openssl rand -base64 32   # 出力を BETTER_AUTH_SECRET= の右辺に貼る
```

`BETTER_AUTH_SECRET` はセッショントークンの署名などに使われます。
未設定でも dev では動きますが警告が出るので、最初に入れておきましょう。

### データベースを作る

```bash
npm run db:push   # src/db/schema.ts の内容を local.db に反映
```

`local.db`（SQLite ファイル）がリポジトリ直下にできます。`.gitignore` 済みです。

### 起動

```bash
npm run dev       # http://localhost:4321
```

## 動作確認（この時点で期待される状態）

演習前の**スターター状態**なので、まだ認証は動きません。次のようになっていれば正常です。

| 操作 | 期待される結果 |
|------|--------------|
| トップページ | 表示される |
| `/signup` で登録 | `TODO(02-6): signUp.email を呼び出してください` と出る |
| `/dashboard` | 「セッションがありません」のカードが出る |
| `curl localhost:4321/api/auth/get-session` | `501` と TODO メッセージ |
| `npm run check` | `0 errors`（hint が数件出るのは想定内） |

## npm scripts

| コマンド | 説明 |
|----------|------|
| `npm run dev` | 開発サーバー（http://localhost:4321） |
| `npm run build` | 本番ビルド |
| `npm run check` | `astro check` で型チェック |
| `npm run db:push` | `src/db/schema.ts` を SQLite に反映 |
| `npm run db:studio` | Drizzle Studio でテーブルの中身をブラウザから覗く |
| `npm run db:reset` | `local.db` を消して作り直す（登録ユーザーを全消し） |
| `npm run auth:generate` | Better Auth CLI で `src/db/schema.ts` を再生成 |
| `npm run solve <step>` | 指定ステップまでの模範解答を `src/` に流し込む |
| `npm run reset` | `src/` をスターター状態に戻す |

## 演習の進め方

1. `src/` のファイルに書かれた `TODO(NN-x)` を上から順に実装する
2. `docs/02` 〜 `docs/05` の対応する章に、考え方とヒントが書いてある
3. 詰まったら `npm run solve 02` のように解答を流し込んで先へ進む
   - **累積適用**です。`npm run solve 04` は Step 02〜04 をまとめて適用します
   - 途中参加・遅れた人がすぐ追いつけるようにこの仕組みがあります
4. やり直したくなったら `npm run reset`（+ 必要なら `npm run db:reset`）

## トラブルシュート

| 症状 | 対処 |
|------|------|
| `npm install` で `better-sqlite3` のビルドに失敗 | Node 24 を使っているか確認（`node -v`）。それでも駄目なら `npm rebuild better-sqlite3` |
| `npm install` で engine 警告 | Node 24 系へ切り替え（`nvm use`） |
| ポート 4321 が使用中 | 既存の dev サーバーを停止（`npx astro dev stop`） |
| 504 `Outdated Optimize Dep` がコンソールに出る | Vite の依存キャッシュ切れ。dev サーバーを再起動 |
| ログインできるのに `/dashboard` で弾かれる | `src/middleware.ts` の TODO が未実装。`npm run solve 03` で確認 |
| パスキー登録で `NotAllowedError` | `http://localhost:4321` でアクセスしているか確認（`127.0.0.1` だと rpID が一致しない） |
| DB をまっさらにしたい | `npm run db:reset` |

次へ: [`01-db-orm-choices.md`](./01-db-orm-choices.md)

# 02. Better Auth を Astro に組み込む

> 演習ファイル: `src/lib/auth.ts` / `src/pages/api/auth/[...all].ts` / `src/pages/signup.astro` / `src/pages/login.astro`
> 解答: `npm run solve 02` ／ 目安: 20分

## この章のゴール

メールアドレスとパスワードで**登録できてログインできる**状態にします。

## 全体像：3つのピースしかない

Better Auth を組み込む作業は、突き詰めると次の3つだけです。

```
┌─────────────────────┐        ┌──────────────────────────┐
│ ブラウザ            │        │ Astro サーバー           │
│                     │        │                          │
│ authClient          │ POST   │ /api/auth/[...all].ts    │
│  .signUp.email()  ──┼───────▶│   auth.handler(request)  │
│                     │        │            │             │
│  ← Set-Cookie ──────┼────────┼────────────┤             │
└─────────────────────┘        │            ▼             │
   ③ クライアント              │  ② ルート  ① auth 設定  │
                               │            │             │
                               │      drizzleAdapter      │
                               │            ▼             │
                               │        local.db          │
                               └──────────────────────────┘
```

① サーバー設定（`src/lib/auth.ts`）、② それを HTTP に繋ぐルート、③ ブラウザ用クライアント。
このうち②は**1ファイル4行**で終わります。Better Auth は自前でルーターを持っているので、
`/api/auth/sign-up/email`・`/api/auth/get-session`・`/api/auth/callback/github` …
といったエンドポイントは全部この1ファイルの下にぶら下がります。

## ① サーバー設定 — `src/lib/auth.ts`

`TODO(02-1)` と `TODO(02-2)` `TODO(02-3)` を埋めます。

```ts
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { db } from '../db';
import * as schema from '../db/schema';

export const auth = betterAuth({
  baseURL,
  secret: env('BETTER_AUTH_SECRET'),

  // Drizzle のスキーマをそのまま渡すだけ。テーブル名の対応付けは自動
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // 学習用。本番は true + 送信処理を実装
    minPasswordLength: 8,
  },
});
```

### 押さえておきたいこと

- **`enabled: true` が要る**
  既定ではメール+パスワード認証はオフです。未設定のままサインアップすると
  `Email and password sign up is not enabled` が返ります（スターター状態がまさにこれ）。
- **`database` を省略すると落ちずにメモリで動く**
  だから「動いてるように見えるのに再起動で消える」が起こり得ます。最初に必ず設定します。
- **`secret` はセッショントークンの署名に使われる**
  変更すると発行済みのセッションが全部無効になります。

## ② ルート — `src/pages/api/auth/[...all].ts`

`TODO(02-4)` `TODO(02-5)` を埋めます。

```ts
import type { APIRoute } from 'astro';
import { auth } from '../../../lib/auth';

export const ALL: APIRoute = (ctx) => auth.handler(ctx.request);

export const prerender = false;
```

- **`ALL`** を使うのは GET（`get-session`、OAuth コールバック）と POST（`sign-in` 等）の両方が来るため。
- **`[...all]`** は Astro の rest パラメータ。`/api/auth/` 以下のすべてのパスがここに来ます。
- **`prerender = false`** が要るのは、`astro.config.ts` で `output: 'server'` にしていても
  「このルートは絶対に静的化してはいけない」ことを明示するためです。

> `auth.handler` は Web 標準の `Request` を受けて `Response` を返す関数です。
> Astro に限らず、Hono・SvelteKit・Next.js でも同じものを繋ぐだけになります。

## ③ クライアント — `src/lib/auth-client.ts`

こちらは実装済みで配ってあります。

```ts
import { createAuthClient } from 'better-auth/client';

export const authClient = createAuthClient();
```

`baseURL` を省略すると現在のオリジンが使われます。
このクライアントは `/api/auth/*` に fetch するだけの薄いラッパーですが、
**エンドポイント名と引数の型がサーバー設定から推論される**のが利点です。
`emailAndPassword` を有効にすると `signUp.email` が生え、
パスキープラグインを足すと `signIn.passkey` が生えます。

## 画面の配線 — `signup.astro` / `login.astro`

`TODO(02-6)` `TODO(02-7)` を埋めます。

```ts
const { data, error } = await authClient.signUp.email({ name, email, password });

if (error) {
  msg.textContent = `登録に失敗しました: ${error.message ?? error.statusText}`;
  return;
}
location.href = '/dashboard';
```

Better Auth のクライアントは **例外を投げず `{ data, error }` を返します**。
`try/catch` ではなく `if (error)` で分岐する、と覚えてください。

`signUp.email` は成功するとユーザー作成と**同時にセッション Cookie も発行**します。
だから「登録 → そのままログイン済み」になります。

## 動かして確かめる

1. `/signup` でアカウントを作る → `/dashboard` に飛ぶ（まだ中身は空のはず。Step 03 で作ります）
2. DevTools → Application → Cookies を開く
   → `better-auth.session_token` があり、**HttpOnly** に ✓ が付いている
3. `npm run db:studio` で `user` と `account` テーブルを見る
   - `user` に登録したメールアドレスがある
   - `account` に `provider_id = credential` の行があり、`password` は `ソルト:ハッシュ` 形式
   - **`user` 側にパスワード列は無い**

### 手を動かす小課題

- 同じメールアドレスでもう一度登録するとどうなるか（`error.message` を見る）
- 7文字のパスワードで登録するとどうなるか（`minPasswordLength` の効き方）
- `local.db` を `npm run db:reset` で空にしてから、ブラウザをリロードするとどうなるか
  （Cookie は残っているが DB のセッション行が無い、という状態）

## つまずきやすいところ

| 症状 | 原因 |
|------|------|
| `501 TODO: Better Auth のハンドラを繋いでください` | `[...all].ts` が未実装 |
| `Email and password sign up is not enabled` | `emailAndPassword.enabled` が未設定 |
| 登録できるがサーバー再起動で消える | `database` が未設定でメモリアダプタになっている |
| `error` を無視して常に成功扱いになる | `{ data, error }` の分岐を書き忘れている |

次へ: [`03-session.md`](./03-session.md)

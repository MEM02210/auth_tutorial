# 03. セッション管理と保護ルート

> 演習ファイル: `src/middleware.ts` / `src/pages/dashboard.astro`
> 解答: `npm run solve 03` ／ 目安: 20分

## この章のゴール

- ログイン状態を**全ページで共通に**取れるようにする
- 未ログインなら弾く「保護ページ」を作る
- セッションが DB とブラウザのどこにどう乗っているかを、目で確認する

## セッションの実体

Better Auth のセッションは**2つ組**でできています。

| 場所 | 中身 |
|------|------|
| ブラウザの Cookie | `better-auth.session_token` = `<token>.<署名>` |
| DB の `session` 行 | `token` / `userId` / `expiresAt` / `ipAddress` / `userAgent` |

リクエストが来ると Better Auth は Cookie の署名を検証し、`token` で `session` テーブルを引き、
有効期限内なら紐づく `user` を返します。

**JWT を配る方式との違い**はここです。セッションの正が DB にあるので、

- 行を消せば**その場でログアウトさせられる**（JWT は有効期限が切れるまで無効化できない）
- 「ログイン中の端末一覧」を作れる
- 代わりに毎リクエストで DB を1回引く

という性質になります。今回は SQLite の同一プロセス内アクセスなので、このコストはほぼ無視できます。

## middleware で1回だけ解決する

各ページで毎回 `auth.api.getSession()` を呼んでもいいのですが、
Astro には**全リクエストの前に走るミドルウェア**があります。ここで1回解決して
`Astro.locals` に載せておくのが定石です。

`src/middleware.ts` の `TODO(03-2)` `TODO(03-3)` を埋めます。

```ts
import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const result = await auth.api.getSession({ headers: context.request.headers });

  context.locals.user = result?.user ?? null;
  context.locals.session = result?.session ?? null;

  return next();
});
```

ポイントが3つあります。

- **`auth.api.*` はサーバー側から直接呼べる**
  `/api/auth/get-session` に HTTP で投げ直す必要はありません。同じプロセス内の関数呼び出しです。
- **渡すのは `headers` だけ**
  Cookie の取り出しも署名検証も Better Auth の側でやってくれます。
- **未ログインは `null`**（例外ではない）
  `getSession` はセッションが無いとき `null` を返します。

### `Astro.locals` の型

`src/env.d.ts` で宣言済みです。これがあるので `Astro.locals.user.email` に補完が効きます。

```ts
declare namespace App {
  interface Locals {
    user: import('better-auth').User | null;
    session: import('better-auth').Session | null;
  }
}
```

## 保護ページ

`src/pages/dashboard.astro` の `TODO(03-4)` を埋めます。

```astro
---
const { user, session } = Astro.locals;
if (!user || !session) return Astro.redirect('/login');
---
```

middleware のおかげで、ページ側は **Cookie も DB も知らずに** 3行で済みます。

> **`return` を忘れないこと。**
> `Astro.redirect()` は Response を「作る」だけなので、`return` しないと処理が続いてしまいます。

### ガードをどこに置くか

| 置き場所 | 向いている場面 |
|---------|--------------|
| ページ側（今回） | 保護したいページが数枚。どこで弾いているか読んで分かる |
| middleware でパス判定 | `/admin/*` のように**まとめて**弾きたい |

middleware で一括する場合はこんな形になります（今回は実装しません）。

```ts
const PROTECTED = ['/dashboard', '/account'];
if (!result && PROTECTED.some((p) => context.url.pathname.startsWith(p))) {
  return context.redirect('/login');
}
```

パスの持ち方を間違えると「守ったつもりで守れていない」が起きやすいので、
**保護対象が増えてきたタイミングで**一括方式に移すのがおすすめです。

## 動かして確かめる

ログインした状態で `/dashboard` を開き、次を順に試します。

1. **Cookie を見る**
   DevTools → Application → Cookies → `better-auth.session_token`
   - `HttpOnly` に ✓ … JavaScript から読めない（XSS でトークンを抜かれない）
   - `SameSite=Lax` … 他サイトからのリクエストには基本付かない（CSRF 対策）
   - dev では `Secure` は付きません（http のため）。本番の https では付きます

2. **DB と突き合わせる**
   ```bash
   npm run db:studio
   ```
   `session` テーブルの行が1つ増えており、画面に出ている `session.id` と一致します。
   `userAgent` にブラウザの UA、`ipAddress` に `127.0.0.1` が入っているはずです。

3. **サーバー側から失効させる**
   Drizzle Studio で `session` の行を削除 → ブラウザをリロード
   → **Cookie は残っているのに** `/login` に飛ばされます。これが「DB にセッションを持つ」ということです。

4. **Cookie 側を消す**
   DevTools から Cookie を削除 → リロード → やはり `/login` へ。

### 手を動かす小課題

- `src/lib/auth.ts` の `session.expiresIn` を `60`（60秒）にして、1分後にリロードするとどうなるか
- 別のブラウザ（またはシークレットウィンドウ）で同じアカウントにログインし、
  `session` テーブルに行が**2つ**できることを確認する
- ログアウトすると `session` の行がどうなるか

## つまずきやすいところ

| 症状 | 原因 |
|------|------|
| ログインできるのに `/dashboard` で弾かれる | middleware の `TODO(03-3)` が未実装（`locals` が常に null） |
| リダイレクトが効かず画面が真っ白 | `Astro.redirect()` の `return` 漏れ |
| `Astro.locals.user` に補完が効かない | `src/env.d.ts` の `App.Locals` 宣言を確認 |
| ヘッダーのログアウトボタンが効かない | `BaseLayout.astro` の `<script>` は実装済み。Console のエラーを確認 |

次へ: [`04-passkey.md`](./04-passkey.md)

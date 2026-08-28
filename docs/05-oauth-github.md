# 05. GitHub OAuth ログイン（発展）

> 演習ファイル: `src/lib/auth.ts` / `src/pages/login.astro`
> 解答: `npm run solve 05` ／ 目安: 15分
>
> **90分の本編では時間が余ったとき or 持ち帰り課題**の位置づけです。
> GitHub OAuth App の作成に各自 5 分ほどかかります。

## この章のゴール

「GitHub でログイン」を追加し、**同じユーザーに複数の認証手段が紐づく**のを確認します。

## OAuth App を作る

1. https://github.com/settings/developers → **OAuth Apps** → **New OAuth App**
2. 次のように入力します

   | 項目 | 値 |
   |------|-----|
   | Application name | `Astro Better Auth Lab`（何でもよい） |
   | Homepage URL | `http://localhost:4321` |
   | Authorization callback URL | `http://localhost:4321/api/auth/callback/github` |

3. **Register application** → `Client ID` が表示される
4. **Generate a new client secret** → 表示された値をコピー（**一度しか表示されません**）

コールバック URL の `/api/auth/callback/<provider>` という形は Better Auth の規約です。
`[...all].ts` が `/api/auth/` 以下を全部拾っているので、ルートを足す必要はありません。

## .env に入れる

```bash
GITHUB_CLIENT_ID=Ov23li...
GITHUB_CLIENT_SECRET=...
```

`.env` を編集したら **dev サーバーを再起動**してください（Vite は `.env` を起動時に読みます）。

> `.env` は `.gitignore` 済みです。Client Secret は絶対にコミットしないこと。

## サーバー設定

`src/lib/auth.ts` の `TODO(05-1)` を埋めます。

```ts
socialProviders: {
  github: {
    clientId: env('GITHUB_CLIENT_ID')!,
    clientSecret: env('GITHUB_CLIENT_SECRET')!,
  },
},
```

模範解答では、**環境変数が揃っているときだけ**プロバイダを登録しています。

```ts
socialProviders:
  githubClientId && githubClientSecret
    ? { github: { clientId: githubClientId, clientSecret: githubClientSecret } }
    : {},
```

未設定の人の環境でもアプリが起動するようにするための書き方です。
本番なら「必須の環境変数が無ければ起動時に落とす」方が安全ですが、
演習環境では**進めなくなる人を出さない**方を優先しています。

## ログインボタン

`src/pages/login.astro` の `TODO(05-2)` を埋めます。

```ts
await authClient.signIn.social({ provider: 'github', callbackURL: '/dashboard' });
```

この1行でリダイレクトが始まります。戻り値を待つ意味はありません（ページを離れるので）。

## 動かして確かめる

1. `/login` → 「GitHub でログイン」
2. GitHub の同意画面 → Authorize
3. `/api/auth/callback/github` を経由して `/dashboard` に戻る

DB を見ると、`account` テーブルに `provider_id = 'github'` の行が増えています。

```bash
npm run db:studio
```

| 列 | 中身 |
|----|------|
| `provider_id` | `github` |
| `account_id` | GitHub 側のユーザー ID |
| `access_token` | GitHub API を叩くためのトークン |
| `password` | `null`（OAuth なのでパスワードは無い） |

## アカウント連携（Account Linking）を体験する

ここがこの章のいちばん面白いところです。

1. まず**メール+パスワード**でアカウントを作る（GitHub と同じメールアドレスで）
2. ログアウトして「GitHub でログイン」する
3. `user` テーブルの行数を見る

既定では、**同じメールアドレスなら同じ `user` に紐づきます**（trusted provider の場合）。
`account` テーブルには `credential` と `github` の2行ができ、
「1ユーザー・複数認証手段」という `01-db-orm-choices.md` で見た構造がそのまま現れます。

この挙動は `account.accountLinking` で制御できます。
**メールアドレスの所有確認をしていないプロバイダを信用して自動連携すると、
アカウント乗っ取りの経路になり得る**ので、本番では意識的に設定すべき箇所です。

```ts
account: {
  accountLinking: {
    enabled: true,
    trustedProviders: ['github'], // メール検証済みを信頼できるプロバイダだけ
  },
},
```

## つまずきやすいところ

| 症状 | 原因 |
|------|------|
| ボタンが出ない | `.env` 未設定、または dev サーバー未再起動 |
| `redirect_uri_mismatch` | GitHub 側の callback URL の綴り違い（末尾スラッシュ、http/https、ポート） |
| `state_mismatch` / `invalid_state` | Cookie がブロックされている。シークレットウィンドウの設定を確認 |
| コールバックで 404 | `[...all].ts` が無い、またはパスが `/api/auth/` 以下になっていない |

次へ: [`06-saas-comparison.md`](./06-saas-comparison.md)

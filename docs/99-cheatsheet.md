# 99. チートシート

## npm scripts

| コマンド | 説明 |
|----------|------|
| `npm run dev` | 開発サーバー（http://localhost:4321） |
| `npm run build` | 本番ビルド |
| `npm run check` | `astro check` で型チェック |
| `npm run db:push` | `src/db/schema.ts` を SQLite に反映（スキーマ変更時） |
| `npm run db:studio` | Drizzle Studio でテーブルを覗く |
| `npm run db:reset` | 全テーブルの行を削除（スキーマは残す） |
| `npm run auth:generate` | Better Auth CLI で `src/db/schema.ts` を再生成 |
| `npm run solve <step>` | Step 02〜指定ステップの模範解答を適用（累積） |
| `npm run reset` | `src/` をスターター状態に戻す |

## サーバー側 API（`src/lib/auth.ts` の `auth`）

```ts
// セッション取得（middleware / ページの frontmatter から）
const result = await auth.api.getSession({ headers: request.headers });
// → { user, session } | null

// HTTP ハンドラ
auth.handler(request); // → Promise<Response>
```

## クライアント側 API（`authClient`）

すべて **`{ data, error }` を返します**（例外を投げません）。

```ts
// メール + パスワード
await authClient.signUp.email({ name, email, password });
await authClient.signIn.email({ email, password });
await authClient.signOut();

// セッション
const { data } = await authClient.getSession();

// パスキー
await authClient.passkey.addPasskey({ name });          // 要ログイン
await authClient.signIn.passkey();                       // ボタン方式
await authClient.signIn.passkey({ autoFill: true });     // Conditional UI
await authClient.passkey.listUserPasskeys();
await authClient.passkey.deletePasskey({ id });
await authClient.passkey.updatePasskey({ id, name });

// OAuth
await authClient.signIn.social({ provider: 'github', callbackURL: '/dashboard' });
```

## 主なエンドポイント（`/api/auth/` 以下）

| パス | メソッド | 用途 |
|------|---------|------|
| `/sign-up/email` | POST | メール登録 |
| `/sign-in/email` | POST | メールログイン |
| `/sign-in/social` | POST | OAuth 開始 |
| `/callback/:provider` | GET | OAuth コールバック |
| `/get-session` | GET | 現在のセッション |
| `/sign-out` | POST | ログアウト |
| `/passkey/generate-register-options` | GET | パスキー登録オプション |
| `/passkey/list-user-passkeys` | GET | パスキー一覧 |

curl で直接叩けます。

```bash
curl -s -c cookie.jar -X POST http://localhost:4321/api/auth/sign-up/email \
  -H 'Content-Type: application/json' \
  -d '{"name":"テスト","email":"a@example.com","password":"password1234"}'

curl -s -b cookie.jar http://localhost:4321/api/auth/get-session
```

## DB を SQL で覗く

```bash
sqlite3 local.db "select id, email, name from user;"
sqlite3 local.db "select id, user_id, expires_at from session;"
sqlite3 local.db "select provider_id, account_id, password is not null as has_pw from account;"
sqlite3 local.db "select name, device_type, backed_up from passkey;"
```

## テーブル早見

| テーブル | 主な列 |
|---------|--------|
| `user` | `id` / `email` / `name` / `email_verified` / `image` |
| `session` | `id` / `token` / `user_id` / `expires_at` / `ip_address` / `user_agent` |
| `account` | `id` / `user_id` / `provider_id` / `account_id` / `password` / `access_token` |
| `verification` | `id` / `identifier` / `value` / `expires_at` |
| `passkey` | `id` / `user_id` / `public_key` / `credential_id` / `counter` / `device_type` / `backed_up` |

## Cookie

| 名前 | 中身 | 属性 |
|------|------|------|
| `better-auth.session_token` | `<token>.<署名>` | `HttpOnly` / `SameSite=Lax` / `Path=/` / 本番は `Secure` |

## よくあるエラー

| メッセージ | 原因 |
|-----------|------|
| `Email and password sign up is not enabled` | `emailAndPassword.enabled` が未設定 |
| `NotAllowedError`（パスキー） | `rpID` とアクセス先ホストの不一致 / ユーザーがキャンセル |
| `redirect_uri_mismatch` | OAuth App 側の callback URL の綴り違い |
| `Outdated Optimize Dep`（504） | Vite の依存キャッシュ切れ。dev サーバー再起動 |
| `USER_ALREADY_EXISTS` | 同じメールアドレスで登録済み |

## 参考

- [Better Auth 公式ドキュメント](https://www.better-auth.com/docs)
- [Better Auth — Astro 統合ガイド](https://www.better-auth.com/docs/integrations/astro)
- [Better Auth — Passkey プラグイン](https://www.better-auth.com/docs/plugins/passkey)
- [Better Auth — Drizzle アダプタ](https://www.better-auth.com/docs/adapters/drizzle)
- [Astro — オンデマンドレンダリング](https://docs.astro.build/ja/guides/on-demand-rendering/)
- [Astro — ミドルウェア](https://docs.astro.build/ja/guides/middleware/)
- [WebAuthn Guide](https://webauthn.guide/)
- [passkeys.dev](https://passkeys.dev/)

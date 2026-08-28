# 04. パスキー（WebAuthn）

> 演習ファイル: `src/lib/auth.ts` / `src/lib/auth-client.ts` / `src/pages/account.astro` / `src/pages/login.astro`
> 解答: `npm run solve 04` ／ 目安: 25分

## この章のゴール

- パスキーを**登録**できる（Touch ID / Windows Hello / スマホ / セキュリティキー）
- パスワードを一切使わずに**ログイン**できる
- 「サーバーに何が保存されているのか」を DB で確認する

## パスキーは何が違うのか

パスワード認証は「**同じ秘密**をサーバーとユーザーが持つ」方式です。
だからサーバーが漏れれば（ハッシュ化していても）危ないし、フィッシングで抜かれます。

パスキーは公開鍵暗号です。

| | 端末側 | サーバー側 |
|---|--------|-----------|
| 持つもの | **秘密鍵**（Secure Enclave / TPM から出ない） | **公開鍵**のみ |
| 漏れたら | 端末そのものを奪う必要がある | 公開鍵だけでは何もできない |

さらに WebAuthn は**署名の対象に origin を含めます**。
`http://localhost:4321` で作ったパスキーは、見た目がそっくりな偽サイトでは絶対に使えません。
「うっかり偽サイトに入力する」が構造的に起きない、というのがパスワードとの決定的な差です。

### 登録（Registration）の流れ

```
ブラウザ                            サーバー(Better Auth)
   │                                     │
   │  ① 登録オプションをください        │
   │────────────────────────────────────▶│
   │                                     │ challenge を生成して保存
   │  ② challenge / rpID / userId        │
   │◀────────────────────────────────────│
   │                                     │
   │ ③ navigator.credentials.create()    │
   │    → Touch ID などのダイアログ      │
   │    → 端末内で鍵ペアを生成           │
   │                                     │
   │  ④ 公開鍵 + 署名                    │
   │────────────────────────────────────▶│
   │                                     │ challenge と origin を検証し
   │                                     │ passkey テーブルに公開鍵を保存
```

認証（Authentication）も同じ形で、③が `navigator.credentials.get()` に、
④で送るのが「challenge への署名」に変わるだけです。

Better Auth のクライアントは ①〜④ をまとめて1関数にしてくれるので、
アプリ側で書くコードは `addPasskey()` / `signIn.passkey()` の2つだけになります。

## ① サーバー — プラグインを足す

`src/lib/auth.ts` の `TODO(04-1)` `TODO(04-2)` を埋めます。

```ts
import { passkey } from '@better-auth/passkey';

export const auth = betterAuth({
  // ...
  plugins: [
    passkey({
      rpID: new URL(baseURL).hostname,   // 'localhost'
      rpName: 'Astro Better Auth Lab',   // ダイアログに出るサービス名
      origin: baseURL,                   // 'http://localhost:4321'
    }),
  ],
});
```

- **`rpID`（Relying Party ID）** = パスキーを紐づけるドメイン。
  ここが実際のアクセス先と食い違うと、ブラウザが `NotAllowedError` で拒否します。
  `localhost` でアクセスしているのに `rpID: '127.0.0.1'` にする、が典型的な事故です。
- **`localhost` は特別扱い**で、http でも Secure Context と見なされます。
  だから証明書なしでパスキーを試せます。本番は https 必須です。
- `passkey` テーブルは既に `src/db/schema.ts` にあるので、`db:push` のやり直しは不要です。

## ② クライアント — プラグインを足す

`src/lib/auth-client.ts` の `TODO(04-3)` `TODO(04-4)` を埋めます。

```ts
import { passkeyClient } from '@better-auth/passkey/client';

export const authClient = createAuthClient({
  plugins: [passkeyClient()],
});
```

これで `authClient.passkey.*` と `authClient.signIn.passkey()` が生えます。

## ③ 登録 UI — `src/pages/account.astro`

`TODO(04-7)` 〜 `TODO(04-9)` を実装します。使う API は3つだけです。

```ts
// 一覧
const { data, error } = await authClient.passkey.listUserPasskeys();

// 登録（ここでブラウザの生体認証ダイアログが開く）
const result = await authClient.passkey.addPasskey({ name: 'MacBook (Touch ID)' });

// 削除
await authClient.passkey.deletePasskey({ id });
```

**`addPasskey` はログイン済みの状態でしか呼べません。**
「まず何らかの手段でログインし、そこにパスキーを追加する」が基本の導線です。
初回登録からパスキーだけで完結させることもできますが、
端末を無くした時の復旧手段を別途用意する必要があります。

> `result.error` の分岐を忘れずに。ユーザーがダイアログをキャンセルしても
> 例外ではなく `error` として返ってきます。

## ④ ログイン UI — `src/pages/login.astro`

`TODO(04-5)` `TODO(04-6)` を実装します。方式は2通りあります。

### (a) ボタンを押す

```ts
const result = await authClient.signIn.passkey();
if (result?.error) { /* エラー表示 */ }
else location.href = '/dashboard';
```

**メールアドレスを渡していない**ことに注目してください。
パスキーには「誰か」の情報も入っているので、ユーザーを特定する入力が要りません。

### (b) Conditional UI（入力欄の候補に出す）

```html
<input name="email" type="email" autocomplete="username webauthn" />
```

```ts
if (
  typeof PublicKeyCredential !== 'undefined' &&
  PublicKeyCredential.isConditionalMediationAvailable &&
  (await PublicKeyCredential.isConditionalMediationAvailable())
) {
  void authClient.signIn.passkey({ autoFill: true }).then((result) => {
    if (result && !result.error) location.href = '/dashboard';
  });
}
```

`autoFill: true` は「候補を用意して待つ」モードです。ダイアログは開かず、
メール欄をクリックしたときの補完候補にパスキーが並びます。ユーザーが選んで初めて認証が走ります。

`autocomplete` に **`webauthn` を足す**のが必須条件です。これが無いと候補に出ません。
また、非対応ブラウザで呼ぶとエラーになるので `isConditionalMediationAvailable()` で必ず前置きします。

実運用ではこの2つを**両方**置くのが定番です。
気づく人は候補から、気づかない人はボタンから入れます。

## 端末に生体認証がない場合

Chrome DevTools の仮想認証器で代替できます。ハンズオン中に「Touch ID が無い」人はこちらへ。

1. DevTools を開く → 右上の **⋮** → **More tools** → **WebAuthn**
2. **Enable virtual authenticator environment** に ✓
3. **Add** を押し、次の設定で作成
   - Protocol: **ctap2**
   - Transport: **internal**
   - Supports resident keys: **✓**（これが無いとパスキーとして使えません）
   - Supports user verification: **✓**
4. 以降、生体認証ダイアログの代わりに自動で承認されます

このタブでは登録された credential の一覧も見られるので、
「端末側に何が保存されたか」を確認する用途にも使えます。

## 動かして確かめる

1. ログイン →`/account` でパスキーを登録
2. **ログアウト**
3. `/login` で「🔑 パスキーでログイン」→ パスワードを入力せずに `/dashboard` へ

そのあと DB を覗きます。

```bash
npm run db:studio
```

`passkey` テーブルを見て、次を確認してください。

| 列 | 中身 | 意味 |
|----|------|------|
| `public_key` | 長い文字列 | **公開鍵**。これだけでは他人はログインできない |
| `credential_id` | 識別子 | どの鍵かを指す ID |
| `counter` | 数値 | 署名カウンタ。複製された認証器の検出に使う |
| `device_type` | `singleDevice` / `multiDevice` | 端末専用か、クラウド同期されるか |
| `backed_up` | 0 / 1 | iCloud キーチェーンなどにバックアップされているか |

**`private_key` に相当する列はどこにもありません。** これがパスキーの要点です。

### 手を動かす小課題

- パスキーを2つ登録して、一覧に2行出ることと、DB の行が2つになることを確認する
- Chrome の仮想認証器を**削除**してから `signIn.passkey()` を試すとどうなるか
  （鍵は端末側にあるので、サーバーに行が残っていてもログインできない）
- `rpID` をわざと `'example.com'` に変えて登録を試す → `NotAllowedError` を体験する
  （確認したら戻すこと）

## つまずきやすいところ

| 症状 | 原因 |
|------|------|
| `NotAllowedError` | `rpID` とアクセス先ホストの不一致（`localhost` と `127.0.0.1` は別物） |
| Conditional UI で候補が出ない | `autocomplete` に `webauthn` が無い / 認証器が resident key 非対応 |
| `addPasskey` が 401 | ログインしていない。パスキー追加はログイン後の操作 |
| `authClient.passkey` が undefined | クライアント側の `passkeyClient()` 未登録 |
| 登録は成功するがログインできない | サーバーの `origin` が実際のアクセス URL と違う |

次へ: [`05-oauth-github.md`](./05-oauth-github.md)

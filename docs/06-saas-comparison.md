# 06. SaaS 型認証との比較（Clerk / Auth0 / Supabase Auth）

> この章は読み物です（目安10分）。手は動かしません。
> 数値は **2026年8月時点**の各社公開情報に基づきます。採用前に必ず最新の料金表を確認してください。

ここまでで作ったのは「**自前 DB 型**」です。ユーザーもセッションも自分の `local.db` にありました。
対する「**SaaS 型**」は、ユーザーの保管とログイン画面を外部サービスに預けます。

## 何が違うのか — 1枚で

```
自前DB型（Better Auth）              SaaS型（Clerk など）
┌──────────────────────┐            ┌──────────────────────┐
│ あなたのアプリ       │            │ あなたのアプリ       │
│  ┌────────────────┐  │            │  ┌────────────────┐  │
│  │ 認証ロジック   │  │            │  │ SDK（薄い）    │  │
│  └───────┬────────┘  │            │  └───────┬────────┘  │
│          ▼           │            └──────────┼───────────┘
│  ┌────────────────┐  │                       │ HTTPS
│  │ user / session │  │            ┌──────────▼───────────┐
│  │ account/passkey│  │            │ Clerk のサーバー     │
│  └────────────────┘  │            │  user / session      │
└──────────────────────┘            └──────────────────────┘
   全部あなたの責任                    ログイン画面も向こう側
```

一番大きな違いは **ユーザーテーブルが自分の DB にあるかどうか** です。
ここから、あとの差はほぼ自動的に決まります。

## 比較表

| | Better Auth（自前DB） | Clerk | Auth0 | Supabase Auth |
|---|---|---|---|---|
| 型 | ライブラリ | SaaS | SaaS | SaaS（OSS ベース / セルフホスト可） |
| ユーザーデータの置き場所 | 自分の DB | Clerk | Auth0 | Supabase の Postgres |
| Astro 公式 SDK | 公式ガイドあり | `@clerk/astro`（公式） | 汎用 SDK を自前配線 | `@supabase/supabase-js` を自前配線 |
| ログイン UI | 自分で作る | 組み込みコンポーネント | Universal Login | 自分で作る（UI キットあり） |
| パスキー | プラグインで自前実装 | 設定で ON | 設定で ON | 対応（設定で ON） |
| 組織 / RBAC | プラグイン | 標準機能 | 標準機能 | 自前 or RLS で表現 |
| 無料枠 | なし（自分のインフラ代のみ） | 50,000 MRU | 約 7,500 MAU | 50,000 MAU |
| 超過後の単価目安 | — | $0.02 / MAU | $0.07 / MAU | $0.00325 / MAU |
| 100K MAU での概算 | インフラ代のみ | 約 $1,800/月 | $500〜$3,000+/月 | 約 $25/月 |
| 障害の影響 | 自分のアプリと同じ | Clerk が落ちるとログイン不可 | 同左 | 同左 |
| 乗り換えコスト | 低（DB は手元） | 高（エクスポートと再ハッシュ） | 高 | 中（Postgres は手元に近い） |

> **MRU と MAU は違います。** Clerk の MRU（Monthly Retained User）は
> 「その月に活動した人」から一部を除外する数え方なので、MAU の感覚で見積もると割高に出ます。
> 一方 Auth0 の $0.07/MAU は素直に効いてくるので、B2C で桁が増えると効きます。

## Astro に入れる場合のコード量

Clerk は Astro の公式 SDK があるので、体感はかなり違います。

```ts
// astro.config.ts
import clerk from '@clerk/astro';
export default defineConfig({
  integrations: [clerk()],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
});
```

```ts
// src/middleware.ts
import { clerkMiddleware } from '@clerk/astro/server';
export const onRequest = clerkMiddleware();
```

```astro
---
// src/pages/dashboard.astro
const { userId, redirectToSignIn } = Astro.locals.auth();
if (!userId) return redirectToSignIn();
---
```

ログインフォームも `<SignIn />` を置くだけで、メール認証・OAuth・パスキー・
「パスワードを忘れた」まで最初から付いてきます。

**この教材で書いた `auth.ts` / `schema.ts` / `account.astro` が丸ごと不要になる**、
というのが SaaS 型の価値です。逆に言えば、その部分の挙動を変えたくなったときに
できることは提供された設定の範囲に限られます。

> **注意（2026年8月時点）**: `@clerk/astro` は Astro 4.15+ / 5 / 6 に対応で、
> **Astro 7 対応は作業中**です。この教材が Astro 7 を使っているので、
> そのまま同じリポジトリに入れることは現時点ではできません。
> 「SaaS 型はフレームワークの新バージョン追従が SDK 側の都合に律速される」という、
> 比較の観点そのものを示す実例でもあります。

## どう選ぶか

判断材料になるのは、だいたい次の4つです。

### 1. ユーザーデータを自社に置く必要があるか

受託案件や、顧客データの所在に制約がある業種では、これだけで自前 DB 型に決まります。
「ユーザー一覧を SQL で JOIN したい」も同じ理由で効いてきます。
SaaS 型だとユーザー情報が API の向こうにあるので、
アプリ側のテーブルと突き合わせるのに一手間かかります。

### 2. ログイン UI を作る工数を買いたいか

Clerk の `<SignIn />` が担う範囲は思ったより広く、
メール検証・パスワードリセット・多要素・エラー文言・多言語まで含みます。
これを自前で作ると、地味に数週間かかります。
デザイン要件が緩いなら、この工数は買った方が安いことが多いです。

### 3. 規模が読めるか

無料枠の中に収まる見込みなら SaaS 型は実質タダです。
一方 B2C で MAU が10万を超えると、Clerk で月1,800ドル規模になります。
**自前 DB 型のコストはインフラ代だけ**なので、この差は規模とともに開きます。

### 4. 認証を「差別化要素」にするか

ほとんどのアプリでは違います。だから SaaS 型が合理的な場面は多いです。
逆に、独自の認証フロー（社内 SSO との複雑な連携、独自の招待フロー、
デバイス単位の細かいセッション制御など）が要件なら、自前 DB 型の柔軟性が効きます。

## Better Auth の立ち位置

Better Auth は「自前 DB 型だが、SaaS 型に近い開発体験」を狙ったライブラリです。
この教材でやったことを振り返ると、

- DB スキーマは CLI が生成する（自分で設計しない）
- エンドポイントは1ファイル4行で生える
- パスキーも OAuth も**プラグインを1行足すだけ**
- でもデータは全部 `local.db` の中にある

という形でした。かつての「Passport.js でセッションを自分で組む」に比べると
書く量は大幅に減っていて、Clerk との差は**ログイン UI を自作するかどうか**にかなり寄っています。

## 持ち帰り課題

同じ機能を Clerk（または Supabase Auth）で作ってみて、次を比べてみてください。

- 「登録 → ログイン → 保護ページ → パスキー」まで到達する**時間**
- 書いたコードの**行数**
- 「メール文面を変えたい」「ログイン後の遷移先をユーザー属性で分けたい」といった
  要件が来たときの**変更のしやすさ**

## 参考リンク

- [Clerk Astro SDK 公式ドキュメント](https://clerk.com/docs/reference/astro/overview)
- [Clerk Astro Quickstart](https://clerk.com/docs/astro/getting-started/quickstart)
- [Clerk Pricing Explained](https://clerk.com/articles/clerk-pricing-explained)
- [Clerk vs Auth0 vs Supabase Auth (2026) の比較記事](https://www.devtoolreviews.com/reviews/clerk-vs-auth0-vs-supabase-auth-2026)
- [Authentication Pricing Comparison (2026)](https://www.buildmvpfast.com/api-costs/authentication)

次へ: [`99-cheatsheet.md`](./99-cheatsheet.md)

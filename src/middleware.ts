import { defineMiddleware } from 'astro:middleware';
// TODO(03-2): サーバー設定を import する
//   import { auth } from './lib/auth';

/**
 * 【演習 Step 03】全リクエストの前にセッションを解決し、Astro.locals に載せる
 *
 * ここを実装すると、各ページは Cookie も DB も意識せず
 * `Astro.locals.user` を見るだけで済むようになります。
 *
 * 解説: docs/03-session.md ／ 解答: npm run solve 03
 */
export const onRequest = defineMiddleware(async (context, next) => {
  // TODO(03-3): auth.api.getSession({ headers: context.request.headers }) の結果を
  //             context.locals.user / context.locals.session に入れる
  context.locals.user = null;
  context.locals.session = null;

  return next();
});

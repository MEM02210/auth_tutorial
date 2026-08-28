import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth';

/**
 * 全リクエストの前に Cookie からセッションを解決し、Astro.locals に載せる。
 *
 * こうしておくと各ページは DB もクッキーも意識せず
 * `Astro.locals.user` を見るだけで済む。
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const result = await auth.api.getSession({ headers: context.request.headers });

  context.locals.user = result?.user ?? null;
  context.locals.session = result?.session ?? null;

  return next();
});

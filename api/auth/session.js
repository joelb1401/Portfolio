import { COOKIE, readCookies, json } from "../_lib/http.js";

/**
 * Whether this browser holds a session, and nothing else about it.
 *
 * The page needs this because the cookies are HttpOnly and scoped to
 * /api: script cannot read them and they are not even sent on a page
 * load, so asking the server is the only way the page can know whether
 * to show its editing controls.
 *
 * A token is never returned, only whether one is present.
 */
export default async function handler(req, res) {
  const cookies = readCookies(req);

  json(res, 200, {
    authenticated: Boolean(cookies[COOKIE.token.name] || cookies[COOKIE.refresh.name]),
  });
}

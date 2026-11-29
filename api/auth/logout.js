import {
  COOKIE,
  clearCookie,
  originAllowed,
  readCookies,
  setCookies,
  json,
} from "../_lib/http.js";
import { revokeToken } from "../_lib/github.js";

/**
 * Signs out. The cookies are cleared no matter what: the revoke is a
 * courtesy to GitHub, and letting it fail must never leave someone
 * unable to sign out.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "method_not_allowed" });
  if (!originAllowed(req)) return json(res, 403, { error: "bad_origin" });

  const token = readCookies(req)[COOKIE.token.name];
  const revoked = token ? await revokeToken(token) : false;

  setCookies(res, [clearCookie(COOKIE.token), clearCookie(COOKIE.refresh)]);
  json(res, 200, { ok: true, revoked });
}

import { timingSafeEqual } from "node:crypto";

import {
  COOKIE,
  clearCookie,
  readCookies,
  serializeCookie,
  setCookies,
  siteOrigin,
  json,
} from "../_lib/http.js";
import { config, exchangeCode, fetchUserId, missingConfig } from "../_lib/github.js";

const sameString = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  // timingSafeEqual throws on a length mismatch, so that is checked
  // first — the length of a state value is not a secret.
  return left.length === right.length && timingSafeEqual(left, right);
};

/** Back to the page with a short reason, never a token, in the URL. */
const bounce = (req, res, cookies, outcome) => {
  setCookies(res, cookies);
  res.status(302).setHeader("Location", `${siteOrigin(req)}/portfolio?auth=${outcome}`);
  res.end();
};

/**
 * Where GitHub returns. Three gates, in order: the state must match the
 * one this browser was given, the code must exchange, and the account
 * must be the one allowed. Session cookies are set only if all three
 * pass — a failure sets nothing.
 */
export default async function handler(req, res) {
  const missing = missingConfig();
  if (missing.length > 0) {
    return json(res, 500, { error: "server_not_configured", missing });
  }

  const cookies = readCookies(req);
  const expected = cookies[COOKIE.state.name];
  const { code, state } = req.query ?? {};

  // The state cookie is single-use whatever happens next.
  const dropState = clearCookie(COOKIE.state);

  if (!expected || !sameString(expected, state)) {
    return bounce(req, res, [dropState], "state_mismatch");
  }

  if (!code) return bounce(req, res, [dropState], "no_code");

  const token = await exchangeCode(code, `${siteOrigin(req)}/api/auth/callback`);
  if (token.error) return bounce(req, res, [dropState], "exchange_failed");

  const userId = await fetchUserId(token.accessToken);
  if (userId === null) return bounce(req, res, [dropState], "identity_failed");

  // The owner check. Compared as strings so an env var set to "12345"
  // matches the number GitHub sends.
  if (String(userId) !== String(config().allowedUserId)) {
    return bounce(req, res, [dropState], "not_authorised");
  }

  return bounce(
    req,
    res,
    [
      dropState,
      serializeCookie(COOKIE.token, token.accessToken, token.expiresIn),
      serializeCookie(COOKIE.refresh, token.refreshToken, token.refreshExpiresIn),
    ],
    "ok"
  );
}

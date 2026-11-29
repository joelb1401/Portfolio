import { randomBytes } from "node:crypto";

import { COOKIE, serializeCookie, setCookies, siteOrigin, json } from "../_lib/http.js";
import { config, missingConfig } from "../_lib/github.js";

const STATE_TTL = 10 * 60; // long enough to sign in, short enough to not linger

/**
 * Starts the sign-in. The state is minted here, kept in a cookie the
 * browser cannot read, and handed to GitHub; the callback only proceeds
 * if what comes back matches what was put down.
 */
export default async function handler(req, res) {
  const missing = missingConfig();
  if (missing.length > 0) {
    return json(res, 500, { error: "server_not_configured", missing });
  }

  const state = randomBytes(32).toString("base64url");
  const redirectUri = `${siteOrigin(req)}/api/auth/callback`;

  setCookies(res, [serializeCookie(COOKIE.state, state, STATE_TTL)]);

  // A GitHub App asks for no scope here — its permissions are fixed at
  // registration, which is the whole reason for preferring one.
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", config().clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("state", state);

  res.status(302).setHeader("Location", authorize.toString());
  res.end();
}

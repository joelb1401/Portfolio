/**
 * Talking to GitHub: the two token exchanges, and the one call used to
 * decide whether the person who just signed in is allowed in at all.
 */

const OAUTH_URL = "https://github.com/login/oauth/access_token";
const API = "https://api.github.com";

// Pasting into a hosting dashboard picks up stray whitespace easily,
// and an id with a space on the end fails the owner check in a way
// that looks exactly like signing in with the wrong account.
// A variable present but blank counts as absent: ?? would keep the
// empty string and let it through as if it had been set.
const env = (name, fallback) => process.env[name]?.trim() || fallback;

export const config = () => ({
  clientId: env("GITHUB_APP_CLIENT_ID"),
  clientSecret: env("GITHUB_APP_CLIENT_SECRET"),
  allowedUserId: env("ALLOWED_GITHUB_USER_ID"),
  owner: env("GITHUB_REPO_OWNER"),
  repo: env("GITHUB_REPO_NAME"),
  branch: env("GITHUB_REPO_BRANCH", "main"),
});

/** Names every variable that must be set, so a misconfigured deploy
 *  fails with a list rather than a confusing 500 halfway through. */
export const missingConfig = () => {
  const c = config();
  return Object.entries({
    GITHUB_APP_CLIENT_ID: c.clientId,
    GITHUB_APP_CLIENT_SECRET: c.clientSecret,
    ALLOWED_GITHUB_USER_ID: c.allowedUserId,
    GITHUB_REPO_OWNER: c.owner,
    GITHUB_REPO_NAME: c.repo,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
};

/**
 * GitHub answers both exchanges with HTTP 200 even when they fail,
 * putting the reason in the body — so the body is what decides, not
 * the status. `bad_refresh_token` in particular is a 200.
 */
const exchange = async (params) => {
  const { clientId, clientSecret } = config();

  const response = await fetch(OAUTH_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, ...params }),
  });

  const body = await response.json().catch(() => ({ error: "unparseable_response" }));
  if (body.error) return { error: body.error };
  if (!body.access_token) return { error: "no_access_token" };

  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    // Fall back to the documented lifetimes if GitHub omits them, so a
    // cookie never outlives the token it holds.
    expiresIn: Number(body.expires_in ?? 8 * 60 * 60),
    refreshExpiresIn: Number(body.refresh_token_expires_in ?? 6 * 30 * 24 * 60 * 60),
  };
};

export const exchangeCode = (code, redirectUri) =>
  exchange({ code, redirect_uri: redirectUri });

export const refreshToken = (token) =>
  exchange({ grant_type: "refresh_token", refresh_token: token });

/** The identity check. Returns the numeric id, or null if the token is
 *  not good for it. */
export const fetchUserId = async (accessToken) => {
  const response = await fetch(`${API}/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "portfolio-cms",
    },
  });

  if (!response.ok) return null;
  const body = await response.json().catch(() => null);
  return body?.id ?? null;
};

/** Best-effort revoke on sign-out. The caller clears cookies either
 *  way, so a failure here can never strand someone signed in. */
export const revokeToken = async (accessToken) => {
  const { clientId, clientSecret } = config();
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  try {
    const response = await fetch(`${API}/applications/${clientId}/token`, {
      method: "DELETE",
      headers: {
        Authorization: `Basic ${basic}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "portfolio-cms",
      },
      body: JSON.stringify({ access_token: accessToken }),
    });
    return response.status === 204;
  } catch {
    return false;
  }
};

export const githubApi = (path, { method = "GET", token, body } = {}) =>
  fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "portfolio-cms",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

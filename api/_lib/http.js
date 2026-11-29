/**
 * Cookie and request helpers shared by the auth functions.
 *
 * Nothing here ever logs a cookie value or a token: the only things
 * written to stdout anywhere in /api are error codes and endpoint
 * names, so a leaked log can never leak credentials.
 */

/**
 * The two session cookies ride same-origin fetches to /api only, so
 * Strict costs nothing and shuts the door on cross-site sends.
 *
 * The state cookie cannot: it has to survive GitHub's top-level
 * redirect back to the callback, and Strict is not sent on a cross-site
 * navigation. Lax is — and only for top-level GETs, which is exactly
 * and only what the callback is.
 */
export const COOKIE = {
  token: { name: "gh_token", sameSite: "Strict", path: "/api" },
  refresh: { name: "gh_refresh", sameSite: "Strict", path: "/api" },
  state: { name: "gh_state", sameSite: "Lax", path: "/api/auth" },
};

export const serializeCookie = (spec, value, maxAgeSeconds) => {
  const parts = [
    `${spec.name}=${encodeURIComponent(value)}`,
    `Path=${spec.path}`,
    `SameSite=${spec.sameSite}`,
    "HttpOnly",
    "Secure",
  ];

  // Max-Age 0 with an empty value is the clearing form.
  if (maxAgeSeconds !== undefined) parts.push(`Max-Age=${Math.floor(maxAgeSeconds)}`);
  return parts.join("; ");
};

export const clearCookie = (spec) => serializeCookie(spec, "", 0);

export const readCookies = (req) => {
  const header = req.headers.cookie;
  if (!header) return {};

  return Object.fromEntries(
    header.split(";").map((pair) => {
      const index = pair.indexOf("=");
      if (index === -1) return [pair.trim(), ""];
      return [
        pair.slice(0, index).trim(),
        decodeURIComponent(pair.slice(index + 1).trim()),
      ];
    })
  );
};

export const setCookies = (res, cookies) => {
  const existing = res.getHeader("Set-Cookie");
  const all = existing ? [].concat(existing, cookies) : cookies;
  res.setHeader("Set-Cookie", all);
};

/** The origin this deployment answers on, used for redirects and CSRF. */
export const siteOrigin = (req) => {
  if (process.env.SITE_ORIGIN) return process.env.SITE_ORIGIN;

  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  const proto = process.env.VERCEL ? "https" : (req.headers["x-forwarded-proto"] ?? "http");
  return `${proto}://${host}`;
};

/**
 * Belt to SameSite=Strict's braces. Only state-changing requests are
 * checked: a browser omits Origin on some same-origin GETs, and the
 * OAuth callback is a top-level GET arriving from github.com, which
 * carries no origin of ours at all. That one is guarded by `state`.
 */
export const originAllowed = (req) => {
  if (req.method === "GET" || req.method === "HEAD") return true;
  return req.headers.origin === siteOrigin(req);
};

export const json = (res, status, body) => {
  res.status(status).setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(body));
};

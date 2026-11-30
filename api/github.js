import {
  COOKIE,
  clearCookie,
  originAllowed,
  readCookies,
  serializeCookie,
  setCookies,
  json,
} from "./_lib/http.js";
import { config, githubApi, missingConfig, refreshToken } from "./_lib/github.js";

/**
 * The only way the page reaches GitHub.
 *
 * It takes an operation name, not a URL. The owner, the repo and the
 * branch are read from the environment and never from the request, so
 * there is no path for a caller to point this at another repository —
 * which an allowlist of URL patterns would still have to be careful to
 * close. Anything not named here is simply not reachable.
 */
const OPS = {
  // Reading, to seed the editor and to find a file's blob sha.
  readFile: {
    method: "GET",
    path: ({ owner, repo }, { path, ref }) =>
      `/repos/${owner}/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`,
  },
  headRef: {
    method: "GET",
    path: ({ owner, repo, branch }) =>
      `/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`,
  },
  // A tree can only be based on another tree, and the ref gives a
  // commit — so publishing has to read the commit to find its tree.
  getCommit: {
    method: "GET",
    path: ({ owner, repo }, { sha }) =>
      `/repos/${owner}/${repo}/git/commits/${encodeURIComponent(sha)}`,
  },

  // Writing. A publish is one commit however many files it touches, so
  // it goes through the git data api rather than the contents api,
  // which can only manage a commit per file.
  createBlob: {
    method: "POST",
    path: ({ owner, repo }) => `/repos/${owner}/${repo}/git/blobs`,
    body: ({ content, encoding }) => ({ content, encoding }),
  },
  createTree: {
    method: "POST",
    path: ({ owner, repo }) => `/repos/${owner}/${repo}/git/trees`,
    body: ({ base_tree, tree }) => ({ base_tree, tree }),
  },
  createCommit: {
    method: "POST",
    path: ({ owner, repo }) => `/repos/${owner}/${repo}/git/commits`,
    body: ({ message, tree, parents }) => ({ message, tree, parents }),
  },
  updateRef: {
    method: "PATCH",
    path: ({ owner, repo, branch }) =>
      `/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`,
    body: ({ sha }) => ({ sha, force: false }),
  },
};

// Each segment is escaped, but the slashes between them are kept, so a
// nested path survives while ".." and friends cannot.
const encodePath = (path) =>
  String(path)
    .split("/")
    .filter((segment) => segment && segment !== "." && segment !== "..")
    .map(encodeURIComponent)
    .join("/");

const callGithub = (op, settings, params, token) =>
  githubApi(op.path(settings, params ?? {}), {
    method: op.method,
    token,
    body: op.body ? op.body(params ?? {}) : undefined,
  });

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "method_not_allowed" });

  // SameSite=Strict already blocks the cross-site send; this catches
  // the rest, and costs one header comparison.
  if (!originAllowed(req)) return json(res, 403, { error: "bad_origin" });

  const missing = missingConfig();
  if (missing.length > 0) {
    return json(res, 500, { error: "server_not_configured", missing });
  }

  const { op: name, params } = req.body ?? {};
  const op = Object.prototype.hasOwnProperty.call(OPS, name) ? OPS[name] : null;
  if (!op) return json(res, 400, { error: "unknown_op" });

  const cookies = readCookies(req);
  const settings = config();
  let token = cookies[COOKIE.token.name];

  let response = token ? await callGithub(op, settings, params, token) : null;

  // No token, or GitHub says it is no longer good: try the refresh.
  if (!response || response.status === 401) {
    const refresh = cookies[COOKIE.refresh.name];
    if (!refresh) return json(res, 401, { error: "not_authenticated" });

    const renewed = await refreshToken(refresh);

    if (renewed.error) {
      /**
       * Refresh tokens are single-use, so two requests refreshing at
       * once means the loser sees bad_refresh_token even though the
       * winner has just installed good cookies. Signing out here would
       * throw away a live session, so the client is asked to retry
       * once instead — by then the winner's cookies are in place.
       *
       * Serverless invocations share no memory, so there is no lock to
       * take: the retry is the only way to settle the race.
       */
      if (renewed.error === "bad_refresh_token") {
        return json(res, 409, { error: "refresh_raced", retry: true });
      }

      setCookies(res, [clearCookie(COOKIE.token), clearCookie(COOKIE.refresh)]);
      return json(res, 401, { error: "not_authenticated" });
    }

    token = renewed.accessToken;
    setCookies(res, [
      serializeCookie(COOKIE.token, renewed.accessToken, renewed.expiresIn),
      serializeCookie(COOKIE.refresh, renewed.refreshToken, renewed.refreshExpiresIn),
    ]);

    response = await callGithub(op, settings, params, token);
  }

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  // Pass GitHub's own status through so the client can tell a conflict
  // from a bad request, but never anything carrying a credential. The
  // op goes back too: a publish makes six calls, and knowing which one
  // failed is most of knowing why.
  //
  // A failure also names the repository it was aimed at. GitHub says
  // "Not Found" both for a repository that is missing and for one the
  // token may not see, so the single most useful thing to know is
  // which repository was asked for — and only the signed-in owner can
  // ever reach this line.
  const target = `${settings.owner}/${settings.repo}@${settings.branch}`;

  json(res, response.status, {
    ok: response.ok,
    op: name,
    ...(response.ok ? {} : { target }),
    data: body,
  });
}

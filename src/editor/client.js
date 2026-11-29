/**
 * The page's side of the proxy.
 *
 * Every call goes through one queue. Refresh tokens are single-use, so
 * two requests refreshing at once means one of them loses; serialising
 * removes the race rather than relying on recovering from it. The
 * single retry below is the backstop for the case the queue cannot
 * cover — two tabs open on the same site.
 */
let chain = Promise.resolve();

const queued = (run) => {
  const next = chain.then(run, run);
  chain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
};

const post = async (op, params) => {
  const response = await fetch("/api/github", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ op, params }),
  });

  const body = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, body };
};

export const call = (op, params) =>
  queued(async () => {
    let result = await post(op, params);

    // The proxy asks for exactly one retry when it lost a refresh
    // rotation: by now the winner has written fresh cookies.
    if (result.status === 409 && result.body?.retry) {
      result = await post(op, params);
    }

    if (result.status === 401) {
      const error = new Error("not_authenticated");
      error.unauthenticated = true;
      throw error;
    }

    if (!result.ok || result.body?.ok === false) {
      throw new Error(
        result.body?.error ?? result.body?.data?.message ?? `github_${result.status}`
      );
    }

    return result.body.data;
  });

export const session = async () => {
  try {
    const response = await fetch("/api/auth/session", { credentials: "same-origin" });
    const body = await response.json();
    return Boolean(body.authenticated);
  } catch {
    return false;
  }
};

export const logout = async () => {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
  });
};

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { call, logout as endSession, session } from "./client";
import {
  awards,
  education,
  experience,
  powerlifting,
  research,
  site,
} from "../content";

/** Which draft key lives in which file in the repo. */
const FILES = {
  site: "src/content/site.json",
  education: "src/content/education.json",
  research: "src/content/research.json",
  awards: "src/content/awards.json",
  experience: "src/content/experience.json",
  powerlifting: "src/content/powerlifting.json",
};

const initial = () =>
  structuredClone({ site, education, research, awards, experience, powerlifting });

const EditorContext = createContext(null);

/** Immutable set at a path like ["education", 0, "school"]. */
const setAt = (object, path, value) => {
  if (path.length === 0) return value;

  const [head, ...rest] = path;
  const next = setAt(object?.[head], rest, value);

  if (Array.isArray(object)) {
    const copy = object.slice();
    copy[head] = next;
    return copy;
  }
  return { ...object, [head]: next };
};

const getAt = (object, path) => path.reduce((node, key) => node?.[key], object);

const serialise = (value) => `${JSON.stringify(value, null, 2)}\n`;

export const EditorProvider = ({ children }) => {
  const [content, setContent] = useState(initial);
  const [baseline] = useState(initial);
  const [authenticated, setAuthenticated] = useState(false);
  const [editing, setEditing] = useState(false);
  // Uploads not yet committed: repo path -> { base64, url } where url is
  // an object URL so the page can show the file before it exists.
  const [media, setMedia] = useState(() => new Map());
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    session().then((value) => live && setAuthenticated(value));
    return () => {
      live = false;
    };
  }, []);

  // The callback bounces back with ?auth=…; report it, then tidy the URL
  // so a reload does not re-announce it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get("auth");
    if (!outcome) return;

    const saw = params.get("saw");
    const reason =
      outcome === "not_authorised" && saw
        ? `Signed in as GitHub account ${saw}, which is not the one ALLOWED_GITHUB_USER_ID names.`
        : `Sign-in failed: ${outcome.replace(/_/g, " ")}`;

    setStatus(
      outcome === "ok" ? { kind: "ok", message: "Signed in." } : { kind: "error", message: reason }
    );
    if (outcome === "ok") setEditing(true);

    params.delete("auth");
    params.delete("saw");
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + (query ? `?${query}` : "")
    );
  }, []);

  const update = useCallback((path, value) => {
    setContent((current) =>
      getAt(current, path) === value ? current : setAt(current, path, value)
    );
  }, []);

  /** Array helpers. `path` addresses the list, `index` the member. */
  const listOp = useCallback(
    (path, index, kind) =>
      setContent((current) => {
        const list = getAt(current, path);
        if (!Array.isArray(list)) return current;

        const next = list.slice();

        if (kind === "duplicate") {
          const copy = structuredClone(next[index]);
          // Two entries cannot share an anchor, so a copied one loses it.
          if (copy && typeof copy === "object") delete copy.id;
          next.splice(index + 1, 0, copy);
        } else if (kind === "delete") {
          next.splice(index, 1);
        } else if (kind === "up" && index > 0) {
          [next[index - 1], next[index]] = [next[index], next[index - 1]];
        } else if (kind === "down" && index < next.length - 1) {
          [next[index + 1], next[index]] = [next[index], next[index + 1]];
        } else {
          return current;
        }

        return setAt(current, path, next);
      }),
    []
  );

  const addEntry = useCallback(
    (path, blank) =>
      setContent((current) => {
        const list = getAt(current, path);
        if (!Array.isArray(list)) return current;
        return setAt(current, path, [...list, structuredClone(blank)]);
      }),
    []
  );

  /**
   * Takes a file, stores it against a /media path, and hands back that
   * path. Nothing reaches GitHub until publish; until then the page
   * shows it from an object URL.
   */
  const addMedia = useCallback(async (file) => {
    const safe = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/^-+|-+$/g, "");
    // A short stamp keeps a re-upload of the same name from being
    // served from cache under the old content.
    const stamp = Date.now().toString(36).slice(-4);
    const dot = safe.lastIndexOf(".");
    const name =
      dot > 0 ? `${safe.slice(0, dot)}-${stamp}${safe.slice(dot)}` : `${safe}-${stamp}`;
    const path = `/media/${name}`;

    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

    setMedia((current) => {
      const next = new Map(current);
      next.set(path, { base64, url: URL.createObjectURL(file) });
      return next;
    });

    return path;
  }, []);

  /** What a /media path should actually load from right now. */
  const resolve = useCallback(
    (path) => (typeof path === "string" && media.get(path)?.url) || path,
    [media]
  );

  const changedFiles = useMemo(
    () =>
      Object.keys(FILES).filter(
        (key) => serialise(content[key]) !== serialise(baseline[key])
      ),
    [content, baseline]
  );

  const dirty = changedFiles.length > 0 || media.size > 0;

  /**
   * One commit for the lot: a blob per changed file and per upload, a
   * tree laid over the current one, then the branch moved to it. The
   * contents API would make a commit per file, which is why this goes
   * the long way round.
   */
  const publish = useCallback(async () => {
    if (!dirty || busy) return;

    setBusy(true);
    setStatus({ kind: "busy", message: "Publishing…" });

    try {
      const ref = await call("headRef");
      const headSha = ref.object.sha;
      const head = await call("getCommit", { sha: headSha });

      const tree = [];

      for (const key of changedFiles) {
        const blob = await call("createBlob", {
          content: serialise(content[key]),
          encoding: "utf-8",
        });
        tree.push({ path: FILES[key], mode: "100644", type: "blob", sha: blob.sha });
      }

      for (const [path, file] of media) {
        const blob = await call("createBlob", {
          content: file.base64,
          encoding: "base64",
        });
        tree.push({
          path: `public${path}`,
          mode: "100644",
          type: "blob",
          sha: blob.sha,
        });
      }

      const built = await call("createTree", { base_tree: head.tree.sha, tree });
      const summary = [
        changedFiles.length && `${changedFiles.length} section(s)`,
        media.size && `${media.size} file(s)`,
      ]
        .filter(Boolean)
        .join(" and ");

      const commit = await call("createCommit", {
        message: `Edit ${summary} from the site`,
        tree: built.sha,
        parents: [headSha],
      });

      await call("updateRef", { sha: commit.sha });

      setMedia(new Map());
      setStatus({
        kind: "ok",
        message: "Published. Vercel will rebuild in about a minute.",
      });
    } catch (error) {
      if (error.unauthenticated) {
        setAuthenticated(false);
        setEditing(false);
        setStatus({ kind: "error", message: "Signed out — please sign in again." });
      } else {
        setStatus({ kind: "error", message: `Publish failed: ${error.message}` });
      }
    } finally {
      setBusy(false);
    }
  }, [busy, changedFiles, content, dirty, media]);

  const discard = useCallback(() => {
    setContent(initial());
    setMedia(new Map());
    setStatus({ kind: "ok", message: "Changes discarded." });
  }, []);

  const logout = useCallback(async () => {
    await endSession();
    setAuthenticated(false);
    setEditing(false);
  }, []);

  const value = useMemo(
    () => ({
      content,
      authenticated,
      editing,
      setEditing,
      dirty,
      busy,
      status,
      setStatus,
      update,
      listOp,
      addEntry,
      addMedia,
      resolve,
      publish,
      discard,
      logout,
    }),
    [
      content,
      authenticated,
      editing,
      dirty,
      busy,
      status,
      update,
      listOp,
      addEntry,
      addMedia,
      resolve,
      publish,
      discard,
      logout,
    ]
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
};

export const useEditor = () => {
  const value = useContext(EditorContext);
  if (!value) throw new Error("useEditor used outside EditorProvider");
  return value;
};

/** The page always renders the draft, so there is only ever one path
 *  through the components whether signed in or not. */
export const useContent = () => useEditor().content;

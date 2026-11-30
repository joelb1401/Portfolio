import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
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
  // What is in the repo as far as this session knows: the files as
  // loaded, and then whatever was last published over them. Changes
  // are measured against it, so publishing settles the page rather
  // than leaving it looking permanently unsaved.
  const [baseline, setBaseline] = useState(initial);
  const [authenticated, setAuthenticated] = useState(false);
  const [editing, setEditing] = useState(false);
  // Every file uploaded this session: repo path -> { base64, url },
  // the url an object URL so the page can show it before it exists.
  // These outlive a publish on purpose — the commit lands at once but
  // the deploy serving the file is a minute behind it, and dropping
  // the preview would blank the picture in between.
  const [media, setMedia] = useState(() => new Map());
  // Which of them are not in the repo yet. Separate from the blobs
  // above because only this should count as unpublished work.
  const [pending, setPending] = useState(() => new Set());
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

  /**
   * Turning edit mode on or off changes how tall the page is — clamped
   * abstracts open into full lists, every entry grows a toolbar — so
   * whatever you were reading slides away under you.
   *
   * The fix is to hold on to a landmark rather than to a scroll offset:
   * note where the topmost thing on screen sits before the switch, and
   * once the new layout has settled, shift the page by however far
   * that same element has moved. The scroll position changes; the view
   * does not.
   */
  const anchor = useRef(null);

  const toggleEditing = useCallback((next) => {
    const landmarks = document.querySelectorAll(
      ".masthead, .abstract, .arbor, .section, .entry"
    );

    anchor.current = null;
    for (const node of landmarks) {
      const rect = node.getBoundingClientRect();
      // The first one not yet scrolled past is the one being read.
      if (rect.bottom > 0) {
        anchor.current = { node, top: rect.top };
        break;
      }
    }

    setEditing(next);
  }, []);

  // Before the browser paints, so the correction is never seen as a jump.
  useLayoutEffect(() => {
    const held = anchor.current;
    anchor.current = null;
    if (!held || !held.node.isConnected) return;

    const delta = held.node.getBoundingClientRect().top - held.top;
    if (Math.abs(delta) < 1) return;

    // html carries scroll-behavior: smooth, which would animate a
    // correction that is meant to be invisible.
    const root = document.documentElement;
    const behaviour = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollBy(0, delta);
    root.style.scrollBehavior = behaviour;
  }, [editing]);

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

    setMedia((current) => new Map(current).set(path, { base64, url: URL.createObjectURL(file) }));
    setPending((current) => new Set(current).add(path));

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

  const dirty = changedFiles.length > 0 || pending.size > 0;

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

    // Fixed now, so that anything typed while this runs is still
    // counted as unpublished once it finishes.
    const snapshot = structuredClone(content);
    const uploading = [...pending];

    try {
      const ref = await call("headRef");
      const headSha = ref.object.sha;
      const head = await call("getCommit", { sha: headSha });

      const tree = [];

      for (const key of changedFiles) {
        const blob = await call("createBlob", {
          content: serialise(snapshot[key]),
          encoding: "utf-8",
        });
        tree.push({ path: FILES[key], mode: "100644", type: "blob", sha: blob.sha });
      }

      for (const path of uploading) {
        const blob = await call("createBlob", {
          content: media.get(path).base64,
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
        uploading.length && `${uploading.length} file(s)`,
      ]
        .filter(Boolean)
        .join(" and ");

      const commit = await call("createCommit", {
        message: `Edit ${summary} from the site`,
        tree: built.sha,
        parents: [headSha],
      });

      await call("updateRef", { sha: commit.sha });

      // What was just sent is now what the repo holds, so nothing of
      // it counts as unpublished any longer. The blobs stay for the
      // preview; only their pending marks are cleared.
      setBaseline(snapshot);
      setPending((current) => {
        const next = new Set(current);
        uploading.forEach((path) => next.delete(path));
        return next;
      });
      setStatus({
        kind: "ok",
        message: "Published. Vercel will rebuild in about a minute.",
      });
    } catch (error) {
      if (error.unauthenticated) {
        setAuthenticated(false);
        toggleEditing(false);
        setStatus({ kind: "error", message: "Signed out — please sign in again." });
      } else {
        setStatus({ kind: "error", message: `Publish failed: ${error.message}` });
      }
    } finally {
      setBusy(false);
    }
  }, [busy, changedFiles, content, dirty, media, pending, toggleEditing]);

  const discard = useCallback(() => {
    setContent(structuredClone(baseline));
    // Only the uploads that never made it to the repo are thrown
    // away; ones already published are still being shown from here.
    setMedia((current) => {
      const next = new Map(current);
      pending.forEach((path) => {
        const file = next.get(path);
        if (file) URL.revokeObjectURL(file.url);
        next.delete(path);
      });
      return next;
    });
    setPending(new Set());
    setStatus({ kind: "ok", message: "Changes discarded." });
  }, [baseline, pending]);

  const logout = useCallback(async () => {
    await endSession();
    setAuthenticated(false);
    toggleEditing(false);
  }, [toggleEditing]);

  const value = useMemo(
    () => ({
      content,
      authenticated,
      editing,
      setEditing: toggleEditing,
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
      toggleEditing,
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

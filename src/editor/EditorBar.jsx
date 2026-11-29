import React, { useEffect } from "react";

import { useEditor } from "./EditorContext";

/**
 * Signed out this is one quiet line at the foot of the page. Signed in
 * it becomes the bar that carries the editing controls, because once
 * you are editing it needs to stay reachable wherever you have
 * scrolled to.
 */
const EditorBar = () => {
  const {
    authenticated,
    editing,
    setEditing,
    dirty,
    busy,
    status,
    setStatus,
    publish,
    discard,
    logout,
  } = useEditor();

  // A success notice has said its piece after a few seconds; an error
  // stays until something replaces it.
  useEffect(() => {
    if (status?.kind !== "ok") return undefined;
    const timer = window.setTimeout(() => setStatus(null), 4000);
    return () => window.clearTimeout(timer);
  }, [status, setStatus]);

  // Leaving with unpublished edits should take a deliberate click.
  useEffect(() => {
    if (!dirty) return undefined;

    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!authenticated) {
    return (
      <div className="ed-signin">
        {status && <p className={`ed-status ed-status--${status.kind}`}>{status.message}</p>}
        <a className="ed-signin__link" href="/api/auth/login">
          Sign in to edit
        </a>
      </div>
    );
  }

  return (
    <div className="ed-bar" role="region" aria-label="Editing">
      <label className="ed-bar__toggle">
        <input
          type="checkbox"
          checked={editing}
          onChange={(event) => setEditing(event.target.checked)}
        />
        Edit mode
      </label>

      <span className={`ed-bar__state${dirty ? " is-dirty" : ""}`}>
        {dirty ? "Unpublished changes" : "No changes"}
      </span>

      {status && (
        <span className={`ed-status ed-status--${status.kind}`}>{status.message}</span>
      )}

      <span className="ed-bar__actions">
        <button type="button" className="ed-mini" onClick={discard} disabled={!dirty || busy}>
          Discard
        </button>
        <button
          type="button"
          className="ed-mini ed-mini--primary"
          onClick={publish}
          disabled={!dirty || busy}
        >
          {busy ? "Publishing…" : "Publish"}
        </button>
        <button type="button" className="ed-mini" onClick={logout} disabled={busy}>
          Sign out
        </button>
      </span>
    </div>
  );
};

export default EditorBar;

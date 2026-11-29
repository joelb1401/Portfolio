import React from "react";

import { useEditor } from "./EditorContext";

/**
 * The structural controls for one member of a list. Text is edited
 * where it sits, but moving, copying and removing an entry has nowhere
 * to live in the prose, so it gets a small toolbar that appears on the
 * entry when signed in.
 */
export const EntryControls = ({ path, index, length, label = "entry" }) => {
  const { editing, listOp } = useEditor();
  if (!editing) return null;

  const act = (kind) => () => listOp(path, index, kind);

  return (
    <div className="ed-controls" role="group" aria-label={`Edit this ${label}`}>
      <button type="button" onClick={act("up")} disabled={index === 0} title="Move up">
        ↑
      </button>
      <button
        type="button"
        onClick={act("down")}
        disabled={index === length - 1}
        title="Move down"
      >
        ↓
      </button>
      <button type="button" onClick={act("duplicate")} title={`Duplicate this ${label}`}>
        Duplicate
      </button>
      <button
        type="button"
        className="ed-controls__danger"
        onClick={() => {
          if (window.confirm(`Delete this ${label}? It is only removed for good when you publish.`)) {
            listOp(path, index, "delete");
          }
        }}
        title={`Delete this ${label}`}
      >
        Delete
      </button>
    </div>
  );
};

/** The button that appends a fresh member to a list. */
export const AddEntry = ({ path, blank, label = "entry" }) => {
  const { editing, addEntry } = useEditor();
  if (!editing) return null;

  return (
    <button type="button" className="ed-add" onClick={() => addEntry(path, blank)}>
      + Add {label}
    </button>
  );
};

export default EntryControls;

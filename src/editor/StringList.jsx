import React from "react";

import Editable from "./Editable";
import { EntryControls, AddEntry } from "./EntryControls";
import { useEditor } from "./EditorContext";

/**
 * A list whose members are plain strings — an entry's bullets, or a
 * research entry's keywords. Out of edit mode the caller renders them
 * itself; this is only the editing form.
 */
const StringList = ({ path, items = [], label = "line", blank = "New line" }) => {
  const { editing, update } = useEditor();
  if (!editing) return null;

  return (
    <div className="ed-list">
      {items.map((item, index) => (
        <div className="ed-list__row" key={index}>
          <EntryControls path={path} index={index} length={items.length} label={label} />
          <Editable
            as="p"
            multiline
            className="entry__text"
            value={item}
            onChange={(value) => update([...path, index], value)}
            placeholder={label}
          />
        </div>
      ))}
      <AddEntry path={path} blank={blank} label={label} />
    </div>
  );
};

export default StringList;

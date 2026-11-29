import React from "react";

import { useEditor } from "./EditorContext";

/**
 * The ruled name-and-grade tables, in editing form: subjects against
 * grades, or modules against marks. Rows carry their own add and
 * remove, since a table row has no room for the full entry toolbar.
 */
const PairList = ({
  path,
  items = [],
  label,
  nameLabel = "Name",
  valueLabel = "Grade",
}) => {
  const { editing, update } = useEditor();
  if (!editing) return null;

  const write = (next) => update(path, next);
  const edit = (index, patch) =>
    write(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <div className="ed-pairs">
      {label && <span className="field-label">{label}</span>}

      {items.map((item, index) => (
        <div className="ed-pairs__row" key={index}>
          <input
            className="ed-input"
            value={item.name ?? ""}
            placeholder={nameLabel}
            onChange={(event) => edit(index, { name: event.target.value })}
          />
          <input
            className="ed-input ed-input--grade"
            value={item.grade ?? ""}
            placeholder={valueLabel}
            onChange={(event) => edit(index, { grade: event.target.value })}
          />
          <button
            type="button"
            className="ed-mini ed-mini--danger"
            onClick={() => write(items.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}

      <button
        type="button"
        className="ed-add"
        onClick={() => write([...items, { name: "", grade: "" }])}
      >
        + Add row
      </button>
    </div>
  );
};

export default PairList;

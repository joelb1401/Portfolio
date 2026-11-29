import React, { useRef } from "react";

import { useEditor } from "./EditorContext";

/**
 * A field that becomes editable in place when signed in.
 *
 * The value is only read back on blur, never on every keystroke. That
 * is deliberate: committing on input would re-render the node while the
 * caret is inside it, and the caret would jump to the end on every
 * letter. Because nothing in state changes while typing, React leaves
 * the node alone and the browser keeps the caret where it belongs.
 */
const Editable = ({
  value,
  onChange,
  as: Tag = "span",
  className = "",
  multiline = false,
  placeholder = "Empty",
}) => {
  const { editing } = useEditor();
  const ref = useRef(null);

  if (!editing) {
    return value ? <Tag className={className}>{value}</Tag> : null;
  }

  const commit = () => {
    const text = ref.current?.innerText ?? "";
    // innerText gives a trailing newline for a block element that ends
    // in a line break; it is never meant as content here.
    const cleaned = multiline ? text.replace(/\n+$/, "") : text.replace(/\s*\n\s*/g, " ");
    if (cleaned !== value) onChange(cleaned);
  };

  return (
    <Tag
      ref={ref}
      className={`${className} ed-field${value ? "" : " ed-field--empty"}`.trim()}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      role="textbox"
      tabIndex={0}
      data-placeholder={placeholder}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.blur();
          return;
        }
        // A one-line field should not grow a second line.
        if (event.key === "Enter" && !multiline) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onPaste={(event) => {
        // Paste as text, or the page inherits the clipboard's markup.
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain");
        document.execCommand("insertText", false, multiline ? text : text.replace(/\s*\n\s*/g, " "));
      }}
    >
      {value}
    </Tag>
  );
};

export default Editable;

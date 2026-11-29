import React, { useRef } from "react";

import { useEditor } from "./EditorContext";

/**
 * The buttons under a research entry, and what each one does.
 *
 * A button is either a PDF opened in the reader or a link opened in a
 * new tab, and this is where that is chosen. The label is free text in
 * both cases, so an entry can offer "arXiv preprint" or "Code on
 * GitHub" beside "Read the report".
 */
const DocumentsEditor = ({ path, documents = [] }) => {
  const { editing, update, addMedia, setStatus } = useEditor();
  const pickers = useRef({});

  if (!editing) return null;

  const write = (next) => update(path, next);

  const edit = (index, patch) =>
    write(documents.map((doc, i) => (i === index ? { ...doc, ...patch } : doc)));

  const setKind = (index, kind) => {
    const doc = documents[index];
    // Keep the label, drop whatever belonged to the other kind, so a
    // switched button never keeps a stale file or href behind it.
    write(
      documents.map((item, i) =>
        i !== index
          ? item
          : kind === "link"
            ? { label: doc.label ?? "", href: doc.href ?? "" }
            : { label: doc.label ?? "", title: doc.title ?? doc.label ?? "", file: doc.file ?? "" }
      )
    );
  };

  const choose = (index) => async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf") {
      setStatus({ kind: "error", message: "Document buttons take a PDF." });
      return;
    }

    edit(index, { file: await addMedia(file) });
  };

  return (
    <div className="ed-docs">
      <span className="field-label">Buttons</span>

      {documents.map((doc, index) => {
        const isLink = Boolean(doc.href) || doc.file === undefined;

        return (
          <div className="ed-docs__row" key={index}>
            <input
              className="ed-input"
              value={doc.label ?? ""}
              placeholder="Button text"
              onChange={(event) => edit(index, { label: event.target.value })}
            />

            <select
              className="ed-input ed-input--kind"
              value={isLink ? "link" : "pdf"}
              onChange={(event) => setKind(index, event.target.value)}
            >
              <option value="pdf">PDF</option>
              <option value="link">Link</option>
            </select>

            {isLink ? (
              <input
                className="ed-input"
                value={doc.href ?? ""}
                placeholder="https://…"
                onChange={(event) => edit(index, { href: event.target.value })}
              />
            ) : (
              <span className="ed-docs__file">
                <span className="ed-docs__name">
                  {doc.file ? doc.file.replace("/media/", "") : "No file yet"}
                </span>
                <button
                  type="button"
                  className="ed-mini"
                  onClick={() => pickers.current[index]?.click()}
                >
                  {doc.file ? "Replace" : "Upload"}
                </button>
                <input
                  ref={(node) => {
                    pickers.current[index] = node;
                  }}
                  type="file"
                  accept="application/pdf"
                  hidden
                  onChange={choose(index)}
                />
              </span>
            )}

            <button
              type="button"
              className="ed-mini ed-mini--danger"
              onClick={() => write(documents.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        );
      })}

      <button
        type="button"
        className="ed-add"
        onClick={() => write([...documents, { label: "New button", href: "" }])}
      >
        + Add button
      </button>
    </div>
  );
};

export default DocumentsEditor;

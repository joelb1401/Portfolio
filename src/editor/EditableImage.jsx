import React, { useEffect, useRef, useState } from "react";

import { useEditor } from "./EditorContext";

/**
 * A picture that can be swapped for an uploaded one, or given one it
 * never had. Out of edit mode it is an ordinary <img>, or nothing at
 * all where there is no file — a gap reads better than a broken-image
 * icon. In edit mode there is always a control, because an entry added
 * from scratch starts with no picture and needs a way to gain one.
 */
const EditableImage = ({ src, alt = "", onChange, className = "", ...rest }) => {
  const { editing, addMedia, resolve, setStatus } = useEditor();
  const input = useRef(null);
  const [broken, setBroken] = useState(false);

  // A path that changed is worth trying again — the last one failing
  // says nothing about this one.
  useEffect(() => setBroken(false), [src]);

  const missing = !src || broken;

  if (!editing) {
    if (missing) return null;
    return (
      <img
        className={className}
        src={resolve(src)}
        alt={alt}
        onError={() => setBroken(true)}
        {...rest}
      />
    );
  }

  const choose = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatus({ kind: "error", message: "That is not an image." });
      return;
    }

    onChange(await addMedia(file));
  };

  return (
    <span className="ed-image">
      {missing ? (
        <span className="ed-image__empty">No image</span>
      ) : (
        <img
          className={className}
          src={resolve(src)}
          alt={alt}
          onError={() => setBroken(true)}
          {...rest}
        />
      )}

      <button
        type="button"
        className="ed-image__swap"
        onClick={() => input.current?.click()}
      >
        {missing ? "Add image" : "Replace"}
      </button>

      <input ref={input} type="file" accept="image/*" hidden onChange={choose} />
    </span>
  );
};

export default EditableImage;

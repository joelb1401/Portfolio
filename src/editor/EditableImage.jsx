import React, { useEffect, useRef, useState } from "react";

import { useEditor } from "./EditorContext";

/**
 * A picture that can be swapped for an uploaded one. Out of edit mode
 * it is an ordinary <img>; in it, clicking opens a file picker and the
 * chosen file shows immediately, from an object URL, long before it is
 * committed to the repo.
 */
const EditableImage = ({ src, alt = "", onChange, className = "", ...rest }) => {
  const { editing, addMedia, resolve, setStatus } = useEditor();
  const input = useRef(null);
  const [broken, setBroken] = useState(false);

  // A path that changed is worth trying again — the last one failing
  // says nothing about this one.
  useEffect(() => setBroken(false), [src]);

  // A file that is not there yet should leave a gap, not a broken-image
  // icon. In edit mode it still shows, so there is something to click.
  if (!src || (broken && !editing)) return null;

  const image = (
    <img
      className={className}
      src={resolve(src)}
      alt={alt}
      onError={() => setBroken(true)}
      {...rest}
    />
  );
  if (!editing) return image;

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
      {image}
      <button
        type="button"
        className="ed-image__swap"
        onClick={() => input.current?.click()}
      >
        Replace
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={choose}
      />
    </span>
  );
};

export default EditableImage;

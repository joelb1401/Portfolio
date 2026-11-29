import React from "react";

import EditableImage from "../editor/EditableImage";
import { useContent, useEditor } from "../editor/EditorContext";

/**
 * The photograph. It is laid out twice over, by CSS alone, so there is
 * only ever one of it in the DOM: in the flow above the abstract by
 * default, and lifted out to sit fixed beside the text once the
 * viewport is wide enough to clear the page's right edge.
 */
const Headshot = () => {
  const { site } = useContent();
  const { update } = useEditor();

  return (
    <figure className="headshot">
      {/* Above the fold and never lazy: it should be decoded by the
          time the masthead paints, not after. */}
      <EditableImage
        className="headshot__img"
        src={site.headshot.src}
        alt={site.headshot.alt}
        fetchpriority="high"
        onChange={(path) => update(["site", "headshot", "src"], path)}
      />
    </figure>
  );
};

export default Headshot;

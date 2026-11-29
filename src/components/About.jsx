import React from "react";

import Reveal from "./Reveal";
import richText from "../content/richText.jsx";
import Editable from "../editor/Editable";
import { EntryControls, AddEntry } from "../editor/EntryControls";
import { useContent, useEditor } from "../editor/EditorContext";

const BLANK = "A new paragraph.";

/**
 * The abstract runs untitled straight under the masthead rule, flush
 * with the name rather than indented into the text column, so it reads
 * as the opening of the paper rather than as its first section.
 *
 * Phrases that the page goes on to cover are linked to the entry that
 * covers them, so the abstract works as a contents page as well. Those
 * links are stored as markdown, and editing shows that markdown as it
 * is written — there is nowhere in a rendered link to type a new
 * destination, so the source is what gets edited.
 */
const About = () => {
  const { site } = useContent();
  const { editing, update } = useEditor();

  return (
    <Reveal as="section" className="abstract" id="about">
      {site.abstract.map((paragraph, index) => (
        <div className="abstract__para" key={index}>
          <EntryControls
            path={["site", "abstract"]}
            index={index}
            length={site.abstract.length}
            label="paragraph"
          />

          {editing ? (
            <Editable
              as="p"
              multiline
              className="abstract__source"
              value={paragraph}
              onChange={(value) => update(["site", "abstract", index], value)}
            />
          ) : (
            <p>{richText(paragraph, `abstract-${index}`)}</p>
          )}
        </div>
      ))}

      <AddEntry path={["site", "abstract"]} blank={BLANK} label="paragraph" />
    </Reveal>
  );
};

export default About;

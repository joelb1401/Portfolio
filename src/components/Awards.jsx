import React from "react";

import Reveal from "./Reveal";
import Section from "./Section";
import Editable from "../editor/Editable";
import EditableImage from "../editor/EditableImage";
import { EntryControls, AddEntry } from "../editor/EntryControls";
import { useContent, useEditor } from "../editor/EditorContext";

const PATH = ["awards"];
const BLANK = {
  name: "New award",
  institution: "Institution",
  icon: "",
  date: "",
  description: "",
};

/**
 * Prizes and awards, laid out like the entries either side of them: the
 * giving institution's logo and the date in the margin, the award
 * itself in the text column.
 */
const Awards = () => {
  const { awards } = useContent();
  const { editing, update } = useEditor();
  const field = (index, key) => (value) => update([...PATH, index, key], value);

  return (
    <Section id="awards">
      {/* Keyed by position, not by name: two entries may legitimately
          read the same after a duplicate, and identical keys would
          collapse them. */}
      {awards.map((award, index) => (
        <Reveal key={index} className="entry row" delay={Math.min(index, 3) * 60}>
          <div className="entry__aside">
            {(award.icon || editing) && (
              <EditableImage
                className="entry__logo"
                src={award.icon}
                alt=""
                width="36"
                height="36"
                loading="lazy"
                decoding="async"
                onChange={field(index, "icon")}
              />
            )}
            <Editable
              className="entry__date"
              value={award.date}
              onChange={field(index, "date")}
              placeholder="Date"
            />
          </div>

          <div className="entry__body">
            <EntryControls path={PATH} index={index} length={awards.length} label="award" />

            <Editable
              as="h3"
              className="entry__title"
              value={award.name}
              onChange={field(index, "name")}
              placeholder="Award"
            />
            <Editable
              as="p"
              className="entry__meta"
              value={award.institution}
              onChange={field(index, "institution")}
              placeholder="Institution"
            />
            <Editable
              as="p"
              multiline
              className="entry__text"
              value={award.description}
              onChange={field(index, "description")}
              placeholder="Citation"
            />
          </div>
        </Reveal>
      ))}

      <AddEntry path={PATH} blank={BLANK} label="award" />
    </Section>
  );
};

export default Awards;

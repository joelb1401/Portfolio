import React from "react";

import Flag, { drawnFlags } from "./Flag";
import Reveal from "./Reveal";
import Section from "./Section";
import Editable from "../editor/Editable";
import EditableImage from "../editor/EditableImage";
import { EntryControls, AddEntry } from "../editor/EntryControls";
import { useContent, useEditor } from "../editor/EditorContext";

const PATH = ["powerlifting"];
const BLANK = { competition: "New competition", result: "Result", date: "", icon: "" };

const Powerlifting = () => {
  const { powerlifting } = useContent();
  const { editing, update } = useEditor();
  const field = (index, key) => (value) => update([...PATH, index, key], value);

  return (
    <Section id="powerlifting">
      {powerlifting.map((meet, index) => (
        <Reveal key={index} className="entry row" delay={Math.min(index, 3) * 60}>
          <div className="entry__aside">
            {meet.icon || editing ? (
              <EditableImage
                className="entry__logo"
                src={meet.icon}
                alt=""
                loading="lazy"
                decoding="async"
                onChange={field(index, "icon")}
              />
            ) : (
              drawnFlags.has(meet.flag) && <Flag of={meet.flag} title={meet.competition} />
            )}
            <Editable
              className="entry__date"
              value={meet.date}
              onChange={field(index, "date")}
              placeholder="Date"
            />
          </div>

          <div className="entry__body">
            <EntryControls
              path={PATH}
              index={index}
              length={powerlifting.length}
              label="competition"
            />

            <Editable
              as="h3"
              className="entry__title"
              value={meet.competition}
              onChange={field(index, "competition")}
              placeholder="Competition"
            />
            <Editable
              as="p"
              multiline
              className="entry__meta"
              value={meet.result}
              onChange={field(index, "result")}
              placeholder="Result"
            />
          </div>
        </Reveal>
      ))}

      <AddEntry path={PATH} blank={BLANK} label="competition" />
    </Section>
  );
};

export default Powerlifting;

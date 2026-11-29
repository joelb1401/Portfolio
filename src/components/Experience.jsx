import React from "react";

import Reveal from "./Reveal";
import Section from "./Section";
import Editable from "../editor/Editable";
import EditableImage from "../editor/EditableImage";
import StringList from "../editor/StringList";
import { EntryControls, AddEntry } from "../editor/EntryControls";
import { useContent, useEditor } from "../editor/EditorContext";

const PATH = ["experience"];
const BLANK = {
  title: "New role",
  company_name: "Organisation · Type",
  icon: "",
  date: "",
  points: [],
};

const Experience = () => {
  const { experience: experiences } = useContent();
  const { editing, update } = useEditor();
  const field = (index, key) => (value) => update([...PATH, index, key], value);

  return (
    <Section id="work">
      {experiences.map((experience, index) => (
        <Reveal key={index} className="entry row" delay={Math.min(index, 3) * 60}>
          <div className="entry__aside">
            {(experience.icon || editing) && (
              <EditableImage
                className="entry__logo"
                src={experience.icon}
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
              value={experience.date}
              onChange={field(index, "date")}
              placeholder="Date"
            />
          </div>

          <div className="entry__body">
            <EntryControls path={PATH} index={index} length={experiences.length} label="role" />

            <h3 className="entry__title">
              {editing ? (
                <Editable
                  value={experience.title}
                  onChange={field(index, "title")}
                  placeholder="Role"
                />
              ) : experience.href ? (
                <a className="entry__jump" href={experience.href}>
                  {experience.title}
                </a>
              ) : (
                experience.title
              )}
            </h3>

            <Editable
              as="p"
              className="entry__meta"
              value={experience.company_name}
              onChange={field(index, "company_name")}
              placeholder="Organisation"
            />

            {editing ? (
              <StringList
                path={[...PATH, index, "points"]}
                items={experience.points ?? []}
                label="bullet"
                blank="New point"
              />
            ) : (
              experience.points?.length > 0 && (
                <ul className="entry__points">
                  {experience.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )
            )}
          </div>
        </Reveal>
      ))}

      <AddEntry path={PATH} blank={BLANK} label="role" />
    </Section>
  );
};

export default Experience;

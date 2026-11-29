import React from "react";

import Grades from "./Grades";
import Reveal from "./Reveal";
import Section from "./Section";
import StudyYear from "./StudyYear";
import Editable from "../editor/Editable";
import EditableImage from "../editor/EditableImage";
import PairList from "../editor/PairList";
import StringList from "../editor/StringList";
import { EntryControls, AddEntry } from "../editor/EntryControls";
import { useContent, useEditor } from "../editor/EditorContext";

const PATH = ["education"];
const BLANK = {
  school: "New institution",
  type: "university",
  course: "Course",
  grades: "",
  icon: "",
  date: "",
};

const gradesLabel = (type) => (type === "university" ? "Notable modules" : "Subjects");

// A course with no grade yet must not be left with a dangling separator.
const metaLine = (item) => [item.course, item.grades].filter(Boolean).join(" · ");

const Education = () => {
  const { education } = useContent();
  const { editing, update } = useEditor();
  const field = (index, key) => (value) => update([...PATH, index, key], value);

  return (
    <Section id="education">
      {education.map((item, index) => (
        <Reveal
          key={index}
          id={item.id}
          className="entry row"
          delay={Math.min(index, 3) * 60}
        >
          <div className="entry__aside">
            {(item.icon || editing) && (
              <EditableImage
                className="entry__logo"
                src={item.icon}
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
              value={item.date}
              onChange={field(index, "date")}
              placeholder="Dates"
            />
          </div>

          <div className="entry__body">
            <EntryControls
              path={PATH}
              index={index}
              length={education.length}
              label="institution"
            />

            <Editable
              as="h3"
              className="entry__title"
              value={item.school}
              onChange={field(index, "school")}
              placeholder="Institution"
            />

            {editing ? (
              <>
                <Editable
                  as="p"
                  className="entry__meta"
                  value={item.course}
                  onChange={field(index, "course")}
                  placeholder="Course"
                />
                <Editable
                  as="p"
                  className="entry__meta"
                  value={item.grades}
                  onChange={field(index, "grades")}
                  placeholder="Result"
                />
              </>
            ) : (
              metaLine(item) && <p className="entry__meta">{metaLine(item)}</p>
            )}

            {editing ? (
              <StringList
                path={[...PATH, index, "points"]}
                items={item.points ?? []}
                label="bullet"
                blank="New point"
              />
            ) : (
              item.points?.length > 0 && (
                <ul className="entry__points">
                  {item.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )
            )}

            {editing ? (
              <PairList
                path={[...PATH, index, "subjects"]}
                items={item.subjects ?? []}
                label={gradesLabel(item.type)}
                nameLabel="Subject"
                valueLabel="Grade"
              />
            ) : (
              <Grades label={gradesLabel(item.type)} items={item.subjects} />
            )}

            {(item.years?.length > 0 || editing) && (
              <div className="years">
                {(item.years ?? []).map((year, yearIndex) => (
                  <StudyYear
                    key={yearIndex}
                    path={[...PATH, index, "years", yearIndex]}
                    listPath={[...PATH, index, "years"]}
                    index={yearIndex}
                    length={item.years.length}
                    gradesLabel={gradesLabel(item.type)}
                    {...year}
                  />
                ))}
                <AddEntry
                  path={[...PATH, index, "years"]}
                  blank={{ name: "New year", average: "", modules: [] }}
                  label="year"
                />
              </div>
            )}
          </div>
        </Reveal>
      ))}

      <AddEntry path={PATH} blank={BLANK} label="institution" />
    </Section>
  );
};

export default Education;

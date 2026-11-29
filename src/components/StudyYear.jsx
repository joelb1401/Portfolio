import React from "react";

import Grades from "./Grades";
import Editable from "../editor/Editable";
import PairList from "../editor/PairList";
import { EntryControls } from "../editor/EntryControls";
import { useEditor } from "../editor/EditorContext";

/**
 * One year of a degree: a dissertation set beside that year's notable
 * modules. The two columns only appear when there are two things to put
 * in them — a year with modules alone gets the width to itself rather
 * than an empty half.
 */
const StudyYear = ({
  path,
  listPath,
  index,
  length,
  name,
  average,
  dissertation,
  modules,
  note,
  gradesLabel = "Notable modules",
}) => {
  const { editing, update } = useEditor();
  const field = (key) => (value) => update([...path, key], value);

  const hasModules = modules && modules.length > 0;
  if (!editing && !average && !dissertation && !hasModules && !note) return null;

  const split = Boolean(dissertation) && hasModules;

  return (
    <div className="year">
      {editing && listPath && (
        <EntryControls path={listPath} index={index} length={length} label="year" />
      )}

      <h4 className="year__title">
        {editing ? (
          <>
            <Editable value={name} onChange={field("name")} placeholder="Year" />
            <Editable
              className="year__average"
              value={average}
              onChange={field("average")}
              placeholder="Average"
            />
          </>
        ) : (
          <>
            {name}
            {average && <span className="year__average">{average} average</span>}
          </>
        )}
      </h4>

      {editing ? (
        <PairList
          path={[...path, "modules"]}
          items={modules ?? []}
          label={gradesLabel}
          nameLabel="Module"
          valueLabel="Mark"
        />
      ) : (
        (dissertation || hasModules) && (
          <div className={`year__cols${split ? " year__cols--split" : ""}`}>
            {dissertation && (
              <div className="year__dissertation">
                <span className="field-label">Dissertation</span>
                <p className="year__dissertation-title">{dissertation.title}</p>
                {dissertation.description && (
                  <p className="year__text">{dissertation.description}</p>
                )}
              </div>
            )}

            <Grades label={gradesLabel} items={modules} />
          </div>
        )
      )}

      {editing ? (
        <Editable
          as="p"
          multiline
          className="year__note"
          value={note}
          onChange={field("note")}
          placeholder="Note under the year"
        />
      ) : (
        note && <p className="year__note">{note}</p>
      )}
    </div>
  );
};

export default StudyYear;

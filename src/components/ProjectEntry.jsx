import React from "react";

import Collapsible from "./Collapsible";
import DocumentButtons from "./DocumentButtons";
import Reveal from "./Reveal";
import Editable from "../editor/Editable";
import EditableImage from "../editor/EditableImage";
import DocumentsEditor from "../editor/DocumentsEditor";
import StringList from "../editor/StringList";
import { EntryControls } from "../editor/EntryControls";
import { useEditor } from "../editor/EditorContext";

const formatLink = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * A numbered subsection with its thumbnail set as a margin figure.
 * Everything but the name is optional: an entry with no figure, no
 * keywords, no link or no documents simply doesn't lay them out.
 */
const ProjectEntry = ({
  id,
  index,
  length,
  number,
  name,
  meta,
  description,
  tags,
  image,
  source_code_link,
  documents,
  delay = 0,
}) => {
  const { editing, update } = useEditor();
  const path = ["research", index];
  const field = (key) => (value) => update([...path, key], value);

  // An abstract runs to several paragraphs; a project blurb is one.
  const paragraphs = Array.isArray(description) ? description : [description];

  return (
    <Reveal className="entry row" delay={delay} id={id}>
      {/* Always present, so the body keeps the text column even when
          there is nothing to put in the margin. */}
      <div className="entry__aside">
        {(image || editing) && (
          <figure className="entry__figure">
            <EditableImage
              src={image}
              alt={name}
              loading="lazy"
              decoding="async"
              onChange={field("image")}
            />
          </figure>
        )}
      </div>

      <div className="entry__body">
        <EntryControls path={["research"]} index={index} length={length} label="research entry" />

        <h3 className="entry__title">
          <span className="entry__num">{number}</span>
          {editing ? (
            <Editable value={name} onChange={field("name")} placeholder="Title" />
          ) : (
            name
          )}
        </h3>

        <Editable
          as="p"
          multiline
          className="entry__meta"
          value={meta}
          onChange={field("meta")}
          placeholder="Supervisor, institution, date"
        />

        {editing ? (
          <StringList
            path={[...path, "description"]}
            items={paragraphs.filter(Boolean)}
            label="paragraph"
            blank="A new paragraph."
          />
        ) : (
          paragraphs.filter(Boolean).length > 0 && (
            <Collapsible>
              {paragraphs.filter(Boolean).map((paragraph) => (
                <p className="entry__text" key={paragraph.slice(0, 40)}>
                  {paragraph}
                </p>
              ))}
            </Collapsible>
          )
        )}

        {editing ? (
          <StringList
            path={[...path, "tags"]}
            items={tags ?? []}
            label="keyword"
            blank="New keyword"
          />
        ) : (
          tags?.length > 0 && <p className="entry__keywords">Keywords: {tags.join(", ")}.</p>
        )}

        <DocumentButtons documents={documents} />
        <DocumentsEditor path={[...path, "documents"]} documents={documents ?? []} />

        {editing ? (
          <Editable
            className="entry__link"
            value={source_code_link}
            onChange={field("source_code_link")}
            placeholder="Link at the foot of the entry"
          />
        ) : (
          source_code_link && (
            <a
              className="entry__link"
              href={source_code_link}
              target="_blank"
              rel="noreferrer"
            >
              {formatLink(source_code_link)}
            </a>
          )
        )}
      </div>
    </Reveal>
  );
};

export default ProjectEntry;

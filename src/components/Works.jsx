import React from "react";

import ProjectEntry from "./ProjectEntry";
import Section from "./Section";
import { sectionNumber } from "../content";
import { AddEntry } from "../editor/EntryControls";
import { useContent } from "../editor/EditorContext";

const BLANK = {
  name: "New research entry",
  meta: "Supervisor, institution, date",
  description: ["What the work was about."],
  tags: [],
  documents: [],
};

const Works = () => {
  const { research } = useContent();

  return (
    <Section id="projects">
      {research.map((project, index) => (
        <ProjectEntry
          key={index}
          index={index}
          length={research.length}
          number={`${sectionNumber("projects")}.${index + 1}`}
          delay={Math.min(index, 3) * 60}
          {...project}
        />
      ))}

      <AddEntry path={["research"]} blank={BLANK} label="research entry" />
    </Section>
  );
};

export default Works;

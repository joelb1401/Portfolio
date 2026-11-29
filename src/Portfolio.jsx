import React from "react";

import KeyboardNav from "./components/KeyboardNav.jsx";
import Menu from "./components/Menu.jsx";
import ReadingProgress from "./components/ReadingProgress.jsx";
import SectionRail from "./components/SectionRail.jsx";
import About from "./components/About.jsx";
import Awards from "./components/Awards.jsx";
import Arbor from "./components/Arbor.jsx";
import BackToTop from "./components/BackToTop.jsx";
import Education from "./components/Education.jsx";
import Experience from "./components/Experience.jsx";
import Headshot from "./components/Headshot.jsx";
import Powerlifting from "./components/Powerlifting.jsx";
import Works from "./components/Works.jsx";
import Editable from "./editor/Editable";
import EditorBar from "./editor/EditorBar";
import { useContent, useEditor } from "./editor/EditorContext";

const Portfolio = () => {
  const { site } = useContent();
  const { update } = useEditor();

  return (
    <>
      <ReadingProgress />
      <SectionRail />
      <Menu />

      <main className="page">
        <header className="masthead" id="home">
          <Editable as="h1" className="masthead__name" value={site.masthead.name}
            onChange={(v) => update(["site", "masthead", "name"], v)} />
          <Editable as="p" multiline className="masthead__subtitle" value={site.masthead.subtitle}
            onChange={(v) => update(["site", "masthead", "subtitle"], v)} />
          <hr className="rule" />
        </header>

        <Headshot />
        <About />
        <Arbor />
        <Education />
        <Works />
        <Awards />
        <Experience />
        <Powerlifting />

        <BackToTop />
        <EditorBar />
      </main>

      <KeyboardNav />
    </>
  );
};

export default Portfolio;

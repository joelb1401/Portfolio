import React, { useEffect, useRef, useState } from "react";

import { navLinks } from "../content";
import scrollToTop from "./scrollToTop";

/** Breathing room between the open rail and the first line of text. */
const CLEARANCE = 16;

/**
 * A fixed index in the left margin. The tick beside the section you are
 * reading lengthens, and the titles open when the rail is hovered, so
 * the collapsed state costs almost no width. Replaces the menu button
 * once the margin is wide enough to hold it (see .rail in index.css).
 */
const SectionRail = () => {
  const [active, setActive] = useState(navLinks[0].id);
  const [open, setOpen] = useState(false);
  const railRef = useRef(null);

  /**
   * Hold the titles open wherever the margin is wide enough to take
   * them, and fall back to opening on hover where it is not.
   *
   * Both halves of that are measured rather than assumed. How much
   * room there is does not rise steadily with the window — the band
   * the photo sits in pushes the text leftward over one stretch of
   * widths — and how much the rail needs depends on the section
   * names, which are editable. A breakpoint could only guess at
   * either; asking the layout is exact.
   */
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;

    const fits = () => {
      // Below its own breakpoint the rail is not laid out at all.
      if (window.getComputedStyle(rail).display === "none") return false;

      const page = document.querySelector(".page");
      if (!page) return false;

      // Width with the titles out, taken without letting it paint —
      // the class the measurement uses has the transition off, so the
      // value read is where the open rail would settle, not where an
      // animation happens to be.
      rail.classList.add("is-measuring");
      const needed = rail.getBoundingClientRect().width;
      rail.classList.remove("is-measuring");

      const text =
        page.getBoundingClientRect().left +
        parseFloat(window.getComputedStyle(page).paddingLeft);

      return needed + CLEARANCE <= text;
    };

    const update = () => setOpen(fits());

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;

      // Resting at the top is Home. The abstract begins high enough on
      // the page that it would otherwise claim the mark immediately.
      if (window.scrollY < 2) {
        setActive(navLinks[0].id);
        return;
      }

      // Whichever section has crossed the upper third of the viewport is
      // the one being read.
      const line = window.innerHeight * 0.35;
      let current = navLinks[0].id;

      navLinks.forEach((nav) => {
        const node = document.getElementById(nav.id);
        if (node && node.getBoundingClientRect().top <= line) current = nav.id;
      });

      setActive(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <nav
      ref={railRef}
      className={`rail${open ? " is-open" : ""}`}
      aria-label="Sections"
    >
      <ul>
        {navLinks.map((nav) => (
          <li
            key={nav.id}
            className={`rail__item${active === nav.id ? " is-active" : ""}`}
          >
            <a
              href={`#${nav.id}`}
              aria-current={active === nav.id ? "true" : undefined}
              onClick={nav.id === "home" ? scrollToTop : undefined}
            >
              <span className="rail__tick" aria-hidden="true" />
              <span className="rail__num" aria-hidden="true">
                {nav.number}
              </span>
              <span className="rail__title">{nav.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default SectionRail;

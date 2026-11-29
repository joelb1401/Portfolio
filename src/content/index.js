import site from "./site.json";
import education from "./education.json";
import research from "./research.json";
import awards from "./awards.json";
import experience from "./experience.json";
import powerlifting from "./powerlifting.json";

/**
 * Every word and every picture on the page comes from the JSON beside
 * this file, so the editor has one place to write to and the site keeps
 * reading it at build time — nothing is fetched at runtime.
 *
 * Media is referenced by path into /public/media rather than imported,
 * because an uploaded file is just a committed file: no bundler step
 * stands between adding one and it appearing on the page.
 */
export { site, education, research, awards, experience, powerlifting };

export const navLinks = site.sections;

export const sectionNumber = (id) =>
  navLinks.find((link) => link.id === id)?.number ?? "";

import React from "react";

// [label](href) — the label may itself contain brackets-free parentheses,
// as in "machine learning (deep 2BSDE method)", so only ] closes it.
const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

// Arbor is set in its own face wherever its name appears in prose. Doing
// it here rather than in the stored text keeps the source plain, so the
// editor never shows markup for something that is purely typographic.
const ARBOR = /\bArbor\b/g;

const withArbor = (text, keyBase) => {
  const out = [];
  let last = 0;

  for (const match of text.matchAll(ARBOR)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(
      <span className="arbor-word" key={`${keyBase}-arbor-${match.index}`}>
        {match[0]}
      </span>
    );
    last = match.index + match[0].length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
};

/**
 * The small amount of inline markup the prose needs: links, written as
 * markdown so the stored text stays readable and editable as text, and
 * the Arbor wordmark. Deliberately not a markdown parser — anything it
 * does not recognise is left as the literal characters typed.
 */
export const richText = (text, keyBase = "rt") => {
  const out = [];
  let last = 0;

  for (const match of text.matchAll(LINK)) {
    if (match.index > last) {
      out.push(...withArbor(text.slice(last, match.index), `${keyBase}-${last}`));
    }

    out.push(
      <a className="abstract__link" href={match[2]} key={`${keyBase}-${match.index}`}>
        {match[1]}
      </a>
    );
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    out.push(...withArbor(text.slice(last), `${keyBase}-${last}`));
  }

  return out;
};

export default richText;

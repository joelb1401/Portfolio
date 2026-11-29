# Portfolio — Joel Bassil

A personal academic portfolio, set like a paper: Computer Modern throughout,
numbered sections, an abstract, and figures in the left margin.

Behind it sits a playable **Monty Hall problem** — you reach the portfolio by
picking a door, switching, and giving the right reason for switching.

## Stack

React 18 and Vite, with `react-router-dom` for the two routes and
`pdfjs-dist` behind the reader. Styling is hand-written CSS in a single
`src/index.css`; PostCSS runs autoprefixer and nothing else. Deployed on
Vercel, which rewrites unknown paths to `index.html` so the client router can
pick them up (`vercel.json`).

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
```

`npm run build` writes to `dist/`; `npm run preview` serves that build.

There are no environment variables and no backend — everything is static.

## Layout

```
src/
  App.jsx              the two routes
  Portfolio.jsx        the paper: masthead, abstract, then four sections
  constants/index.js   all page content lives here
  components/
    Game.jsx           the Monty Hall gateway at /
    PdfViewer.jsx      the full-screen reader for the research PDFs
    Section.jsx        a numbered section; numbers come from navLinks
    ...
  assets/
    fonts/             CMU Serif, subset to Latin
    company/           logos for the education and work entries
    research/          the reports, presentations and their cover images
```

| Route | What it is |
| --- | --- |
| `/` | The Monty Hall game. Winning reveals a link to the portfolio. |
| `/portfolio` | The paper. |

## Editing the content

Nearly everything on the page is data in **`src/constants/index.js`** —
education, research, work experience and powerlifting results. The schemas are
documented in comments there, and every field bar the title is optional:
components lay out only what is present, so an entry with no figure or no
dissertation leaves no gap behind it.

`navLinks` at the top of that file is the single source of truth for section
numbers and titles. The menu, the section headings, the rail and the number-key
shortcuts all read from it, so they cannot drift out of step — add a section
there and it is numbered everywhere at once.

## Details worth knowing

- **The abstract is a contents page.** Phrases in it link down to the entry
  that covers them, so `id`s on entries in `constants` are load-bearing.
- **CMU Serif is self-hosted and subset** to Latin, which costs ~72KB across
  the four faces instead of ~770KB. The Arbor band is the one exception: it
  uses its own typefaces, loaded from Google Fonts in `index.html`, so it
  reads as that app bound into the page rather than as part of the paper.
- **The PDF reader renders lazily.** Pages are laid out at their true aspect
  ratio before anything is drawn, so nothing jumps as they arrive, and only
  pages near the viewport are rendered. Zoom is two-stage: the CSS width
  follows the gesture immediately, then the canvas is redrawn at the settled
  scale so type stays sharp.
- **Number keys jump between sections** — `0` for the abstract, then one key
  per numbered section (`KeyboardNav.jsx`).
- **`prefers-reduced-motion` is honoured** by the scroll reveals, the
  collapsible abstracts and the scroll-to-top.

## Credit

Originally built from Adrian Hajdin's
[3D developer portfolio](https://github.com/adrianhajdin/project_3D_developer_portfolio)
tutorial. Nothing of that version survives — the three.js scenes, Tailwind and
EmailJS were all removed when the site was rebuilt as a paper.

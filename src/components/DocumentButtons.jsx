import React, { lazy, Suspense, useCallback, useEffect, useState } from "react";

// pdf.js is heavy and most visitors never open a document, so it only
// arrives when someone actually asks to read one.
const PdfViewer = lazy(() => import("./PdfViewer"));

/**
 * The buttons under an entry. A document is one of two things, and
 * which one it is, is decided by what it carries:
 *
 *   { label, title, file }  a PDF, opened in the reader
 *   { label, href }         a link, opened in a new tab
 *
 * so an entry can offer any mix of the two, named however it likes.
 *
 * Opening a PDF pushes a history entry so a phone's back gesture closes
 * the reader instead of leaving the site. That is done here, in the
 * event handlers, rather than in the reader's effects — an effect that
 * navigates on cleanup fights StrictMode's double invocation and closes
 * the reader the instant it opens.
 */
const DocumentButtons = ({ documents }) => {
  const [open, setOpen] = useState(null);

  const show = (index) => {
    // Carry the router's own state across, or its history bookkeeping
    // is wiped out by this entry.
    window.history.pushState(
      { ...window.history.state, pdfViewer: true },
      ""
    );
    setOpen(index);
  };

  const close = useCallback(() => {
    setOpen(null);
    if (window.history.state?.pdfViewer) window.history.back();
  }, []);

  useEffect(() => {
    if (open === null) return undefined;

    const onPopState = () => setOpen(null);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [open]);

  if (!documents || documents.length === 0) return null;

  return (
    <>
      <p className="documents">
        {documents.map((document, index) =>
          document.href ? (
            <a
              key={`${index}-${document.label}`}
              className="documents__button"
              href={document.href}
              target="_blank"
              rel="noreferrer"
            >
              {document.label}
            </a>
          ) : (
            <button
              key={`${index}-${document.label}`}
              type="button"
              className="documents__button"
              onClick={() => show(index)}
            >
              {document.label}
            </button>
          )
        )}
      </p>

      {open !== null && (
        <Suspense fallback={null}>
          <PdfViewer
            file={documents[open].file}
            title={documents[open].title ?? documents[open].label}
            onClose={close}
          />
        </Suspense>
      )}
    </>
  );
};

export default DocumentButtons;

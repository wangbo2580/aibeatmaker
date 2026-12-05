import { Fragment, type ReactNode } from "react";
import type { PageContent, PageSection } from "@/lib/content";

// Shared renderer for the long copy below a page's first screen. Sections
// render in the array's order from content/<key>.json; the FAQ list hangs off
// the section whose id is "faq" so the owner can move it without touching code.

/** Render the copy's [label](href) markdown links and **bold** as real elements. */
function MdText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          return (
            <a key={i} href={link[2]}>
              {link[1]}
            </a>
          );
        }
        const bold = part.match(/^\*\*([^*]+)\*\*$/);
        if (bold) return <strong key={i}>{bold[1]}</strong>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

export function CopyText({ text }: { text: string }) {
  return <MdText text={text} />;
}

export function SectionBody({ section }: { section: PageSection }) {
  if (!section.body) return null;
  return (
    <p className="sec-body">
      <MdText text={section.body} />
    </p>
  );
}

export function PageBody({ content }: { content: PageContent }): ReactNode {
  return (
    <>
      {content.sections.map((section) => (
        <section key={section.id} id={section.id} className="ss-section" aria-labelledby={`${section.id}-h`}>
          <div className="wrap">
            <h2 id={`${section.id}-h`}>{section.title}</h2>
            <SectionBody section={section} />
            {section.steps ? (
              <div className="stepgrid">
                {section.steps.map((step, i) => (
                  <div key={step.title} className="step">
                    <span className="step-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <h3>{step.title}</h3>
                    <p>
                      <MdText text={step.body} />
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            {section.items ? (
              <div className="pointgrid">
                {section.items.map((item) => (
                  <div key={item.title} className="point">
                    <h3>{item.title}</h3>
                    <p>
                      <MdText text={item.body} />
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            {section.table ? (
              <>
                <div className="tablewrap">
                  <table className="ss-table">
                    {section.table.caption ? <caption>{section.table.caption}</caption> : null}
                    <thead>
                      <tr>
                        {section.table.columns.map((col) => (
                          <th key={col} scope="col">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row.cells.join("|")}>
                          {row.cells.map((cell, ci) => (
                            <td key={ci}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {section.table.lastCheckedAt ? (
                  <p className="table-checked">
                    Checked{" "}
                    <time dateTime={section.table.lastCheckedAt}>{section.table.lastCheckedAt}</time>
                  </p>
                ) : null}
              </>
            ) : null}
            {section.id === "faq" && content.faq ? (
              <div className="faq">
                {content.faq.map((item) => (
                  <details key={item.question} className="faq-item">
                    <summary>{item.question}</summary>
                    <p>
                      <MdText text={item.answer} />
                    </p>
                  </details>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ))}
    </>
  );
}

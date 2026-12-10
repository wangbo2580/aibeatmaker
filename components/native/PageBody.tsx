// The long copy below the first screen, rendered from content/<page>.json in
// the array's order (the owner reorders sections from the Studio; the page
// never places them by id). Each section is a Layout Section: prose reads in
// an 80ch column, a table or figure sits beside it, steps and points spread
// across the container. The FAQ is its own section at the end.
import { Section, Points, Cards, pointColumns } from "@/components/Layout";
import type { PageSection, PageImage, PageTable } from "@/lib/content";
import { RichBody } from "./RichBody";

function Figure({ image }: { image: PageImage }) {
  return (
    <figure className="ss-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
      {image.credit ? (
        <figcaption className="ss-credit">
          {image.credit}
          {image.sourceUrl ? (
            <>
              {" — "}
              <a href={image.sourceUrl} rel="noopener noreferrer">
                source
              </a>
            </>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

function Table({ table }: { table: PageTable }) {
  return (
    <div className="ss-tablewrap">
      <table className="ss-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) =>
                j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="ss-tablenote">
          Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      ) : null}
    </div>
  );
}

/** The page's sections, in content order, plus its FAQ when it has one. */
export function PageBody({ sections, faq, faqTitle = "Questions people ask" }: {
  sections: PageSection[];
  faq?: { question: string; answer: string }[];
  faqTitle?: string;
}) {
  const faqList = faq ?? [];
  return (
    <>
      {sections.map((s) =>
        s.id === "faq" && s.title ? (
          <Section key={s.id} id={s.id} title={s.title} lead={s.body ? <RichBody text={s.body} /> : undefined} band>
            <dl className="ss-faq">
              {(faqList.length
                ? faqList
                : [{ question: faqTitle, answer: "" }]
              ).map((f) => (
                <div key={f.question} className="ss-faq-item">
                  <dt>{f.question}</dt>
                  <dd><RichBody text={f.answer} /></dd>
                </div>
              ))}
            </dl>
          </Section>
        ) : (
          <Section key={s.id} id={s.id} title={s.title} aside={s.image ? <Figure image={s.image} /> : undefined}>
            {s.body ? <p><RichBody text={s.body} /></p> : null}
            {s.steps?.length ? (
              <Points
                ordered
                items={s.steps.map((st) => ({ title: st.title, text: <RichBody text={st.body} /> }))}
              />
            ) : null}
            {s.items?.length ? (
              <Points items={s.items.map((it) => ({ title: it.title, text: <RichBody text={it.body} /> }))} />
            ) : null}
            {s.table ? <Table table={s.table} /> : null}
            {s.video ? (
              <p>
                <a href={s.video.src} className="ss-quietlink">{s.video.title}</a>
              </p>
            ) : null}
          </Section>
        ),
      )}
    </>
  );
}

export { Figure, Table, pointColumns };

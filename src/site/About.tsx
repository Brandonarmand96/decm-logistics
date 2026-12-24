import { ContactLines, type PageProps } from "./Site";
import { Photo } from "./photos";

export function About({ t, to }: PageProps) {
  const c = t.about;
  return (
    <>
      <section className="band gold"><div className="wrap halves end"><h1>{c.title}</h1><p>{c.lede}</p></div></section>
      <section className="band silver">
        <div className="wrap stack-l">
          <Photo name="office" alt={c.office} />
          <h2>{c.how}</h2>
          <div className="steps">{c.steps.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </div>
      </section>
      <section className="band blue" id="contact">
        <div className="wrap halves">
          <div className="stack"><h2>{c.contact}</h2><p>{c.contactText}</p><a className="btn gold" href={to("/quote")}>{t.nav.quote}</a></div>
          <ContactLines />
        </div>
      </section>
    </>
  );
}

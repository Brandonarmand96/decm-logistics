import { useState } from "react";
import type { PageProps } from "./Site";
import { Dock, HeroArt, RouteMap, Signature } from "./art";
import { Photo } from "./photos";

export function Home({ t, to }: PageProps) {
  const c = t.home;
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>{c.title}</h1>
          <p>{c.lede}</p>
        </div>
        <div className="hero-picture"><HeroArt label={c.art} /></div>
      </section>
      <QuickStart t={t} to={to} />
      <section className="band" id="routes">
        <div className="wrap stack-l">
          <h2>{c.routes}</h2>
          <RouteMap label={c.map} sea={c.sea} chad={c.chad} car={c.car} />
          <p className="measure">{c.routesText}</p>
        </div>
      </section>
      <section className="band gold">
        <div className="wrap split">
          <div className="sheets">
            <Sheet title={c.invoice} sub={c.papers} crate={c.crate} total={c.total} sum={c.weight} weights={[410, 395, 620, 580]} />
            <Sheet title={c.packing} sub={c.papers} crate={c.crate} total={c.total} sum={c.weight} weights={[410, 395, 560, 640]} />
          </div>
          <div className="stack">
            <h2>{c.papersTitle}</h2>
            <p>{c.papers1}</p>
            <p>{c.papers2}</p>
            <a className="strong-link" href={to("/services#customs")}>{c.papersLink}</a>
            <small>{c.papersSample}</small>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap halves">
          <Photo name="dock" ratio="4 / 3" alt={c.dock} fallback={<Dock label={c.dock} />} />
          <div>
            <h2>{c.other}</h2>
            <dl className="service-list">
              {c.otherList.map(([name, text]) => (
                <div key={name}><dt>{name}</dt><dd>{text}</dd></div>
              ))}
            </dl>
            <a className="strong-link" href={to("/services")}>{c.all}</a>
          </div>
        </div>
      </section>
      <section className="band silver">
        <div className="wrap halves">
          <div className="stack">
            <h2>{c.proof}</h2>
            <p>{c.proofText}</p>
            <a className="btn" href={to("/quote")}>{t.nav.quote}</a>
          </div>
          <div className="paper">
            <div className="paper-head"><b>{c.record}</b><span>{t.sample}</span></div>
            <dl className="pairs">
              {c.recordRows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <div className="signed"><span>{c.signed}</span><Signature label={c.signature} /></div>
          </div>
        </div>
      </section>
    </>
  );
}

function QuickStart({ t, to }: Pick<PageProps, "t" | "to">) {
  const c = t.home;
  const [tab, setTab] = useState<"track" | "quote" | "held">("track");
  const tabs = [["track", c.track], ["quote", c.getQuote], ["held", c.held]] as const;
  return (
    <div className="quick">
      <section className="wrap" aria-label={c.quick}>
        <div className="quick-tabs">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
        {tab === "track" && (
          <form action={to("/tracking")}>
            <label>{c.number}<input name="n" required placeholder="DNX-2061" autoComplete="off" /></label>
            <button className="btn gold">{c.trackBtn}</button>
          </form>
        )}
        {tab === "quote" && (
          <form action={to("/quote")}>
            <label>{c.from}<input name="from" placeholder={c.fromHint} /></label>
            <label>{c.to}<input name="to" placeholder={c.toHint} /></label>
            <button className="btn gold">{c.next}</button>
          </form>
        )}
        {tab === "held" && (
          <div className="quick-held">
            <p>{c.heldText}</p>
            <a className="btn gold" href={to("/quote?held=1")}>{c.heldBtn}</a>
          </div>
        )}
      </section>
    </div>
  );
}

function Sheet({ title, sub, crate, total, sum, weights }: { title: string; sub: string; crate: string; total: string; sum: string; weights: number[] }) {
  return (
    <div className="paper">
      <b>{title}</b>
      <span>{sub}</span>
      <table>
        <tbody>
          {weights.map((w, i) => (
            <tr key={i} className={i > 1 ? "mismatch" : undefined}><th scope="row">{crate} {i + 1}</th><td>{w} kg</td></tr>
          ))}
          <tr><th scope="row">{total}</th><td>{sum}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

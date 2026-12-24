import type { PageProps } from "./Site";
import { Road } from "./art";
import { Photo, photos } from "./photos";

const anchors = ["customs", "freight", "warehouse", "procurement", "desk", "relief"];

export function Services({ t, to }: PageProps) {
  const c = t.services;
  return (
    <>
      <section className="band blue services-head">
        <div className="wrap halves end">
          <div className="stack">
            <h1>{c.title}</h1>
            <p>{c.lede}</p>
          </div>
          <nav className="container-stack" aria-label={c.nav}>
            {c.names.map((name, i) => <a key={name} href={`#${anchors[i]}`}><span>{name}</span></a>)}
          </nav>
        </div>
      </section>
      <section className="band" id="customs">
        <div className="wrap halves">
          <div className="stack"><h2>{c.names[0]}</h2>{c.customs.map((p) => <p key={p}>{p}</p>)}</div>
          <div className="paper outlined">
            <b>{c.landed}</b>
            <dl className="pairs sum">{c.landedRows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <small>{c.figures}</small>
          </div>
        </div>
      </section>
      <section className="band silver" id="freight">
        <div className="wrap halves">
          <Photo name="truck" alt={c.truck} fallback={<Road label={c.truck} />} />
          <div className="stack"><h2>{c.names[1]}</h2>{c.freight.map((p) => <p key={p}>{p}</p>)}</div>
        </div>
      </section>
      <section className="band">
        <div className="wrap halves top">
          <div className="stack" id="warehouse"><h2>{c.names[2]}</h2><p>{c.warehouse}</p><Table head={c.stockHead} rows={c.stock} numeric={[1, 2, 3]} /></div>
          <div className="stack" id="procurement"><h2>{c.names[3]}</h2><p>{c.procurement}</p><Table head={c.offerHead} rows={c.offers} numeric={[1]} chip={3} /></div>
          <small>{c.stockNote}</small>
        </div>
      </section>
      <section className="band gold" id="desk">
        <div className="wrap halves">
          <div className="stack"><h2>{c.names[4]}</h2><p>{c.desk[0]}</p></div>
          <p>{c.desk[1]}</p>
        </div>
      </section>
      <section className="band" id="relief">
        <div className="wrap halves">
          <div className="stack"><h2>{c.names[5]}</h2><p>{c.relief}</p><a className="btn" href={to("/quote")}>{t.nav.quote}</a></div>
          <div className="stack">
            {photos.relief && <Photo name="relief" alt={c.reliefAlt} />}
            <Table head={c.reliefHead} rows={c.reliefRows} numeric={[1, 2]} />
            <small>{c.reliefNote}</small>
          </div>
        </div>
      </section>
    </>
  );
}

function Table({ head, rows, numeric, chip }: { head: string[]; rows: string[][]; numeric: number[]; chip?: number }) {
  const cls = (i: number) => (numeric.includes(i) ? "num" : undefined);
  return (
    <div className="scroll">
      <table className="data">
        <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={cls(i)}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={row[0]}>
              <th scope="row">{row[0]}</th>
              {row.slice(1).map((v, i) => <td key={i} className={cls(i + 1)}>{chip === i + 1 ? <span className={`chip ${r === rows.length - 1 ? "red" : "blue"}`}>{v}</span> : v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { api, date, dateTime, money, number, openDocument, send, STAGES, type Row, type Session, type Stage } from "../api";
import { AppBar, Chip, Progress, Table } from "../ui";

const TABS = ["Shipments", "Quotes", "Invoices"] as const;
type Shipment = Row & { status: Stage; events: Row[]; costs: Row[]; decisions: Row[]; documents: Row[]; delivery: Row | null };
type Data = { shipments: Shipment[]; quotes: Row[]; invoices: Row[]; offers: Row[] };

export function Portal({ session, onPassword, onSignOut }: { session: Session; onPassword: () => void; onSignOut: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Shipments");
  const [data, setData] = useState<Data | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Data>("/portal").then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try { await work(); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const open = (id: number) => openDocument(id).catch((e) => setError(e.message));
  const shipment = data?.shipments.find((s) => s.id === picked) || data?.shipments[0];
  return (
    <div className="app">
      <AppBar tabs={TABS} tab={tab} onTab={setTab} who={session.user.organisation} onPassword={onPassword} onSignOut={onSignOut} />
      <main>
        {error && <div className="app-pad"><p className="error" role="alert">{error} <button type="button" className="link" onClick={load}>Try again</button></p></div>}
        {!data && !error && <p className="app-pad">Loading your shipments</p>}
        {data && tab === "Shipments" && (shipment ? (
          <ShipmentView key={shipment.id} s={shipment} all={data.shipments} pick={setPicked} act={act} open={open} busy={busy} />
        ) : (
          <div className="app-pad stack"><h1>No shipments yet</h1><p>Your first shipment appears here once you approve a quote.</p><a className="btn" href="/quote">Request a quote</a></div>
        ))}
        {data && tab === "Quotes" && (
          <div className="app-pad stack-l">
            <h1>Quotes</h1>
            <Table empty="You have no quotes at the moment." columns={["Quote", "For", { label: "Amount, XAF", num: true }, "Valid until", "Status"]} rows={data.quotes.map((q) => {
              const expired = q.status === "Sent" && q.valid_until && q.valid_until < new Date().toISOString().slice(0, 10);
              return { key: q.id, cells: [q.reference, q.details || q.service, number(q.amount), q.valid_until ? date(q.valid_until) : "No end date",
                q.status === "Sent" && !expired
                  ? <div className="row"><button className="btn" disabled={busy} onClick={() => act(() => send(`/portal/quotes/${q.id}`, { answer: "Approved" }))}>Approve quote</button><button className="btn quiet" disabled={busy} onClick={() => act(() => send(`/portal/quotes/${q.id}`, { answer: "Rejected" }))}>Decline</button></div>
                  : <Chip tone={q.status === "Approved" ? "blue" : "grey"}>{expired ? "Expired" : q.status === "Rejected" ? "Declined" : q.status}</Chip>] };
            })} />
            {data.offers.length > 0 && (
              <section className="stack">
                <h2 className="small">Supplier offers</h2>
                <p>All of these passed inspection. Choose one and we place the order.</p>
                <Table columns={["Goods", { label: "Price, XAF", num: true }, "Delivery", "Note", "Your choice"]} rows={data.offers.map((o) => ({ key: o.id, cells: [o.requirement, number(o.amount), `${o.lead_days} days`, o.notes, o.status === "Sent to client" ? <button className="btn" disabled={busy} onClick={() => act(() => send(`/portal/offers/${o.id}/choose`))}>Choose this offer</button> : <Chip tone={o.status === "Chosen" ? "blue" : "grey"}>{o.status}</Chip>] }))} />
              </section>
            )}
          </div>
        )}
        {data && tab === "Invoices" && (
          <div className="app-pad stack-l">
            <h1>Invoices</h1>
            <Table empty="You have no invoices at the moment." columns={["Invoice", "Shipment", { label: "Amount, XAF", num: true }, "Due", "Status"]} rows={data.invoices.map((i) => ({ key: i.id, cells: [i.reference, i.job_reference || "General", number(i.amount), i.due_date ? date(i.due_date) : "Not set", <Chip tone={i.status === "Paid" ? "blue" : i.status === "Overdue" ? "red" : "grey"}>{i.status}</Chip>] }))} />
          </div>
        )}
      </main>
    </div>
  );
}

function ShipmentView({ s, all, pick, act, open, busy }: { s: Shipment; all: Shipment[]; pick: (id: number) => void; act: (w: () => Promise<unknown>) => void; open: (id: number) => void; busy: boolean }) {
  const stage = Math.max(0, STAGES.indexOf(s.status));
  const extras = s.decisions.filter((d) => d.amount > 0 && d.answer === "approved");
  const quoted = s.costs.reduce((n, c) => n + c.quoted, 0);
  const forecast = s.costs.reduce((n, c) => n + c.forecast, 0) + extras.reduce((n, d) => n + d.amount, 0);
  const difference = quoted - forecast;
  return (
    <>
      <section className="ship-head">
        {all.length > 1 && (
          <label>Shipment
            <select value={s.id} onChange={(e) => pick(Number(e.target.value))}>{all.map((x) => <option key={x.id} value={x.id}>{x.reference}, {x.goods || x.service}</option>)}</select>
          </label>
        )}
        <div><p>{s.reference}, {s.origin} to {s.destination}</p><h1>{s.goods || s.service}</h1></div>
        <dl>
          <div><dt>Now</dt><dd>{s.held ? "Held" : s.location || s.status}</dd></div>
          {stage < 4 && <div><dt>Expected</dt><dd>{s.promise}</dd></div>}
          <div><dt>Coordinator</dt><dd>{s.owner}</dd></div>
        </dl>
      </section>
      <div className="app-pad stack-l">
        <Progress stages={STAGES} current={stage} held={s.held} />
        {s.client_note && <div className={`notice ${s.held ? "red" : "gold"}`}><b>{s.held ? "We need something from you" : "Latest note"}</b><span>{s.client_note}{s.reminded_at && s.held ? ` Reminder sent ${dateTime(s.reminded_at)}.` : ""}</span></div>}
        {s.decisions.map((d) => {
          const answer = (a: string) => act(() => send(`/portal/decisions/${d.id}`, { answer: a }));
          const price = d.amount ? ` ${money(d.amount)}` : "";
          return d.answer ? (
            <section key={d.id} className="notice blue wide" role="status"><div><b>{d.question}</b><span>{d.answer === "approved" ? `You approved this.${price && ` Cost:${price}.`}` : "You said you will arrange this yourselves."}</span></div>{stage < 4 && <button className="btn quiet" disabled={busy} onClick={() => answer(d.answer === "approved" ? "declined" : "approved")}>Change answer</button>}</section>
          ) : (
            <section key={d.id} className="notice gold wide"><div><b>{d.question}</b><span>{d.detail}{price && ` Cost:${price}.`}</span></div>{stage < 4 && <div className="row"><button className="btn" disabled={busy} onClick={() => answer("approved")}>Approve{price}</button><button className="btn line" disabled={busy} onClick={() => answer("declined")}>We will arrange it</button></div>}</section>
          );
        })}
        <div className="ship-cols">
          <section className="stack">
            <h2 className="small">Documents</h2>
            <Table empty="No documents have been added yet." columns={["Document", "Added", ""]} rows={s.documents.map((d) => ({ key: d.id, cells: [d.category, date(d.created_at), <button type="button" className="link" onClick={() => open(d.id)} aria-label={`View ${d.category}`}>View</button>] }))} />
          </section>
          <section className="stack">
            <h2 className="small">Costs</h2>
            <Table empty="Costs appear here once your quote is broken down." columns={["XAF", { label: "Quoted", num: true }, { label: "Forecast", num: true }, "State"]} rows={s.costs.length ? [
              ...s.costs.map((c) => ({ key: c.id, cells: [c.label, number(c.quoted), number(c.forecast), <Chip tone={c.final ? "blue" : "grey"}>{c.final ? "Final" : "On delivery"}</Chip>] })),
              ...extras.map((d) => ({ key: `d${d.id}`, cells: ["Extra you approved", "0", number(d.amount), <Chip tone="blue">Approved</Chip>] })),
              { key: "total", cells: ["Total", number(quoted), <b>{number(forecast)}</b>, difference ? `${number(Math.abs(difference))} ${difference > 0 ? "less" : "more"}` : "As quoted"] },
            ] : []} />
          </section>
        </div>
        {s.delivery && (
          <section className="stack">
            <h2 className="small">Delivery record</h2>
            <div className="paper outlined record">
              <dl className="pairs">
                {[["Delivered to", s.delivery.place], ["Signed", dateTime(s.delivery.signed_at)], ["Counted", `${s.delivery.counted} of ${s.delivery.expected} packages`], ["Damage", s.delivery.damage || "None noted"], ["Received by", s.delivery.receiver]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <img src={s.delivery.signature} alt={`Signature of ${s.delivery.receiver}`} />
            </div>
          </section>
        )}
        <section>
          <h2 className="small">Journey</h2>
          {s.events.length ? <Journey events={s.events} /> : <p>No updates have been posted yet.</p>}
        </section>
      </div>
    </>
  );
}

export function Journey({ events, staff = false }: { events: Row[]; staff?: boolean }) {
  return (
    <ol className="journey">
      {events.map((e) => (
        <li key={e.id}><time>{dateTime(e.created_at)}</time><div><b>{e.event_type}</b><span>{e.description}</span>{staff && !e.client_visible && <small>Staff only</small>}</div></li>
      ))}
    </ol>
  );
}

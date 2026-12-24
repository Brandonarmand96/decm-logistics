import { useState } from "react";
import { dateTime, send, type Job } from "../api";
import { Chip, Table, type Tone } from "../ui";
import { forms } from "./forms";
import type { ViewProps } from "./Staff";

const FILTERS = ["All", "Waiting for client", "Waiting for us", "Signed off"] as const;
export const stageLabel = (j: Job) => (j.held ? "Held" : j.status === "Delivered" ? "Delivered, unsigned" : j.status);
export const stageTone = (j: Job): Tone => (j.held ? "red" : j.status === "Delivered" ? "gold" : j.status === "Signed off" ? "grey" : "blue");

export function Today({ data, can, form, openJob, act, go }: ViewProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [query, setQuery] = useState("");
  const held = data.actions.find((j) => j.held);
  const others = data.actions.filter((j) => j !== held).slice(0, 2);
  const fresh = data.requests.filter((r) => r.status === "New").length;
  const jobs = data.jobs.filter((j) => {
    const open = j.status !== "Signed off";
    const match = filter === "Signed off" ? !open : open && (filter === "All" || j.waiting_for === (filter === "Waiting for us" ? "Us" : "Client"));
    return match && `${j.reference} ${j.client} ${j.goods} ${j.origin} ${j.destination} ${j.owner}`.toLowerCase().includes(query.toLowerCase());
  });
  return (
    <div className="stack-l">
      <div className="row between">
        <h1>{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</h1>
        {can("operations") && <button className="btn" onClick={() => form(forms.shipment(data))}>New shipment</button>}
      </div>
      {(held || others.length > 0 || fresh > 0) && (
        <section className="needs" aria-label="Needs action">
          {held && (
            <article className="urgent">
              <span>{held.reference}, {held.client}</span>
              <h2>{held.goods || held.service} held{held.location && `, ${held.location}`}</h2>
              <p>{held.next_step}</p>
              <div className="row">
                {can("operations") && held.waiting_for === "Client" && <button className="btn white" onClick={() => act(() => send(`/jobs/${held.id}/remind`), "The reminder now shows in the client’s portal.")}>Remind in portal</button>}
                <button className="btn clear" onClick={() => openJob(held.id)}>Open shipment</button>
              </div>
              {held.reminded_at && <small>Last reminder {dateTime(held.reminded_at)}</small>}
            </article>
          )}
          <div className="tasks">
            {fresh > 0 && <div><p><b>{fresh} new {fresh === 1 ? "request" : "requests"} to call back</b></p><button className="btn quiet" onClick={() => go("Requests")}>Open requests</button></div>}
            {others.map((j) => (
              <div key={j.id}>
                <p><b>{j.status === "Delivered" ? `${j.goods || "Goods"} delivered but not signed for` : j.held ? `${j.goods || "Goods"} held` : j.next_step || `${j.goods || "Shipment"} is waiting for us`}</b><span>{j.reference}, {j.client}</span></p>
                {j.status === "Delivered" && can("operations") ? <a className="btn quiet" href={`/app/sign/${j.id}`}>Get signature</a> : <button className="btn quiet" onClick={() => openJob(j.id)}>Open</button>}
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="stack">
        <div className="row between">
          <h2 className="small">{filter === "Signed off" ? "Finished shipments" : "Active shipments"}</h2>
          <div className="row">
            <input className="search" type="search" aria-label="Search shipments" placeholder="Search shipments" value={query} onChange={(e) => setQuery(e.target.value)} />
            {FILTERS.map((f) => <button key={f} type="button" className="filter" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <Table empty="No shipments match." columns={["Shipment", "Client", "Route", "Stage", "Waiting for", "Coordinator", "Expected"]} rows={jobs.map((j) => ({ key: j.id, cells: [
          <button type="button" className="link" onClick={() => openJob(j.id)}>{j.reference}</button>,
          <>{j.client}<small>{j.goods || j.service}</small></>, `${j.origin} to ${j.destination}`, <Chip tone={stageTone(j)}>{stageLabel(j)}</Chip>, j.waiting_for || "Nothing", j.owner, j.promise] }))} />
      </section>
    </div>
  );
}

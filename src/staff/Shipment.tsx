import { type FormEvent, useEffect, useState } from "react";
import { api, date, dateTime, money, number, openDocument, STAGES, type Job, type Row } from "../api";
import { Journey } from "../portal/Portal";
import { Chip, Progress, Table } from "../ui";
import { forms } from "./forms";
import type { ViewProps } from "./Staff";

type Detail = { job: Job; events: Row[]; costs: Row[]; decisions: Row[]; delivery: Row | null; documents: Row[] };
const CATEGORIES = ["Commercial invoice", "Packing list", "Bill of lading", "Customs declaration", "Duty receipt", "Transit document", "Delivery photo", "Incident evidence"];

export function Shipment({ id, back, can, form, act, version }: ViewProps & { id: number; back: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Detail>(`/jobs/${id}`).then(setDetail).catch((e) => setError(e.message)); }, [id, version]);
  const upload = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const body = new FormData(el);
    act(async () => { await api(`/documents/job/${id}`, { method: "POST", body }); el.reset(); }, "Document added.");
  };
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!detail) return <p>Loading shipment</p>;
  const { job, events, costs, decisions, documents, delivery } = detail;
  const edit = can("operations");
  const sum = (key: string) => costs.reduce((n, c) => n + c[key], 0);
  return (
    <div className="stack-l">
      <div>
        <button type="button" className="link" onClick={back}>Back to the list</button>
        <div className="row between">
          <div><p>{job.reference}, {job.client}. {job.origin} to {job.destination}</p><h1>{job.goods || job.service}</h1></div>
          <div className="row">
            {edit && job.status === "Delivered" && <a className="btn gold" href={`/app/sign/${job.id}`}>Get signature</a>}
            {edit && <button className="btn" onClick={() => form(forms.update(job))}>Update shipment</button>}
          </div>
        </div>
      </div>
      <Progress stages={STAGES} current={Math.max(0, STAGES.indexOf(job.status))} held={!!job.held} />
      <dl className="facts">
        {[["Where it is", job.location || "Not set"], ["Expected", job.promise], ["Waiting for", job.waiting_for || "Nothing"], ["Coordinator", job.owner], ["Quoted total", money(job.value)], ["Spent so far", money(job.cost)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {job.next_step && <div className={`notice ${job.held ? "red" : "blue"}`}><b>Next step</b><span>{job.next_step}</span></div>}
      {job.client_note && <div className="notice gold"><b>Note the client sees</b><span>{job.client_note}</span></div>}
      <div className="ship-cols">
        <section className="stack">
          <h2 className="small">Documents</h2>
          <Table empty="No documents yet." columns={["Document", "File", "Added", ""]} rows={documents.map((d) => ({ key: d.id, cells: [d.category, d.original_name, date(d.created_at), <button type="button" className="link" aria-label={`View ${d.category}`} onClick={() => act(() => openDocument(d.id), "")}>View</button>] }))} />
          {can("operations", "procurement") && (
            <form className="upload" onSubmit={upload}>
              <label>Type<select name="category">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>File<input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.docx" /></label>
              <button className="btn quiet">Add document</button>
              <small>PDF, PNG, JPG or Word, up to 10 MB. The client can see everything except incident evidence.</small>
            </form>
          )}
        </section>
        <section className="stack">
          <div className="row between"><h2 className="small">Costs the client sees</h2>{can("operations", "finance") && <button className="btn quiet" onClick={() => form(forms.cost(id))}>Add line</button>}</div>
          <Table empty="No cost lines yet." columns={["XAF", { label: "Quoted", num: true }, { label: "Forecast", num: true }, "State", ""]} rows={costs.length ? [...costs.map((c) => ({ key: c.id, cells: [c.label, number(c.quoted), number(c.forecast), <Chip tone={c.final ? "blue" : "grey"}>{c.final ? "Final" : "On delivery"}</Chip>, can("operations", "finance") ? <button type="button" className="link" aria-label={`Change ${c.label}`} onClick={() => form(forms.costEdit(c))}>Change</button> : ""] })), { key: "total", cells: ["Total", number(sum("quoted")), number(sum("forecast")), "", ""] }] : []} />
        </section>
      </div>
      <section className="stack">
        <div className="row between"><h2 className="small">Questions for the client</h2>{edit && <button className="btn quiet" onClick={() => form(forms.decision(id))}>Ask the client</button>}</div>
        <Table empty="No questions asked." columns={["Question", { label: "Cost, XAF", num: true }, "Answer"]} rows={decisions.map((d) => ({ key: d.id, cells: [d.question, number(d.amount), d.answer ? <Chip tone="blue">{d.answer === "approved" ? "Approved" : "Client will arrange it"}</Chip> : <Chip tone="gold">Waiting</Chip>] }))} />
      </section>
      {delivery && <p className="notice blue"><b>Signed by {delivery.receiver}, {dateTime(delivery.signed_at)}</b><span>{delivery.counted} of {delivery.expected} packages. {delivery.damage || "No damage noted."}</span></p>}
      <section>
        <div className="row between"><h2 className="small">Journey</h2>{edit && <button className="btn quiet" onClick={() => form(forms.event(id))}>Add an update</button>}</div>
        {events.length ? <Journey events={events} staff /> : <p className="empty">No updates yet.</p>}
      </section>
    </div>
  );
}

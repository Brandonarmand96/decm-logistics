import { useEffect, useState } from "react";
import { api, date, dateTime, money, number, send, type Row } from "../api";
import { Chip, Table } from "../ui";
import { forms } from "./forms";
import type { ViewProps } from "./Staff";

const Pick = ({ label, value, options, onPick }: { label: string; value: string; options: string[]; onPick: (v: string) => void }) => (
  <select aria-label={label} value={value} onChange={(e) => onPick(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select>
);
const today = () => new Date().toISOString().slice(0, 10);

export function Requests({ data, can, form, act }: ViewProps) {
  return (
    <div className="stack-l">
      <div className="row between"><h1>Requests</h1>{can("operations") && <button className="btn" onClick={() => form(forms.request())}>New request</button>}</div>
      <Table empty="No requests yet." columns={["Request", "Client", "Service", "Route", "Goods", "Needed by", "Status"]} rows={data.requests.map((r) => ({ key: r.id, cells: [
        <>{r.reference}<small>{r.source === "website" ? "Website" : "Staff"}, {date(r.created_at)}</small></>,
        <>{r.customer}{r.contact_phone && <a href={`tel:${r.contact_phone.replace(/[^\d+]/g, "")}`}>{r.contact_phone}</a>}{r.contact_email && <a href={`mailto:${r.contact_email}`}>{r.contact_email}</a>}</>,
        r.service, `${r.origin} to ${r.destination}`, r.details || "Not given", r.needed_by || "Not given",
        can("operations") ? <Pick label={`Status of ${r.reference}`} value={r.status} options={["New", "Quoted", "Approved", "Converted", "Cancelled"]} onPick={(status) => act(() => send(`/requests/${r.id}/status`, { status }, "PATCH"), "Request updated.")} /> : r.status] }))} />
    </div>
  );
}

export function Quotes({ data, can, form, act }: ViewProps) {
  const edit = can("operations", "finance");
  return (
    <div className="stack-l">
      <div className="row between"><h1>Quotes</h1>{edit && <button className="btn" onClick={() => form(forms.quote(data))}>New quote</button>}</div>
      <Table empty="No quotes yet." columns={["Quote", "Client", "Service", { label: "Amount, XAF", num: true }, "Valid until", "Status"]} rows={data.quotes.map((q) => ({ key: q.id, cells: [q.reference, q.customer, q.service, number(q.amount), q.valid_until ? date(q.valid_until) : "No end date",
        edit ? <Pick label={`Status of ${q.reference}`} value={q.status} options={["Draft", "Sent", "Approved", "Rejected", "Expired"]} onPick={(status) => act(() => send(`/quotations/${q.id}/status`, { status }, "PATCH"), "Quote updated.")} /> : q.status] }))} />
      <small>Setting a quote to Sent shows it in the client’s portal. No email goes out.</small>
    </div>
  );
}

export function Partners({ data, can, form }: ViewProps) {
  return (
    <div className="stack-l">
      <h1>Partners</h1>
      <section className="stack">
        <div className="row between"><h2 className="small">Transporters</h2>{can("operations") && <button className="btn quiet" onClick={() => form(forms.transporter())}>Add transporter</button>}</div>
        <Table empty="No transporters yet." columns={["Company", "Contact", "Vehicle", "Registration", "Insurance"]} rows={data.transporters.map((t) => {
          const days = t.insurance_expiry ? (Date.parse(t.insurance_expiry) - Date.parse(today())) / 864e5 : null;
          return { key: t.id, cells: [t.name, t.contact, t.vehicle_type, t.registration, days === null ? <Chip tone="gold">Not recorded</Chip> : <Chip tone={days < 14 ? "red" : "blue"}>{days < 0 ? "Expired" : "Ends"} {date(t.insurance_expiry)}</Chip>] };
        })} />
      </section>
      <section className="stack">
        <div className="row between"><h2 className="small">Suppliers</h2>{can("procurement") && <button className="btn quiet" onClick={() => form(forms.supplier())}>Add supplier</button>}</div>
        <Table empty="No suppliers yet." columns={["Company", "Supplies", { label: "Orders", num: true }, { label: "Score", num: true }, "Checks"]} rows={data.suppliers.map((s) => ({ key: s.id, cells: [s.name, s.category, s.orders, s.score, <Chip tone={s.status === "Verified" ? "blue" : s.status === "Suspended" ? "red" : "gold"}>{s.status}</Chip>] }))} />
      </section>
    </div>
  );
}

export function Money({ data, can, form, act }: ViewProps) {
  return (
    <div className="stack-l">
      <h1>Money</h1>
      <section className="stack">
        <div className="row between"><h2 className="small">Invoices</h2>{can("finance") && <button className="btn quiet" onClick={() => form(forms.invoice(data))}>New invoice</button>}</div>
        <Table empty="No invoices yet." columns={["Invoice", "Client", { label: "Amount, XAF", num: true }, "Due", "Status"]} rows={data.invoices.map((i) => ({ key: i.id, cells: [i.reference, i.client, number(i.amount), i.due_date ? date(i.due_date) : "Not set",
          can("finance") ? <Pick label={`Status of ${i.reference}`} value={i.status} options={["Draft", "Sent", "Part paid", "Paid", "Overdue", "Cancelled"]} onPick={(status) => act(() => send(`/invoices/${i.id}/status`, { status }, "PATCH"), "Invoice updated.")} /> : i.status] }))} />
      </section>
      <section className="stack">
        <div className="row between"><h2 className="small">Costs</h2>{can("operations", "finance") && <button className="btn quiet" onClick={() => form(forms.expense(data))}>Record a cost</button>}</div>
        <Table empty="No costs yet." columns={["Shipment", "Type", "Description", { label: "Amount, XAF", num: true }, "Date"]} rows={data.expenses.map((e) => ({ key: e.id, cells: [e.job_reference || "General", e.category, e.description, number(e.amount), date(e.spent_on)] }))} />
      </section>
    </div>
  );
}

export function Reports({ act, version }: ViewProps) {
  const [report, setReport] = useState<Row | null>(null);
  useEffect(() => { api<Row>("/reports/summary").then(setReport).catch(() => {}); }, [version]);
  const download = () => act(async () => {
    const url = URL.createObjectURL(await api<Blob>("/reports/operations.pdf"));
    const a = document.createElement("a");
    a.href = url;
    a.download = "decm-shipments.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }, "Report downloaded.");
  return (
    <div className="stack-l">
      <div className="row between"><h1>Reports</h1><button className="btn" onClick={download}>Download PDF</button></div>
      {report && (
        <>
          <dl className="facts">{[["Shipments", number(report.summary.jobs)], ["Quoted", money(report.summary.revenue)], ["Spent", money(report.summary.costs)], ["Left after costs", money(report.summary.contribution)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <Table columns={["Stage", { label: "Shipments", num: true }]} rows={report.byStatus.map((r: Row) => ({ key: r.status, cells: [r.status, r.count] }))} />
        </>
      )}
    </div>
  );
}

export function Access({ data, form }: ViewProps) {
  return (
    <div className="stack-l">
      <div className="row between"><h1>Access</h1><button className="btn" onClick={() => form(forms.user())}>Add a login</button></div>
      <Table columns={["Name", "Company", "Email", "Access"]} rows={data.users.map((u) => ({ key: u.id, cells: [u.name, u.organisation, u.email, u.role === "customer" ? "Client" : u.role] }))} />
      <section className="stack">
        <h2 className="small">Recent activity</h2>
        <Table columns={["Time", "Who", "Action", "Record"]} rows={data.audit.map((a) => ({ key: a.id, cells: [dateTime(a.created_at), a.user_name || "Website", a.action.replaceAll("_", " "), `${a.entity_type.replaceAll("_", " ")}${a.entity_id ? ` ${a.entity_id}` : ""}`] }))} />
      </section>
    </div>
  );
}

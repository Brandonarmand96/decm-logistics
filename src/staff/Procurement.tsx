import { useEffect, useState } from "react";
import { api, date, number, send, type Row } from "../api";
import { Chip, Table } from "../ui";
import { forms } from "./forms";
import type { ViewProps } from "./Staff";

const STEPS = ["Purchase request", "RFQ issued", "Bid comparison", "Supplier awarded", "Purchase order", "Goods received", "Closed"];
const stepLabel: Record<string, string> = { "RFQ issued": "Asked for prices", "Bid comparison": "Comparing offers", "Supplier awarded": "Supplier chosen", "Purchase order": "Ordered" };

export function Procurement({ data, can, form, act, version }: ViewProps) {
  const [id, setId] = useState<number | null>(null);
  const [offers, setOffers] = useState<Row[]>([]);
  const purchase = data.procurement.find((p) => p.id === id);
  useEffect(() => {
    if (!id) return;
    let current = true;
    setOffers([]);
    api<Row[]>(`/procurement/${id}/bids`).then((o) => current && setOffers(o)).catch(() => {});
    return () => { current = false; };
  }, [id, version]);
  if (purchase) {
    const ready = offers.filter((o) => o.inspection === "Passed" && o.status === "Submitted").length;
    return (
      <div className="stack-l">
        <div><button type="button" className="link" onClick={() => setId(null)}>Back to purchases</button><h1>{purchase.requirement}, {offers.length} {offers.length === 1 ? "offer" : "offers"}</h1><p>{purchase.reference}, {purchase.client}. Budget XAF {number(purchase.amount)}</p></div>
        <Table empty="No offers yet." columns={["Supplier", { label: "Price, XAF", num: true }, "Delivery", "Inspection", "Note", "Status"]} rows={offers.map((o) => ({ key: o.id, cells: [o.supplier, number(o.amount), `${o.lead_days} days`, <Chip tone={o.inspection === "Passed" ? "blue" : o.inspection === "Failed" ? "red" : "grey"}>{o.inspection}</Chip>, o.notes, o.status === "Submitted" ? "Not sent" : o.status] }))} />
        {can("procurement") && (
          <div className="row">
            <button className="btn" disabled={!ready} onClick={() => act(() => send(`/procurement/${purchase.id}/send-offers`), "The client can now choose between them in their portal.")}>{ready ? `Send ${ready} to ${purchase.client}` : "No new offers to send"}</button>
            <button className="btn quiet" onClick={() => form(forms.offer(purchase.id, data.suppliers))}>Add an offer</button>
          </div>
        )}
        <small>Only offers that passed inspection are sent. The client does not see supplier names.</small>
      </div>
    );
  }
  return (
    <div className="stack-l">
      <div className="row between"><h1>Procurement</h1>{can("procurement") && <button className="btn" onClick={() => form(forms.purchase())}>New purchase</button>}</div>
      <Table empty="No purchases yet." columns={["Purchase", "Goods", "Client", { label: "Budget, XAF", num: true }, "Needed by", "Stage"]} rows={data.procurement.map((p) => ({ key: p.id, cells: [
        <button type="button" className="link" onClick={() => setId(p.id)}>{p.reference}</button>, p.requirement, p.client, number(p.amount), p.due_date ? date(p.due_date) : "Not set",
        can("procurement") ? <select aria-label={`Stage of ${p.reference}`} value={p.stage} onChange={(e) => act(() => send(`/procurement/${p.id}/stage`, { stage: e.target.value }, "PATCH"), "Stage updated.")}>{STEPS.map((s) => <option key={s} value={s}>{stepLabel[s] || s}</option>)}</select> : stepLabel[p.stage] || p.stage] }))} />
    </div>
  );
}

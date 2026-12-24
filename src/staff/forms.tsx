import { type FormEvent, useState } from "react";
import { send, type Row } from "../api";
import { Drawer } from "../ui";

type Field = { name: string; label: string; type?: "text" | "email" | "number" | "date" | "password" | "textarea" | "checkbox" | "tel"; optional?: boolean; options?: (string | { value: string | number; label: string })[]; value?: unknown; hint?: string };
export type FormSpec = { title: string; text?: string; path: string; method?: string; action: string; success: string; fields: Field[] };

const services = ["Customs clearance", "Freight and transport", "Warehousing", "Procurement", "Managed logistics desk", "Humanitarian logistics", "Shipment already held"];
const requestOptions = (data: Row) => (data.requests || []).filter((r: Row) => !["Converted", "Cancelled"].includes(r.status)).map((r: Row) => ({ value: r.id, label: `${r.reference}, ${r.customer}` }));
const jobOptions = (data: Row) => (data.jobs || []).map((j: Row) => ({ value: j.id, label: `${j.reference}, ${j.client}` }));

export const forms = {
  request: (): FormSpec => ({ title: "New request", path: "/requests", action: "Save request", success: "Request saved.", fields: [
    { name: "customer", label: "Client" }, { name: "contact_phone", label: "Phone", type: "tel", optional: true }, { name: "contact_email", label: "Email", type: "email", optional: true },
    { name: "service", label: "Service", options: services }, { name: "origin", label: "Coming from" }, { name: "destination", label: "Going to" }, { name: "needed_by", label: "Needed by", optional: true }, { name: "details", label: "Goods and details", type: "textarea", optional: true } ] }),
  quote: (data: Row): FormSpec => ({ title: "New quote", text: "It stays a draft until you set it to Sent. Clients only see sent quotes.", path: "/quotations", action: "Save draft", success: "Draft quote saved.", fields: [
    { name: "request_id", label: "Request", options: requestOptions(data) }, { name: "amount", label: "Amount, XAF", type: "number" }, { name: "valid_until", label: "Valid until", type: "date", optional: true }, { name: "notes", label: "Staff notes", type: "textarea", optional: true } ] }),
  shipment: (data: Row): FormSpec => ({ title: "New shipment", text: "The client name must match the company name on their login.", path: "/jobs", action: "Create shipment", success: "Shipment created.", fields: [
    { name: "request_id", label: "From request", options: requestOptions(data), optional: true }, { name: "client", label: "Client" }, { name: "goods", label: "Goods" }, { name: "service", label: "Service", options: services },
    { name: "origin", label: "Coming from" }, { name: "destination", label: "Going to" }, { name: "owner", label: "Coordinator", optional: true }, { name: "promise", label: "Expected", hint: "For example Sat 26 Dec", optional: true }, { name: "value", label: "Quoted total, XAF", type: "number" } ] }),
  purchase: (): FormSpec => ({ title: "New purchase", path: "/procurement", action: "Save purchase", success: "Purchase saved.", fields: [
    { name: "requirement", label: "Goods" }, { name: "client", label: "Client" }, { name: "amount", label: "Budget, XAF", type: "number" }, { name: "due_date", label: "Needed by", type: "date", optional: true } ] }),
  offer: (id: number, suppliers: Row[]): FormSpec => ({ title: "Add an offer", path: `/procurement/${id}/bids`, action: "Save offer", success: "Offer saved.", fields: [
    { name: "supplier_id", label: "Supplier", options: suppliers.map((s) => ({ value: s.id, label: s.name })) }, { name: "amount", label: "Price, XAF", type: "number" }, { name: "lead_days", label: "Delivery, in days", type: "number" }, { name: "inspection", label: "Inspection", options: ["Not inspected", "Passed", "Failed"] }, { name: "notes", label: "Note", hint: "The client sees this if you send the offer", optional: true } ] }),
  supplier: (): FormSpec => ({ title: "Add supplier", path: "/suppliers", action: "Save supplier", success: "Supplier saved.", fields: [
    { name: "name", label: "Company" }, { name: "category", label: "Supplies" }, { name: "email", label: "Email", type: "email", optional: true }, { name: "phone", label: "Phone", type: "tel", optional: true }, { name: "status", label: "Checks", options: ["Provisional", "Verified", "Review due", "Suspended"] } ] }),
  transporter: (): FormSpec => ({ title: "Add transporter", path: "/transporters", action: "Save transporter", success: "Transporter saved.", fields: [
    { name: "name", label: "Company or owner" }, { name: "contact", label: "Contact" }, { name: "vehicle_type", label: "Vehicle" }, { name: "registration", label: "Registration" }, { name: "insurance_expiry", label: "Insurance ends", type: "date", optional: true } ] }),
  expense: (data: Row): FormSpec => ({ title: "Record a cost", path: "/expenses", action: "Save cost", success: "Cost saved.", fields: [
    { name: "job_id", label: "Shipment", options: jobOptions(data), optional: true }, { name: "category", label: "Type" }, { name: "description", label: "Description" }, { name: "amount", label: "Amount, XAF", type: "number" }, { name: "spent_on", label: "Date", type: "date" } ] }),
  invoice: (data: Row): FormSpec => ({ title: "New invoice", text: "It stays a draft until you set it to Sent.", path: "/invoices", action: "Save draft", success: "Draft invoice saved.", fields: [
    { name: "job_id", label: "Shipment", options: jobOptions(data), optional: true }, { name: "client", label: "Client" }, { name: "amount", label: "Amount, XAF", type: "number" }, { name: "due_date", label: "Due", type: "date", optional: true } ] }),
  user: (): FormSpec => ({ title: "Add a login", text: "For a client, use exactly the same company name as on their shipments. They see only that company’s records.", path: "/users", action: "Create login", success: "Login created. Give them the password yourself; no email is sent.", fields: [
    { name: "name", label: "Name" }, { name: "organisation", label: "Company" }, { name: "email", label: "Email", type: "email" }, { name: "password", label: "First password, at least 12 characters", type: "password" }, { name: "role", label: "Access", options: ["customer", "operations", "procurement", "finance", "admin"] } ] }),
  password: (): FormSpec => ({ title: "Change password", text: "Use at least 12 characters, with a capital letter, a small letter and a number.", path: "/auth/change-password", action: "Change password", success: "Password changed.", fields: [
    { name: "current_password", label: "Current password", type: "password" }, { name: "new_password", label: "New password", type: "password" } ] }),
  update: (job: Row): FormSpec => ({ title: `Update ${job.reference}`, path: `/jobs/${job.id}`, method: "PATCH", action: "Save changes", success: "Shipment updated.", fields: [
    ...(job.status === "Signed off" ? [] : [{ name: "status", label: "Stage", options: ["Agreed", "Documents", "Customs", "On the road", "Delivered"], value: job.status } as Field]),
    { name: "held", label: "Held", type: "checkbox", value: !!job.held }, { name: "location", label: "Where it is now", value: job.location, optional: true }, { name: "promise", label: "Expected", value: job.promise, optional: true },
    { name: "waiting_for", label: "Waiting for", options: ["Client", "Us", "Driver", "Receiver", "Customs", "Supplier"], value: job.waiting_for, optional: true }, { name: "owner", label: "Coordinator", value: job.owner, optional: true },
    { name: "next_step", label: "Next step, staff only", type: "textarea", value: job.next_step, optional: true }, { name: "client_note", label: "Note for the client", hint: "Anyone with the shipment number can read this on the tracking page", type: "textarea", value: job.client_note, optional: true } ] }),
  event: (id: number): FormSpec => ({ title: "Add an update", path: `/jobs/${id}/events`, action: "Add update", success: "Update added.", fields: [
    { name: "event_type", label: "What happened", hint: "For example Arrived in Bertoua" }, { name: "description", label: "Detail", type: "textarea" }, { name: "location", label: "Place", optional: true }, { name: "client_visible", label: "Show on the public tracking page", type: "checkbox", value: true } ] }),
  cost: (id: number): FormSpec => ({ title: "Add a cost line", text: "The client sees these lines.", path: `/jobs/${id}/costs`, action: "Add line", success: "Cost line added.", fields: [
    { name: "label", label: "Item" }, { name: "quoted", label: "Quoted, XAF", type: "number" }, { name: "forecast", label: "Forecast, XAF", type: "number" }, { name: "final", label: "This amount is final", type: "checkbox" } ] }),
  costEdit: (cost: Row): FormSpec => ({ title: `Update ${cost.label}`, path: `/job-costs/${cost.id}`, method: "PATCH", action: "Save", success: "Cost line updated.", fields: [
    { name: "forecast", label: "Forecast, XAF", type: "number", value: cost.forecast }, { name: "final", label: "This amount is final", type: "checkbox", value: !!cost.final } ] }),
  decision: (id: number): FormSpec => ({ title: "Ask the client", text: "The client can approve or decline this in their portal.", path: `/jobs/${id}/decisions`, action: "Ask", success: "The question is now in the client’s portal.", fields: [
    { name: "question", label: "Question" }, { name: "detail", label: "Detail", type: "textarea", optional: true }, { name: "amount", label: "Extra cost, XAF", type: "number", value: 0 } ] }),
};

export function FormDrawer({ spec, onClose, onDone }: { spec: FormSpec; onClose: () => void; onDone: (message: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body: Row = {};
    for (const f of spec.fields) {
      if (f.type === "checkbox") body[f.name] = form.has(f.name);
      else {
        const value = String(form.get(f.name) ?? "");
        // An empty number or link means "not set"; empty text can be a deliberate clearing.
        if (value !== "" || (spec.method === "PATCH" && f.type !== "number")) body[f.name] = value;
      }
    }
    setBusy(true);
    setError("");
    try {
      await send(spec.path, body, spec.method);
      onDone(spec.success);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Drawer title={spec.title} text={spec.text} onClose={onClose}>
      <form className="drawer-form" onSubmit={submit}>
        {spec.fields.map((f) => {
          const common = { name: f.name, required: !f.optional && f.type !== "checkbox", defaultValue: f.value as string };
          if (f.type === "checkbox") return <label key={f.name} className="check"><input type="checkbox" name={f.name} defaultChecked={!!f.value} />{f.label}</label>;
          return (
            <label key={f.name}>{f.label}
              {f.options ? (
                <select {...common}><option value="">{f.optional ? "None" : "Choose"}</option>{f.options.map((o) => (typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}</select>
              ) : f.type === "textarea" ? <textarea {...common} rows={3} maxLength={500} /> : (
                <input {...common} type={f.type || "text"} min={f.type === "number" ? 0 : undefined} step={f.type === "number" ? "any" : undefined} autoComplete={f.name === "current_password" ? "current-password" : f.type === "password" ? "new-password" : "off"} />
              )}
              {f.hint && <small>{f.hint}</small>}
            </label>
          );
        })}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Saving" : spec.action}</button>
      </form>
    </Drawer>
  );
}

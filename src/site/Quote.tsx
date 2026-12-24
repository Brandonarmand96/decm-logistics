import { type FormEvent, useState } from "react";
import { api } from "../api";
import { serviceKeys } from "./copy";
import type { PageProps } from "./Site";

export function Quote({ t }: PageProps) {
  const c = t.quote;
  const query = new URLSearchParams(window.location.search);
  const empty = { kind: query.get("held") ? serviceKeys.length - 1 : 0, from: query.get("from") || "", to: query.get("to") || "", goods: "", by: "", name: "", phone: "", website: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const field = (key: Exclude<keyof typeof form, "kind">, label: string, extra: Record<string, unknown> = {}) => (
    <label>{label}<input name={key} value={form[key]} maxLength={120} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...extra} /></label>
  );
  async function send(e: FormEvent) {
    e.preventDefault();
    if ([form.name, form.from, form.to].some((v) => v.trim().length < 2) || form.phone.trim().length < 6) return setError(c.missing);
    setBusy(true);
    setError("");
    try {
      const r = await api<{ reference: string }>("/public/quote-requests", { method: "POST", body: JSON.stringify({ service: serviceKeys[form.kind], origin: form.from, destination: form.to, goods: form.goods, needed_by: form.by, name: form.name, phone: form.phone, website: form.website }) });
      setReference(r.reference);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(`${c.failed} ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  const values = [c.kinds[form.kind], form.from, form.to, form.goods, form.by];
  return (
    <div className="band">
      <div className="wrap quote">
        {reference === null ? (
          <form className="quote-form" onSubmit={send} noValidate>
            <div className="stack"><h1>{c.title}</h1><p>{c.lede}</p></div>
            <fieldset>
              <legend>{c.service}</legend>
              <div className="kinds">
                {c.kinds.map((kind, i) => <label key={kind}><input type="radio" name="kind" checked={form.kind === i} onChange={() => setForm({ ...form, kind: i })} /><span>{kind}</span></label>)}
              </div>
            </fieldset>
            <fieldset>
              <legend>{c.shipment}</legend>
              <div className="fields">
                {field("from", t.home.from, { placeholder: t.home.fromHint, required: true })}
                {field("to", t.home.to, { placeholder: t.home.toHint, required: true })}
                {field("goods", c.goods, { placeholder: c.goodsHint, maxLength: 1500 })}
                {field("by", c.by, { maxLength: 60 })}
              </div>
            </fieldset>
            <fieldset>
              <legend>{c.you}</legend>
              <div className="fields">
                {field("name", c.name, { required: true, autoComplete: "name" })}
                {field("phone", c.phone, { required: true, type: "tel", autoComplete: "tel", maxLength: 40 })}
              </div>
            </fieldset>
            <div className="trap" aria-hidden="true">{field("website", "Website", { tabIndex: -1, autoComplete: "off" })}</div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn big" disabled={busy}>{busy ? c.sending : c.send}</button>
          </form>
        ) : (
          <div className="quote-form" role="status">
            <h1>{c.received}</h1>
            <p>{c.thanks.replace("{name}", () => form.name).replace("{phone}", () => form.phone)}</p>
            {reference && <p>{c.ref} <b>{reference}</b>.</p>}
            <p>{c.ready}</p>
            <button type="button" className="btn quiet" onClick={() => { setForm({ ...empty, name: form.name, phone: form.phone }); setReference(null); }}>{c.another}</button>
          </div>
        )}
        <aside aria-label={c.summary}>
          <div className="container-card">
            <h2 className="small">{c.summary}</h2>
            <dl className="pairs">{c.rows.map((row, i) => <div key={row}><dt>{row}</dt><dd>{values[i] || c.empty}</dd></div>)}</dl>
          </div>
          <p>{c.price}</p>
        </aside>
      </div>
    </div>
  );
}

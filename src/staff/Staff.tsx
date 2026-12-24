import { useCallback, useEffect, useState } from "react";
import { api, type Job, type Row, type Session } from "../api";
import { AppBar } from "../ui";
import { FormDrawer, type FormSpec } from "./forms";
import { pending, sendPending } from "./signoffQueue";
import { Access, Money, Partners, Quotes, Reports, Requests } from "./Lists";
import { Procurement } from "./Procurement";
import { Shipment } from "./Shipment";
import { Today } from "./Today";

const TABS = ["Today", "Requests", "Quotes", "Procurement", "Partners", "Money", "Reports", "Access"] as const;
export type Tab = (typeof TABS)[number];
export type StaffData = { jobs: Job[]; requests: Row[]; quotes: Row[]; procurement: Row[]; suppliers: Row[]; transporters: Row[]; expenses: Row[]; invoices: Row[]; audit: Row[]; users: Row[]; actions: Job[] };
export type ViewProps = {
  data: StaffData; can: (...roles: string[]) => boolean; form: (spec: FormSpec) => void; openJob: (id: number) => void; go: (tab: Tab) => void;
  /** Runs a change, reloads the records and shows the message. */
  act: (work: () => Promise<unknown>, message: string) => Promise<void>;
  version: number;
};

export function Staff({ session, onPassword, onSignOut }: { session: Session; onPassword: () => void; onSignOut: () => void }) {
  const role = session.user.role;
  const [tab, setTab] = useState<Tab>("Today");
  const [jobId, setJobId] = useState<number | null>(null);
  const [data, setData] = useState<StaffData | null>(null);
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState<FormSpec | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [waiting, setWaiting] = useState(pending().length);
  const load = useCallback(async () => {
    try {
      const names = ["requests", "quotations", "procurement", "suppliers", "transporters", "expenses", "invoices"];
      const [dashboard, requests, quotes, procurement, suppliers, transporters, expenses, invoices] = await Promise.all([api<{ jobs: Job[]; actions: Job[] }>("/dashboard"), ...names.map((n) => api<Row[]>(`/${n}`))]);
      const [audit, users] = role === "admin" ? await Promise.all([api<Row[]>("/audit"), api<Row[]>("/users")]) : [[], []];
      setData({ ...dashboard, requests, quotes, procurement, suppliers, transporters, expenses, invoices, audit, users });
      setVersion((v) => v + 1);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [role]);
  useEffect(() => {
    const flush = async () => {
      const sent = await sendPending();
      setWaiting(pending().length);
      if (sent) { setMessage(`${sent} saved ${sent === 1 ? "sign-off" : "sign-offs"} sent.`); load(); }
    };
    load();
    flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [load]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  const go = (t: Tab) => { setTab(t); setJobId(null); window.scrollTo(0, 0); };
  const act: ViewProps["act"] = async (work, text) => {
    try { await work(); await load(); setMessage(text); } catch (e) { setError((e as Error).message); }
  };
  const can: ViewProps["can"] = (...roles) => role === "admin" || roles.includes(role);
  const views = { Today, Requests, Quotes, Procurement, Partners, Money, Reports, Access };
  const View = views[tab];
  const props = data && { data, can, form: setForm, openJob: (id: number) => { setJobId(id); window.scrollTo(0, 0); }, go, act, version };
  return (
    <div className="app">
      <AppBar tabs={TABS.filter((t) => t !== "Access" || role === "admin")} tab={jobId ? null : tab} onTab={go} who={session.user.name} onPassword={onPassword} onSignOut={onSignOut} />
      <main>
        {(error || waiting > 0) && (
          <div className="app-pad messages">
            {error && <p className="error" role="alert">{error} <button type="button" className="link" onClick={load}>Reload</button></p>}
            {waiting > 0 && <p className="notice gold">{waiting} signed {waiting === 1 ? "delivery is" : "deliveries are"} saved on this device and not sent yet.</p>}
          </div>
        )}
        {!data && !error && <p className="app-pad">Loading shipments</p>}
        {props && <div className="app-pad">{jobId ? <Shipment id={jobId} back={() => setJobId(null)} {...props} /> : <View {...props} />}</div>}
      </main>
      <div className="toast" role="status">{message}</div>
      {form && <FormDrawer key={form.title + form.path} spec={form} onClose={() => setForm(null)} onDone={(text) => { setForm(null); act(async () => {}, text); }} />}
    </div>
  );
}

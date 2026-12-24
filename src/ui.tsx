import { type ReactNode, useEffect, useRef } from "react";

export function Progress({ stages, current, held = false, label = "Progress" }: { stages: readonly string[]; current: number; held?: boolean; label?: string }) {
  return (
    <div className="scroll">
      <ol className="progress" aria-label={label}>
        {stages.map((s, i) => (
          <li key={s} className={i < current || current === stages.length - 1 ? "done" : i === current ? (held ? "now held" : "now") : undefined} aria-current={i === current ? "step" : undefined}>{s}</li>
        ))}
      </ol>
    </div>
  );
}

export type Tone = "blue" | "red" | "gold" | "grey";
export const Chip = ({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) => <span className={`chip ${tone}`}>{children}</span>;

type Column = { label: string; num?: boolean };
export function Table({ columns, rows, empty = "Nothing here yet." }: { columns: (string | Column)[]; rows: { key: string | number; cells: ReactNode[] }[]; empty?: string }) {
  const cols = columns.map((c) => (typeof c === "string" ? { label: c } : c)) as Column[];
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="scroll">
      <table className="data">
        <thead><tr>{cols.map((c, i) => <th key={i} scope="col" className={c.num ? "num" : undefined}>{c.label || <span className="sr">Action</span>}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>{r.cells.map((cell, i) => (i ? <td key={i} className={cols[i].num ? "num" : undefined}>{cell}</td> : <th key={i} scope="row">{cell}</th>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A native dialog, so focus, Escape and the backdrop are handled by the browser. */
export function Drawer({ title, text, onClose, children }: { title: string; text?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="drawer" aria-labelledby="drawer-title" onClose={onClose} onMouseDown={(e) => e.target === ref.current && ref.current.close()}>
      <div className="drawer-body">
        <div className="drawer-head">
          <h2 id="drawer-title" className="small">{title}</h2>
          <button type="button" className="btn quiet" onClick={() => ref.current?.close()}>Close</button>
        </div>
        {text && <p>{text}</p>}
        {children}
      </div>
    </dialog>
  );
}

export function AppBar<T extends string>({ tabs, tab, onTab, who, onPassword, onSignOut }: { tabs: readonly T[]; tab: T | null; onTab: (t: T) => void; who: string; onPassword: () => void; onSignOut: () => void }) {
  return (
    <header className="app-bar">
      <img src="/logo-word-white.png" alt="DECM Nexus" width="170" height="38" />
      <nav aria-label="Sections">
        {tabs.map((t) => <button key={t} type="button" aria-current={t === tab ? "page" : undefined} onClick={() => onTab(t)}>{t}</button>)}
      </nav>
      <div className="app-user">
        <span>{who}</span>
        <button type="button" onClick={onPassword}>Password</button>
        <button type="button" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}

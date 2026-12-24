import { useEffect, useState } from "react";
import { ApiError, api, dateTime, STAGES, type Stage } from "../api";
import type { PageProps } from "./Site";
import { Progress } from "../ui";

type Result = { reference: string; origin: string; destination: string; status: Stage; held: boolean; location: string; promise: string; client_note: string; events: { event_type: string; description: string; created_at: string }[] };

export function Track({ t, lang }: PageProps) {
  const c = t.track;
  const number = new URLSearchParams(window.location.search).get("n")?.trim() || "";
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    if (!number) return;
    api<Result>(`/public/track/${encodeURIComponent(number)}`)
      .then(setResult)
      .catch((e) => setProblem(e instanceof ApiError && e.status === 404 ? "missing" : e.message));
  }, [number]);
  const stage = result ? Math.max(0, STAGES.indexOf(result.status)) : 0;
  const stageName = (name: string) => (STAGES.includes(name as Stage) ? c.stages[STAGES.indexOf(name as Stage)] : name);
  return (
    <>
      <section className="track-bar">
        <form className="wrap">
          <label>{t.home.number}<input name="n" defaultValue={number} required placeholder="DNX-2061" autoComplete="off" /></label>
          <button className="btn gold">{t.home.trackBtn}</button>
        </form>
      </section>
      <div className="band">
        <div className="wrap track-body" aria-live="polite">
          {!number && <><h1>{c.title}</h1><p>{c.intro}</p></>}
          {number && !result && !problem && <p>{c.loading}</p>}
          {problem && <><h1>{problem === "missing" ? c.missing : c.title}</h1><p>{problem === "missing" ? c.missingText : problem}</p></>}
          {result && (
            <>
              <div className="track-head">
                <div>
                  <p>{result.reference}, {result.origin} {c.to} {result.destination}</p>
                  <h1>{result.held ? `${c.held} ${result.location || c.stages[stage]}` : c.now[stage]}</h1>
                </div>
                {stage < 4 && <div className="due"><span>{c.expected}</span><b>{result.promise}</b></div>}
              </div>
              <Progress label={c.progress} stages={c.stages} current={stage} held={result.held} />
              <div className="track-cols">
                <section>
                  <h2 className="small">{c.journey}</h2>
                  {result.events.length ? (
                    <ol className="journey">
                      {result.events.map((e, i) => <li key={i}><time>{dateTime(e.created_at, lang)}</time><div><b>{stageName(e.event_type)}</b><span>{e.description}</span></div></li>)}
                    </ol>
                  ) : <p>{c.none}</p>}
                </section>
                <aside>
                  {result.client_note && <div className={`notice ${result.held ? "red" : "gold"}`}><b>{c.next}</b><span>{result.client_note}</span></div>}
                  <p>{c.docs}</p>
                  <a className="btn" href="/app">{t.foot.portal}</a>
                </aside>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

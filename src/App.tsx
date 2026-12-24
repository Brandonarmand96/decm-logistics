import { useEffect, useState } from "react";
import { getSession, saveSession } from "./api";
import { Login } from "./auth/Login";
import { Portal } from "./portal/Portal";
import { matchPage, Site } from "./site/Site";
import { FormDrawer, forms } from "./staff/forms";
import { SignOffPage } from "./staff/SignOffPage";
import { Staff } from "./staff/Staff";

const path = window.location.pathname.replace(/\/index\.html$/, "/").replace(/(.)\/$/, "$1");

export default function App() {
  const page = matchPage(path);
  const sign = path.match(/^\/app\/sign\/(\d+)$/);
  const isApp = path === "/app" || !!sign;
  useEffect(() => {
    if (path === "/contact" || path === "/fr/contact") window.location.replace(path.replace("/contact", "/about#contact"));
    let robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.append(robots);
    }
    robots.content = page ? "index, follow, max-image-preview:large" : "noindex, nofollow";
    if (isApp) document.title = sign ? "Sign for delivery | DECM Nexus" : "Client portal | DECM Nexus";
  }, []);
  if (page) return <Site {...page} />;
  if (isApp) return <SignedIn signId={sign ? Number(sign[1]) : null} />;
  return (
    <main className="missing">
      <h1>Page not found</h1>
      <p>The address may have changed.</p>
      <div className="row"><a className="btn" href="/">Go to the home page</a><a className="btn quiet" href="/tracking">Track a shipment</a></div>
    </main>
  );
}

function SignedIn({ signId }: { signId: number | null }) {
  const [session, setSession] = useState(getSession);
  const [password, setPassword] = useState(false);
  useEffect(() => {
    const out = () => setSession(null);
    window.addEventListener("decm:logout", out);
    return () => window.removeEventListener("decm:logout", out);
  }, []);
  if (!session) return <Login onLogin={setSession} />;
  if (signId && session.user.role !== "customer") return <SignOffPage id={signId} />;
  const Workspace = session.user.role === "customer" ? Portal : Staff;
  return (
    <>
      <Workspace session={session} onPassword={() => setPassword(true)} onSignOut={() => { saveSession(null); setSession(null); }} />
      {password && <FormDrawer spec={forms.password()} onClose={() => setPassword(false)} onDone={() => setPassword(false)} />}
    </>
  );
}

import { useEffect, useState } from "react";
import { copy, type Copy, type Lang } from "./copy";
import { contact } from "./contact";
import { Home } from "./Home";
import { Services } from "./Services";
import { Track } from "./Track";
import { Quote } from "./Quote";
import { About } from "./About";

export type PageProps = { t: Copy; lang: Lang; to: (path: string) => string };
const pages = { "/": ["home", Home], "/services": ["services", Services], "/tracking": ["tracking", Track], "/quote": ["quote", Quote], "/about": ["about", About] } as const;
type PagePath = keyof typeof pages;

/** Splits a website address into its language and page, or returns null if it is not a website page. */
export function matchPage(pathname: string): { lang: Lang; page: PagePath } | null {
  const lang: Lang = /^\/fr(\/|$)/.test(pathname) ? "fr" : "en";
  const page = (lang === "fr" ? pathname.slice(3) : pathname) || "/";
  return page in pages ? { lang, page: page as PagePath } : null;
}
const href = (lang: Lang, path: string) => (lang === "fr" ? `/fr${path === "/" ? "" : path.replace(/^\/#/, "#")}` : path);

export function Site({ lang, page }: { lang: Lang; page: PagePath }) {
  const t = copy[lang];
  const [key, Page] = pages[page];
  const to = (path: string) => href(lang, path);
  useMeta(lang, page, t.meta[key]);
  useEffect(() => {
    // The page is drawn after the browser looks for the #section, so scroll to it here.
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <>
      <Header t={t} lang={lang} page={page} to={to} />
      <main id="main">
        <Page t={t} lang={lang} to={to} />
      </main>
      <Footer t={t} to={to} />
    </>
  );
}

function Header({ t, lang, page, to }: { t: Copy; lang: Lang; page: PagePath; to: (p: string) => string }) {
  const [open, setOpen] = useState(false);
  const other: Lang = lang === "en" ? "fr" : "en";
  const links: [string, string][] = [["/services", t.nav.services], ["/#routes", t.nav.routes], ["/tracking", t.nav.tracking], ["/about", t.nav.about]];
  return (
    <header className={`site-head${open ? " open" : ""}`}>
      <a className="logo" href={to("/")} aria-label={t.nav.home}>
        <img src="/logo-globe.png" alt="" width="58" height="52" />
        <img src="/logo-word.png" alt="DECM Nexus Integrated Logistics and Consulting Ltd" width="190" height="32" />
      </a>
      <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        {open ? t.nav.close : t.nav.menu}
      </button>
      <div className="site-menu" id="site-menu">
        <nav aria-label={t.nav.main}>
          {links.map(([path, label]) => (
            <a key={path} href={to(path)} aria-current={path === page ? "page" : undefined} onClick={() => setOpen(false)}>{label}</a>
          ))}
        </nav>
        <div className="site-actions">
          <a href={href(other, page)} lang={other}>{t.nav.other}</a>
          <a href="/app">{t.nav.signIn}</a>
          <a className="btn" href={to("/quote")}>{t.nav.quote}</a>
        </div>
      </div>
    </header>
  );
}

function Footer({ t, to }: { t: Copy; to: (p: string) => string }) {
  return (
    <footer className="site-foot">
      <div className="foot-row">
        <img src="/logo-word-white.png" alt="DECM Nexus Integrated Logistics and Consulting Ltd. Connecting Solutions. Delivering Excellence." width="260" height="58" />
        <ContactLines />
        <nav aria-label="Footer">
          <a href={to("/services")}>{t.nav.services}</a>
          <a href={to("/tracking")}>{t.foot.track}</a>
          <a href={to("/quote")}>{t.nav.quote}</a>
          <a href="/app">{t.foot.portal}</a>
        </nav>
      </div>
      <p>{t.foot.note}</p>
    </footer>
  );
}

export function ContactLines() {
  return (
    <address>
      <a href={`mailto:${contact.email}`}>{contact.email}</a>
      {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>}
      {contact.whatsapp && <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}>WhatsApp {contact.whatsapp}</a>}
      {contact.address && <span>{contact.address}</span>}
      {contact.hours && <span>{contact.hours}</span>}
    </address>
  );
}

function useMeta(lang: Lang, page: PagePath, [title, description]: string[]) {
  useEffect(() => {
    const site = (import.meta.env.VITE_SITE_URL || "https://decmnexus.com").replace(/\/$/, "");
    const url = (l: Lang) => site + href(l, page);
    document.documentElement.lang = lang;
    document.title = title;
    const meta = (attribute: "name" | "property", key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attribute, key);
        document.head.append(el);
      }
      el.content = content;
    };
    meta("name", "description", description);
    meta("property", "og:title", title);
    meta("property", "og:description", description);
    meta("property", "og:url", url(lang));
    meta("property", "og:locale", lang === "fr" ? "fr_CM" : "en_CM");
    meta("name", "twitter:title", title);
    meta("name", "twitter:description", description);
    document.head.querySelectorAll('link[rel="canonical"],link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    const link = (rel: string, target: string, hreflang?: string) => {
      const el = document.createElement("link");
      el.rel = rel;
      el.href = target;
      if (hreflang) el.hreflang = hreflang;
      document.head.append(el);
    };
    link("canonical", url(lang));
    link("alternate", url("en"), "en");
    link("alternate", url("fr"), "fr");
  }, [lang, page, title, description]);
}

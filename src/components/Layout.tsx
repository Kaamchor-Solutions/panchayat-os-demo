import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { APP_NAME, ORG_NAME } from "../config";
import { useApp } from "../state/app";
import { ROLES, isOfficer, landingRoute, pilotBlock, pilotDistrict, roleDef, seesServiceCentre } from "../state/roles";
import type { Lang, Regime, RoleId } from "../types";
import { BrandMark, Icon, type IconName } from "./icons";
import { Segmented, cx } from "./ui";

interface NavItem { to: string; key: string; icon: IconName; group?: string; match?: string[] }

function useNavItems(): NavItem[] {
  const { s } = useApp();
  const scope = roleDef(s.role).scope;
  const items: NavItem[] = [];
  if (isOfficer(s.role) || s.role === "facilitator") {
    if (scope === "state") items.push({ to: "/state", key: "nav.state", icon: "state" });
    if (scope === "state" || scope === "district") items.push({ to: `/district/${pilotDistrict(s.regime)}`, key: "nav.district", icon: "district", match: ["/district"] });
    items.push({ to: `/block/${pilotBlock(s.regime)}`, key: "nav.block", icon: "village", match: ["/block"] });
  }
  items.push({ to: "/home", key: "nav.home", icon: "home" });
  items.push({ to: "/planner", key: "nav.planner", icon: "planner" });
  items.push({ to: "/sabha", key: "nav.sabha", icon: "sabha" });
  items.push({ to: "/plan", key: "nav.plan", icon: "plan" });
  items.push({ to: "/books", key: "nav.books", icon: "books", group: "nav.money" });
  items.push({ to: "/revenue", key: "nav.revenue", icon: "revenue", group: "nav.money" });
  items.push({ to: "/environment", key: "nav.environment", icon: "leaf", group: "nav.village" });
  items.push({ to: "/assets", key: "nav.assets", icon: "assets", group: "nav.village" });
  items.push({ to: "/sources", key: "nav.sources", icon: "sources" });
  items.push({ to: "/phone", key: "nav.phone", icon: "device" });
  if (seesServiceCentre(s.role)) items.push({ to: "/centre", key: "nav.centre", icon: "centre" });
  return items;
}

function isActive(pathname: string, item: NavItem) {
  if (pathname === item.to) return true;
  return (item.match ?? []).some((m) => pathname.startsWith(m));
}

const SITE_URL = "https://bekaamchor.com/?utm_source=demo&utm_medium=app&utm_campaign=panchayat-os-demo";
const DEMOS_URL = "https://github.com/Kaamchor-Solutions/demos";

/** Persistent credit line (English on purpose: it names the builder, not the product). */
export function DemoCredit({ className }: { className?: string }) {
  return (
    <p className={cx("text-xs text-muted", className)} data-testid="demo-credit">
      <a href={SITE_URL} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">Demo with invented data. Built by Kaamchor.</a>
      {" · "}
      <a href={DEMOS_URL} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">More demos</a>
    </p>
  );
}

function SideNav() {
  const { t } = useApp(); const items = useNavItems(); const { pathname } = useLocation();
  let lastGroup: string | undefined;
  return (
    <nav aria-label="Main" className="hidden lg:block w-56 shrink-0 no-print">
      <ul className="sticky top-[72px] space-y-0.5 py-4 pr-3">
        {items.map((it) => {
          const header = it.group && it.group !== lastGroup ? it.group : null; lastGroup = it.group;
          return (
            <li key={it.to}>
              {header && <div className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">{t(header)}</div>}
              <NavLink to={it.to} className={() => cx("flex items-center gap-3 rounded-sm2 px-3 min-h-10 text-[15px]",
                isActive(pathname, it) ? "bg-card text-ink font-semibold shadow-sm border hairline" : "text-muted hover:text-ink hover:bg-track/60 border border-transparent")}>
                <Icon name={it.icon} size={18} />{t(it.key)}
              </NavLink>
            </li>
          );
        })}
        <li className="px-3 pt-6"><DemoCredit /></li>
      </ul>
    </nav>
  );
}

function BottomTabs({ onMore }: { onMore: () => void }) {
  const { s, t } = useApp(); const { pathname } = useLocation();
  const home = isOfficer(s.role) || s.role === "facilitator" ? landingRoute(s.role, s.regime).split("?")[0] : "/home";
  const tabs: NavItem[] = [
    { to: home, key: "nav.home", icon: "home", match: [home] },
    { to: "/planner", key: "nav.planner", icon: "planner" },
    { to: "/sabha", key: "nav.sabha", icon: "sabha" },
    { to: "/books", key: "nav.money", icon: "money", match: ["/books", "/revenue"] },
  ];
  return (
    <nav aria-label="Tabs" className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t hairline bg-card/95 backdrop-blur no-print pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5">
        {tabs.map((it) => (
          <li key={it.key}>
            <NavLink to={it.to} className={cx("flex flex-col items-center justify-center gap-0.5 min-h-14 text-[11px] leading-tight px-1 text-center",
              isActive(pathname, it) ? "text-green font-semibold" : "text-muted")}>
              <Icon name={it.icon} size={21} /><span className="truncate max-w-full">{t(it.key)}</span>
            </NavLink>
          </li>
        ))}
        <li>
          <button onClick={onMore} className="w-full flex flex-col items-center justify-center gap-0.5 min-h-14 text-[11px] text-muted">
            <Icon name="menu" size={21} />{t("nav.more")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

function RoleSelect({ className }: { className?: string }) {
  const { s, d, t } = useApp(); const nav = useNavigate();
  return (
    <label className={cx("relative inline-flex items-center", className)}>
      <span className="sr-only">{t("top.role")}</span>
      <select value={s.role} onChange={(e) => {
        const role = e.target.value as RoleId; d({ type: "role", role });
        const r = roleDef(role).regime; nav(landingRoute(role, r === "both" ? s.regime : r));
      }}
        className="appearance-none w-full rounded-sm2 border hairline bg-card min-h-9 pl-3 pr-8 text-sm font-medium">
        {ROLES.map((r) => <option key={r.id} value={r.id}>{t(`role.${r.id}`)}</option>)}
      </select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-2.5 text-muted" />
    </label>
  );
}

function RegimeToggle({ size }: { size?: "sm" | "md" }) {
  const { s, d, t } = useApp(); const nav = useNavigate(); const { pathname } = useLocation();
  return (
    <Segmented<Regime> label={t("top.regime")} size={size} value={s.regime}
      options={[{ value: "PRD", label: t("top.regime.PRD") }, { value: "BTR", label: t("top.regime.BTR") }]}
      onChange={(regime) => {
        d({ type: "regime", regime });
        // District and block pages are scoped by URL; move them to the matching pilot.
        if (pathname.startsWith("/district/")) nav(`/district/${pilotDistrict(regime)}`);
        else if (pathname.startsWith("/block/")) nav(`/block/${pilotBlock(regime)}`);
      }} />
  );
}

function LangToggle({ size }: { size?: "sm" | "md" }) {
  const { s, d, t } = useApp();
  return (
    <Segmented<Lang> label={t("top.language")} size={size} value={s.lang}
      options={[{ value: "en", label: "EN" }, { value: "as", label: <span lang="as">অসমীয়া</span> }, { value: "brx", label: "Bodo" }]}
      onChange={(lang) => d({ type: "lang", lang })} />
  );
}

function SettingsMenu() {
  const { s, d, t } = useApp(); const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return; const c = () => setOpen(false);
    window.addEventListener("click", c); return () => window.removeEventListener("click", c);
  }, [open]);
  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button aria-label={t("top.settings")} aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="tap inline-flex items-center justify-center rounded-sm2 text-muted hover:text-ink hover:bg-track">
        <Icon name="sun" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-64 card p-3 z-50 space-y-3">
          <div>
            <div className="text-xs font-semibold text-muted mb-1.5">{t("top.appearance")}</div>
            <Segmented label={t("top.appearance")} size="sm" value={s.theme}
              options={[{ value: "system", label: t("top.theme.system") }, { value: "light", label: t("top.theme.light") }, { value: "dark", label: t("top.theme.dark") }]}
              onChange={(theme) => d({ type: "theme", theme })} />
          </div>
          <label className="flex items-center justify-between gap-3 min-h-9 cursor-pointer">
            <span className="text-sm">{t("top.wireframe")}</span>
            <input type="checkbox" className="size-4 accent-[var(--green)]" checked={s.wireframe} onChange={(e) => d({ type: "wireframe", on: e.target.checked })} />
          </label>
          <button className="text-sm text-blue hover:underline min-h-9" onClick={() => { d({ type: "reset" }); setOpen(false); }}>{t("top.reset")}</button>
        </div>
      )}
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { s, d, t } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b hairline bg-bg/90 backdrop-blur no-print">
      <div className="mx-auto max-w-[1400px] flex items-center gap-3 px-4 h-14 lg:h-[60px]">
        <NavLink to={landingRoute(s.role, s.regime)} className="flex items-center gap-2.5 min-w-0 shrink-0">
          <BrandMark />
          <span className="leading-tight">
            <span className="block font-semibold tracking-tight">{APP_NAME}</span>
            <span className="block text-[11px] text-muted -mt-0.5">{t("top.by")}</span>
          </span>
        </NavLink>
        <div className="hidden lg:flex items-center gap-2 ml-4">
          <RegimeToggle size="sm" />
          <RoleSelect />
          <LangToggle size="sm" />
          {s.lang === "as" && <span className="text-xs text-amber-ink">{t("top.translationDraft")}</span>}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => d({ type: "demo", step: s.demoStep === null ? 0 : null })}
            className={cx("hidden sm:inline-flex items-center gap-1.5 rounded-sm2 px-3 min-h-9 text-sm font-medium border hairline",
              s.demoStep !== null ? "bg-brown-soft text-brown" : "bg-card hover:bg-track")}>
            <Icon name="play" size={14} />{t("top.demo")}
          </button>
          <button onClick={() => d({ type: "ask", open: !s.askOpen })} data-testid="ask-button"
            className="inline-flex items-center gap-1.5 rounded-sm2 px-3 min-h-9 text-sm font-semibold bg-green text-card hover:opacity-90">
            <Icon name="ask" size={16} />{t("top.ask")}
          </button>
          <div className="hidden lg:block"><SettingsMenu /></div>
          <button onClick={onMenu} aria-label={t("top.menu")} className="lg:hidden tap -mr-2 inline-flex items-center justify-center text-muted"><Icon name="menu" /></button>
        </div>
      </div>
    </header>
  );
}

/** Phone sheet: toggles plus every nav item not on the tab bar. */
function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, d, t } = useApp(); const items = useNavItems();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] lg:hidden" role="dialog" aria-modal="true" aria-label={t("top.menu")}>
      <div className="absolute inset-0 bg-black/35" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-auto rounded-t-[20px] bg-bg border-t hairline p-4 pb-8">
        <div className="mx-auto w-10 h-1 rounded-full bg-line mb-4" />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2"><RegimeToggle /><LangToggle /></div>
          {s.lang === "as" && <div className="text-xs text-amber-ink">{t("top.translationDraft")}</div>}
          <RoleSelect className="w-full" />
          <div className="grid grid-cols-2 gap-2">
            {items.map((it) => (
              <NavLink key={it.to} to={it.to} onClick={onClose} className="card flex items-center gap-2.5 px-3 min-h-12 text-sm font-medium">
                <Icon name={it.icon} size={18} className="text-muted" />{t(it.key)}
              </NavLink>
            ))}
            <NavLink to="/public" onClick={onClose} className="card flex items-center gap-2.5 px-3 min-h-12 text-sm font-medium"><Icon name="external" size={18} className="text-muted" />{t("nav.public")}</NavLink>
          </div>
          <div className="card p-3 space-y-3">
            <button onClick={() => { d({ type: "demo", step: 0 }); onClose(); }} className="flex items-center gap-2 min-h-10 font-medium"><Icon name="play" size={16} />{t("top.demo")}</button>
            <Segmented label={t("top.appearance")} size="sm" value={s.theme}
              options={[{ value: "system", label: t("top.theme.system") }, { value: "light", label: t("top.theme.light") }, { value: "dark", label: t("top.theme.dark") }]}
              onChange={(theme) => d({ type: "theme", theme })} />
            <label className="flex items-center justify-between min-h-10"><span className="text-sm">{t("top.wireframe")}</span>
              <input type="checkbox" className="size-4 accent-[var(--green)]" checked={s.wireframe} onChange={(e) => d({ type: "wireframe", on: e.target.checked })} /></label>
            <button className="text-sm text-blue min-h-10" onClick={() => { d({ type: "reset" }); onClose(); }}>{t("top.reset")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="mt-10 border-t hairline pt-4 pb-6 text-xs text-muted space-y-1" data-testid="disclaimer">
      <p className="font-medium text-ink/80">{t("footer.disclaimer")}</p>
      <p>{t("footer.synthetic")} {APP_NAME} · {ORG_NAME}.</p>
      <DemoCredit />
    </footer>
  );
}

export function Layout({ children, overlays }: { children: ReactNode; overlays?: ReactNode }) {
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  const { s } = useApp();
  useEffect(() => { setMore(false); }, [pathname]);
  return (
    <div className="min-h-dvh">
      <TopBar onMenu={() => setMore(true)} />
      <div className={cx("mx-auto max-w-[1400px] flex px-4 lg:pl-2 transition-[padding]", s.askOpen && "lg:pr-[436px]")}>
        <SideNav />
        <main id="main" className={cx("flex-1 min-w-0 pt-5 lg:pt-6", s.demoStep !== null ? "pb-72 lg:pb-60" : "pb-24 lg:pb-8")}>
          {children}
          <Footer />
        </main>
      </div>
      <BottomTabs onMore={() => setMore(true)} />
      <MoreSheet open={more} onClose={() => setMore(false)} />
      {overlays}
    </div>
  );
}

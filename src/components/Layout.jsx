import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  mdiAccountGroupOutline, mdiBullhornOutline, mdiCalendarStar, mdiChartBar, mdiChurch, mdiHomeGroup, mdiLayersOutline, mdiLogout,
  mdiMenu, mdiViewDashboardOutline, mdiWeatherNight, mdiWhiteBalanceSunny,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { ROLE_META } from "../lib/meta";
import { Avatar, Icon, IconButton, Loading, useAction } from "./ui";

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("churchapp-theme", next);
    setTheme(next);
  };
  return [theme, toggle];
}

export default function Layout() {
  const { me, church, churches, churchId, role, terms, signOut, switchChurch } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const [switching, run] = useAction();
  const pending = useLoad(() => api(`/churches/${churchId}/pending`), [churchId, pathname]);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const groups = [
    ["Geral", [["/", "Painel", mdiViewDashboardOutline], ["/relatorios", "Relatórios", mdiChartBar]]],
    ["Pessoas", [["/membros", terms.members, mdiAccountGroupOutline, pending.data?.length], ["/celulas", terms.cells, mdiHomeGroup], ["/ministerios", terms.ministries, mdiLayersOutline]]],
    ["Comunicação", [["/eventos", "Eventos", mdiCalendarStar], ["/avisos", terms.news, mdiBullhornOutline]]],
    ["Configuração", [["/igreja", "Dados da igreja", mdiChurch]]],
  ];

  return (
    <div className="shell">
      <aside id="menu" className={`sidebar ${open ? "open" : ""}`}>
        <Link to="/" className="brand" style={{ color: "inherit", textDecoration: "none" }}>
          <img src="/logo.png" alt="" /><span><strong style={{ color: "#fff" }}>ChurchApp</strong>Painel do administrador</span>
        </Link>
        <nav aria-label="Menu principal">
          {groups.map(([title, links]) => (
            <div key={title}>
              <div className="nav-title">{title}</div>
              {links.map(([to, label, icon, count]) => (
                <NavLink key={to} to={to} end={to === "/"} className="nav-link">
                  <Icon path={icon} /><span className="truncate">{label}</span>
                  {count > 0 && <span className="count" title="Pedidos de entrada">{count}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} />
      <div style={{ minWidth: 0 }}>
        <div className="topbar">
          <button type="button" className="icon-btn menu-btn" aria-label="Abrir menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}><Icon path={mdiMenu} /></button>
          <Avatar name={church.name} url={church.logoUrl} />
          <div className="grow">
            {churches.length > 1 ? (
              <select className="input strong" style={{ width: "auto", maxWidth: "100%" }} aria-label="Igreja" title="A troca também vale para o app" disabled={switching} value={churchId} onChange={(e) => run(() => switchChurch(e.target.value))}>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : <div className="strong truncate">{church.name}</div>}
          </div>
          <IconButton icon={theme === "dark" ? mdiWhiteBalanceSunny : mdiWeatherNight} label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"} onClick={toggleTheme} />
          <Avatar name={me.name || me.email} url={me.photoUrl} />
          <div className="small user-name"><div className="strong truncate">{me.name || me.email}</div><div className="muted">{ROLE_META[role].label}</div></div>
          <IconButton icon={mdiLogout} label="Sair" onClick={signOut} />
        </div>
        <main className="content"><Suspense fallback={<Loading />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}

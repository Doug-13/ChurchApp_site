import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  mdiAccountGroupOutline, mdiAdvertisementsOff, mdiBellOutline, mdiBullhornOutline, mdiCalendarCheckOutline, mdiCalendarStar, mdiChartBar, mdiChurch, mdiDomain, mdiHomeGroup, mdiLayersOutline, mdiLifebuoy, mdiLogout,
  mdiMenu, mdiMusicBoxMultipleOutline, mdiPlaylistMusicOutline, mdiViewDashboardOutline, mdiWeatherNight, mdiWhiteBalanceSunny,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { useTheme } from "../lib/theme";
import { ROLE_META } from "../lib/meta";
import { lower, plural } from "../lib/terms";
import { Avatar, Icon, IconButton, Loading, useAction } from "./ui";
import { tr } from "../lib/i18n";

export default function Layout() {
  const { me, church, churches, churchId, role, terms, signOut, switchChurch } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const { dark, setTheme } = useTheme();
  const [switching, run] = useAction();
  const pending = useLoad(() => api(`/churches/${churchId}/pending`), [churchId, pathname]);

  const unread = useLoad(() => api("/notifications/unread-count"), [me.id]);
  const reloadUnread = unread.reload;
  useEffect(() => {
    // Atualiza ao trocar de tela, ao ler notificações e ao voltar para a aba.
    reloadUnread();
    window.addEventListener("focus", reloadUnread);
    window.addEventListener("churchapp-read", reloadUnread);
    return () => { window.removeEventListener("focus", reloadUnread); window.removeEventListener("churchapp-read", reloadUnread); };
  }, [reloadUnread, pathname]);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const groups = [
    [tr("Geral"), [["/", tr("Painel"), mdiViewDashboardOutline], ["/escalas", tr("Minhas {0}", lower(plural(terms.schedule))), mdiCalendarCheckOutline], ["/relatorios", tr("Relatórios"), mdiChartBar]]],
    [tr("Pessoas"), [["/membros", terms.members, mdiAccountGroupOutline, pending.data?.length], ["/celulas", terms.cells, mdiHomeGroup], ["/ministerios", terms.ministries, mdiLayersOutline]]],
    [tr("Comunicação"), [["/eventos", tr("Eventos"), mdiCalendarStar], ["/avisos", terms.news, mdiBullhornOutline]]],
    [tr("Louvor"), [["/repertorios", tr("Repertórios"), mdiPlaylistMusicOutline], ["/musicas", tr("Catálogo de músicas"), mdiMusicBoxMultipleOutline]]],
    [tr("Configuração"), [["/igreja", tr("Dados da igreja"), mdiChurch], ["/igrejas", tr("Minhas igrejas"), mdiDomain], ["/ajuda", tr("Ajuda"), mdiLifebuoy], ...(me.isPlatformAdmin ? [["/plataforma", tr("Plataforma"), mdiAdvertisementsOff]] : [])]],
  ];

  return (
    <div className="shell">
      <aside id="menu" className={`sidebar ${open ? "open" : ""}`}>
        <Link to="/" className="brand" style={{ color: "inherit", textDecoration: "none" }}>
          <img src="/logo.png" alt="" /><span><strong style={{ color: "#fff" }}>ChurchApp</strong>{tr("Painel do administrador")}</span>
        </Link>
        <nav aria-label={tr("Menu principal")}>
          {groups.map(([title, links]) => (
            <div key={title}>
              <div className="nav-title">{title}</div>
              {links.map(([to, label, icon, count]) => (
                <NavLink key={to} to={to} end={to === "/"} className="nav-link">
                  <Icon path={icon} /><span className="truncate">{label}</span>
                  {count > 0 && <span className="count" title={tr("Pedidos de entrada")}>{count}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} />
      <div style={{ minWidth: 0 }}>
        <div className="topbar">
          <button type="button" className="icon-btn menu-btn" aria-label={tr("Abrir menu")} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}><Icon path={mdiMenu} /></button>
          <Avatar name={church.name} url={church.logoUrl} />
          <div className="grow">
            {churches.length > 1 ? (
              <select className="input strong" style={{ width: "auto", maxWidth: "100%" }} aria-label={tr("Igreja")} title={tr("A troca também vale para o app")} disabled={switching} value={churchId} onChange={(e) => run(() => switchChurch(e.target.value))}>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : <div className="strong truncate">{church.name}</div>}
          </div>
          <Link to="/notificacoes" className="icon-btn bell" aria-label={unread.data?.count ? tr("Notificações, {0} não lidas", unread.data.count) : tr("Notificações")} title={tr("Notificações")}><Icon path={mdiBellOutline} />{unread.data?.count > 0 && <span className="dot">{unread.data.count > 99 ? "99+" : unread.data.count}</span>}</Link>
          <IconButton icon={dark ? mdiWhiteBalanceSunny : mdiWeatherNight} label={dark ? tr("Usar tema claro") : tr("Usar tema escuro")} onClick={() => setTheme(dark ? "light" : "dark")} />
          <Link to="/perfil" className="row tight me" title={tr("Meu perfil")}><Avatar name={me.name || me.email} url={me.photoUrl} />
            <span className="small user-name"><span className="strong truncate" style={{ display: "block" }}>{me.name || me.email}</span><span className="muted">{ROLE_META[role].label}</span></span></Link>
          <IconButton icon={mdiLogout} label={tr("Sair")} onClick={signOut} />
        </div>
        <main className="content"><Suspense fallback={<Loading />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}

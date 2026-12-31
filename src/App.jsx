import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { Button, ErrorBanner, Loading } from "./components/ui";
import { useAuth } from "./lib/auth";
import Churches, { ChurchGate } from "./pages/Churches";
import Consent from "./pages/Consent";
import Login from "./pages/Login";
import { tr } from "./lib/i18n";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Members = lazy(() => import("./pages/Members"));
const Cells = lazy(() => import("./pages/Cells"));
const CellDetail = lazy(() => import("./pages/CellDetail"));
const Ministries = lazy(() => import("./pages/Ministries"));
const Events = lazy(() => import("./pages/Events"));
const EventForm = lazy(() => import("./pages/EventForm"));
const News = lazy(() => import("./pages/News"));
const Reports = lazy(() => import("./pages/Reports"));
const Repertoires = lazy(() => import("./pages/Repertoires"));
const RepertoireDetail = lazy(() => import("./pages/RepertoireDetail"));
const Songs = lazy(() => import("./pages/Songs"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Schedules = lazy(() => import("./pages/Schedules"));
const Profile = lazy(() => import("./pages/Profile"));
const Help = lazy(() => import("./pages/Help"));
const Platform = lazy(() => import("./pages/Platform"));
const Church = lazy(() => import("./pages/Church"));

function Centered({ children }) {
  return <div className="auth-form" style={{ minHeight: "100vh" }}><div className="stack">{children}</div></div>;
}

export default function App() {
  const { status, error, reload, signOut, churchId } = useAuth();
  if (status === "loading") return <Centered><Loading text={tr("Abrindo o painel...")} /></Centered>;
  if (status === "signed-out") return <Login />;
  if (status === "error") return <Centered><ErrorBanner error={error} onRetry={reload} /><Button variant="outline" onClick={signOut}>{tr("Sair")}</Button></Centered>;
  if (status === "consent") return <Consent />;
  if (status === "denied") return <ChurchGate />;
  return (
    <Routes key={churchId}>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="membros" element={<Members />} />
        <Route path="celulas" element={<Cells />} />
        <Route path="celulas/:id" element={<CellDetail />} />
        <Route path="ministerios" element={<Ministries />} />
        <Route path="eventos" element={<Events />} />
        <Route path="eventos/novo" element={<EventForm />} />
        <Route path="eventos/:id" element={<EventForm />} />
        <Route path="avisos" element={<News />} />
        <Route path="relatorios" element={<Reports />} />
        <Route path="igreja" element={<Church />} />
        <Route path="igrejas" element={<Churches />} />
        <Route path="repertorios" element={<Repertoires />} />
        <Route path="repertorios/:id" element={<RepertoireDetail />} />
        <Route path="musicas" element={<Songs />} />
        <Route path="notificacoes" element={<Notifications />} />
        <Route path="escalas" element={<Schedules />} />
        <Route path="perfil" element={<Profile />} />
        <Route path="ajuda" element={<Help />} />
        <Route path="plataforma" element={<Platform />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

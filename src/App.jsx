import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { mdiShieldLockOutline } from "@mdi/js";
import Layout from "./components/Layout";
import { Button, ErrorBanner, Loading, Tile, useAction } from "./components/ui";
import { useAuth } from "./lib/auth";
import Login from "./pages/Login";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Members = lazy(() => import("./pages/Members"));
const Cells = lazy(() => import("./pages/Cells"));
const CellDetail = lazy(() => import("./pages/CellDetail"));
const Ministries = lazy(() => import("./pages/Ministries"));
const Events = lazy(() => import("./pages/Events"));
const EventForm = lazy(() => import("./pages/EventForm"));
const News = lazy(() => import("./pages/News"));
const Reports = lazy(() => import("./pages/Reports"));
const Church = lazy(() => import("./pages/Church"));

function Centered({ children }) {
  return <div className="auth-form" style={{ minHeight: "100vh" }}><div className="stack">{children}</div></div>;
}

function Denied() {
  const { me, churches, switchChurch, signOut } = useAuth();
  const [busy, run] = useAction();
  return (
    <Centered>
      <Tile icon={mdiShieldLockOutline} />
      <h1>Acesso só para administradores</h1>
      <p className="muted">
        A conta {me.email} não é de um responsável ou administrador da igreja ativa. Peça ao responsável para alterar seu nível de acesso ou continue usando o app.
      </p>
      {churches.map((c) => <Button key={c.id} loading={busy} onClick={() => run(() => switchChurch(c.id))}>Administrar {c.name}</Button>)}
      <Button variant="outline" onClick={signOut}>Entrar com outra conta</Button>
    </Centered>
  );
}

export default function App() {
  const { status, error, reload, signOut, churchId } = useAuth();
  if (status === "loading") return <Centered><Loading text="Abrindo o painel..." /></Centered>;
  if (status === "signed-out") return <Login />;
  if (status === "error") return <Centered><ErrorBanner error={error} onRetry={reload} /><Button variant="outline" onClick={signOut}>Sair</Button></Centered>;
  if (status === "denied") return <Denied />;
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

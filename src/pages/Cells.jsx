import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { mdiAccountGroupOutline, mdiAccountStarOutline, mdiClockOutline, mdiHomeGroup, mdiMapMarkerOutline, mdiPlus } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { cellWhen, matches } from "../lib/format";
import { BRAND } from "../lib/meta";
import { lower } from "../lib/terms";
import CellForm from "../components/CellForm";
import { Async, Badge, Button, Empty, Icon, PageHeader, Search } from "../components/ui";
import { tr } from "../lib/i18n";

const Meta = ({ icon, children }) => children ? <div className="meta"><Icon path={icon} size={16} /><span className="truncate">{children}</span></div> : null;

export default function Cells() {
  const { churchId, terms } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const cells = useLoad(() => api("/cells", { query: { churchId } }), [churchId]);
  const add = <Button icon={mdiPlus} onClick={() => setCreating(true)}>{tr("Cadastrar {0}", lower(terms.cellOne))}</Button>;
  return (
    <>
      <PageHeader title={terms.cells} subtitle={tr("Liderança, participantes e presença.")}>{add}</PageHeader>
      <Async state={cells}>{(all) => {
        const list = all.filter((c) => matches(q, c.name, c.neighborhood, c.city, c.leader?.name, tr(c.type), tr(c.meetingDay)));
        if (!all.length) return <Empty icon={mdiHomeGroup} title={tr("Nenhum cadastro ainda")} action={add}>{tr("Cadastre com dia, horário e liderança. Depois adicione os participantes.")}</Empty>;
        return (
          <>
            <div className="toolbar"><Search value={q} onValue={setQ} placeholder={tr("Buscar por nome, bairro ou liderança")} /><span className="muted small">{tr("Mostrando {0} de {1}", list.length, all.length)}</span></div>
            {list.length ? (
              <div className="grid cards">
                {list.map((c) => (
                  <Link key={c.id} to={`/celulas/${c.id}`} className="card entity linked" style={{ "--c": c.templateColor || BRAND }}>
                    <div className="strip" />
                    {c.photoUrl && <img className="cover" src={c.photoUrl} alt="" loading="lazy" />}
                    <div className="body">
                      <div className="row between"><h3 className="truncate">{c.name}</h3>{c.type && <Badge color={c.templateColor || BRAND}>{tr(c.type)}</Badge>}</div>
                      <Meta icon={mdiAccountStarOutline}>{c.leader?.name || tr("Sem liderança definida")}</Meta>
                      <Meta icon={mdiClockOutline}>{cellWhen(c)}</Meta>
                      <Meta icon={mdiMapMarkerOutline}>{[c.neighborhood, c.city].filter(Boolean).join(", ")}</Meta>
                      <Meta icon={mdiAccountGroupOutline}>{c.membersCount === 1 ? tr("1 participante") : tr("{0} participantes", c.membersCount)}</Meta>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <Empty icon={mdiHomeGroup} title={tr("Nada encontrado")}>{tr("Tente outra busca.")}</Empty>}
          </>
        );
      }}</Async>
      {creating && <CellForm onClose={() => setCreating(false)} onSaved={(c) => navigate(`/celulas/${c.id}`)} />}
    </>
  );
}

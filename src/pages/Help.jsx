import { useAuth } from "../lib/auth";
import { PageHeader } from "../components/ui";
import { version } from "../../package.json";
import { tr } from "../lib/i18n";

export default function Help() {
  const { terms } = useAuth();
  const faq = [
    [tr("Como as pessoas entram na igreja?"), tr("Em Membros, clique em Convidar pessoas e envie o código. A pessoa baixa o app, cria a conta e digita o código. Se a aprovação estiver ligada em Dados da igreja, o pedido aparece para você liberar.")],
    [tr("Como coloco alguém em uma célula?"), tr("Abra {0}, entre no cadastro e use a busca em Participantes.", terms.cells)],
    [tr("Como confirmo minha presença em um evento?"), tr("Abra Minhas escalas, no menu, e escolha Confirmar ou Recusar. Os responsáveis são avisados.")],
    [tr("Como dou acesso para outra pessoa administrar?"), tr("Em Membros, abra a pessoa e mude o nível de acesso para Administrador. Em Ajustes finos dá para ligar ou desligar cada permissão.")],
    [tr("Quem pode criar repertórios?"), tr("O responsável da igreja e quem tiver a permissão Gerenciar repertórios ligada em Ajustes finos.")],
    [tr("Por que um evento ou repertório não aparece para mim?"), tr("Quando ele é restrito a algumas equipes, só quem faz parte delas vê, inclusive administradores.")],
    [tr("Alguém não recebe notificações. O que faço?"), tr("As notificações chegam pelo app. A pessoa precisa permitir notificações do ChurchApp nas configurações do celular e em Configurações, dentro do app.")],
    [tr("Esqueci minha senha. Como recupero?"), tr("Na tela de login, clique em Esqueci minha senha. Se já estiver dentro do site, use Trocar senha por e-mail em Meu perfil.")],
  ];
  return (
    <>
      <PageHeader title={tr("Ajuda")} subtitle={tr("Dúvidas frequentes sobre o ChurchApp.")} />
      <div className="stack lg" style={{ maxWidth: 820 }}>
        <section className="card pad faq">{faq.map(([q, a]) => <details key={q}><summary className="strong">{q}</summary><p className="muted">{a}</p></details>)}</section>
        <section className="card pad row"><img src="/logo.png" alt="" width={48} height={48} style={{ borderRadius: 14 }} /><div><h2>ChurchApp</h2><p className="muted">{tr("Conectando comunidades de fé. Painel web, versão {0}.", version)}</p></div></section>
      </div>
    </>
  );
}

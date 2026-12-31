# ChurchApp: painel do administrador

Site para o responsável ou administrador da igreja fazer a gestão pelo computador. Usa o mesmo back-end e as mesmas contas do app.

## Telas

- **Painel**: números da igreja, pedidos de entrada, próximos eventos, avisos e aniversariantes
- **Relatórios**: presença, visitantes e decisões por mês, com exportação para planilha
- **Membros**: cadastro de pessoas sem conta no app, busca, aprovação de pedidos, convite, nível de acesso, bloqueio e desbloqueio, aniversariantes e exportação
- **Células**: cadastro, participantes e presença nas reuniões
- **Ministérios**: cadastro, equipe e função de cada pessoa
- **Eventos**: cadastro, escala, quem pode ver, fotos e resultados
- **Avisos**: publicação por tipo e público, com data para sair do app
- **Repertórios**: músicas em ordem, tom, links, quem pode ver, player do YouTube e texto para o WhatsApp
- **Catálogo de músicas**: letra, cifra, tom e link, para reaproveitar nos repertórios
- **Minhas escalas**: confirmar ou recusar participação em eventos
- **Notificações**: as mesmas do app
- **Meu perfil**: dados pessoais, foto, tema, senha e exclusão da conta
- **Minhas igrejas**: criar, entrar por código ou busca e trocar a igreja ativa
- **Dados da igreja**: perfil, contribuição (PIX com QR code e banco), termos personalizados e prévia
- **Ajuda** e, só para quem administra o ChurchApp, **Plataforma** (igrejas sem anúncios)

Só entram contas com nível **Responsável** ou **Administrador**. Quem garante isso é o back-end, em cada ação.

Excluir evento e listar ou desbloquear membros dependem da branch `feat/suporte-ao-site` do back-end. Até ela ser publicada, o site avisa que a função depende da atualização do servidor.

## Idiomas

Português, inglês, espanhol e alemão, como no app. O site segue o idioma do navegador (outro idioma abre em inglês) e a pessoa pode escolher na tela de login ou em **Meu perfil**.

- Escreva o texto em português dentro de `tr("...")` e coloque a tradução em `src/lib/locales/{en,es,de}.js`, com o texto em português como chave. Sem tradução, aparece em português.
- Valores com nome no meio usam `{0}`, `{1}`: `tr("Excluir {0}?", nome)`.
- Dia da célula, tipo, função e termos padrão são gravados em português e traduzidos só na tela.

## Rodar no computador

Requer Node 22.

```bash
npm install
npm run dev
```

Abra http://localhost:5173 e entre com a conta do app. **O site já aponta para a API de produção**, então o que você mudar vale para a igreja de verdade. Para usar outra API, copie `.env.example` para `.env.local`.

## Publicar

O projeto está pronto para o Firebase Hosting, no mesmo projeto Firebase do app. O endereço `churchapp-4b45e.web.app` já está autorizado para login.

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

A publicação substitui o que estiver hoje nesse endereço. Em outra hospedagem, publique a pasta `dist`, redirecione todas as rotas para `index.html` e adicione o domínio em Firebase > Authentication > Settings > Authorized domains.

## Organização

- `src/lib`: API, login, termos, permissões e formatação
- `src/components`: componentes de interface e janelas
- `src/pages`: uma tela por arquivo
- `src/styles.css`: cores, tipografia e medidas do Design Manual do ChurchApp

As permissões em `src/lib/meta.js` espelham `src/utils/permissions.js` do app. Mudou lá, mude aqui.

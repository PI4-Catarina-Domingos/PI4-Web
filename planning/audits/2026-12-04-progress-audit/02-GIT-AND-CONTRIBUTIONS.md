# Git e contribuições

## Estado dos repositórios

As referências remotas foram lidas com `ls-remote`/GitHub; não foi feito fetch, pull, merge, rebase, reset, commit ou push. No momento da verificação, todos os cinco worktrees principais estavam limpos, sem conflitos, commits locais por enviar ou diferença entre `main` local e `refs/heads/main` remoto.

| Checkout | Branch | HEAD / remoto main | Estado | Observações |
|---|---|---|---|---|
| `PI4-Database` | `main` | `3c148769` | limpo e sincronizado | merge de 04/12; contém proposta ABD e scaffold Django misturado |
| `PI4-Django` | `main` | `79ae103` | limpo e sincronizado | merge de 04/12; ABD opcional + perfil clínica |
| `PI4-API` | `main` | `e6b288b` | limpo e sincronizado | encomendas; refs de agente de 03/12 não são branch partilhada |
| `PI4-Web` | `main` | `24f3536` | limpo e sincronizado | admin/auth integrados; site público continua em branch |
| `PI4-Mobile-Clinica` (`PI4-Mobile`) | `main` | `6c60e66` | limpo e sincronizado | app única; colaborador é percurso principal |

Não há checkout `D:\GitHub\PI4-Mobile-Colaborador`. `D:\GitHub\PI_4_LAB_Catarina_Domingues` é outro checkout do remoto Web, em `feature/public-website` no commit `797df39`, 21 commits atrás do branch remoto; não representa o estado corrente.

GitHub reportou **0 issues, 0 milestones e 0 PRs abertas ou fechadas** nos cinco repositórios. Assim, não há evidência de atribuição, revisão ou aprovação através da plataforma; os IDs do roadmap são locais.

## Trabalho em branches secundárias

- Web `origin/feature/public-website` em `e5df15f`: site institucional/Dental Couture; não está em `main`.
- Web `origin/tipos-trabalho` em `42fb355`: páginas ligadas à API; o `main` contém um merge de trabalho relacionado, mas o percurso de produção atual continua placeholder.
- API `origin/tipos-trabalho` em `907dc86`: rotas de tipos/trabalhos de João; não integrada em `main`.
- Mobile `origin/feature/mobile-authentication` em `a1b6da9`: branch histórica; o `main` posterior contém uma implementação de auth evoluída.
- Refs `refs/agents/*`/Codex são checkpoints locais/ocultos, não trabalho disponível para integração pela equipa e não entram na contabilização.

## Identidades confirmadas

| Nome completo | Identidade Git observada |
|---|---|
| Daniel Filipe Simões Pereira | `Daniel <dp9069501@gmail.com>` |
| Ana Filipa Lemos da Costa | `anaflcosta2006-bit <anaflcosta2006@gmail.com>` |
| Ana Catarina Barros Caló | `Catarina Caló <pv30249@alunos.estgv.ipv.pt>` |
| Dinis Manuel Alface Alves | `Dinis-Alves1 <diniz.alves05@gmail.com>` |
| João Pedro Teixeira da Silva | `SilvaCDC297 <js161896@gmail.com>` |

## Contribuições por conteúdo

### Daniel Pereira

- BD: migrations iniciais/auth/doctors, hardening de privilégios, migrator/testes, inventário e propostas ABD.
- Django: fundação, auth Web/Mobile, users, collaborators, doctors, hardening, API operacional de leitura e integração opcional da view ABD.
- Web: contrato/arquitetura, planeamento, autenticação, três páginas administrativas e consolidação.
- Mobile: autenticação/perfil reais, cliente API, workspace/capabilities, base de produção, branding e testes.
- Distinção: muitos commits são de implementação e integração; commits de merge não provam autoria de todo o conteúdo integrado.

### Ana Costa

- Encomendas: migration de works opcionais/order status, serviço/rotas/testes Node, `ordersApi` e alterações Web.
- Django: perfil de clínica, auth CLINIC, doctors/patients derivados, testes e documentação de mapping.
- Conteúdo/design: execução WEB-01/02, manual e ativos Atelier.
- Mobile: protótipo clínica, testes e ativos/splash/launcher.
- A conclusão dos fluxos não pode ser inferida apenas destes commits: Node não é o backend ativo e o protótipo clínica não é o entrypoint.

### Ana Caló

- BD: `003_clinics_profile.sql` e queries de relatórios de clínicas/clientes.
- Node: módulo de clínicas (router/service/validation), ligação parcial e testes.
- Mobile: uma contribuição histórica de configuração Gradle; outras participações não têm evidência Git suficiente nesta janela.
- A implementação Node de clínicas tem um defeito de montagem no servidor atual; isso é estado do produto, não inferência sobre esforço.

### Dinis Alves

- Web: commit `df677d1` com um protótipo amplo em `src/App.tsx`, incluindo ecrãs e fixtures que foram posteriormente preservados mas retirados do percurso de produção.
- Não foi encontrada evidência Git recente suficiente de implementação de pacientes, DB ou API nas tarefas oficialmente atribuídas. Estado: **POR CONFIRMAR**, sem assumir ausência de trabalho fora do Git.

### João Silva

- API: branch `tipos-trabalho` com rotas de tipos de trabalho e trabalhos.
- Web: branch/commit `42fb355` com páginas `TiposTrabalho` e `Trabalhos` e cliente API.
- O código está disponível remotamente, mas não está funcionalmente ligado ao backend Django/percurso principal; integração, persistência e testes continuam pendentes.

## Contribuições partilhadas e fora do Git

Ativos de marca, conteúdos, Figma/protótipos e notas de cliente podem ter trabalho partilhado. Só se atribuiu autoria quando um commit, ficheiro nominal ou planeamento o suportava. Não foi encontrada uma exportação Figma com histórico de autoria; essa dimensão fica **POR CONFIRMAR**. O número de commits não foi usado como métrica de progresso.


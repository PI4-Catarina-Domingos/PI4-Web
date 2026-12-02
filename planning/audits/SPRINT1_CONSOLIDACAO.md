# Sprint 1.1 - Consolidacao Tecnica e Pedagogica

Data: 18/11/2026

## 1. Resumo executivo

Foi realizada uma auditoria exclusivamente local da Sprint 1 de autenticacao. A implementacao foi preservada. Foram consultados os materiais academicos encontrados em `D:\TDM` e `D:\GitHub`, limitados a AI3, ABD, ADM e PI4.

Conclusoes principais:

- PI4-Web esta sincronizada com `origin/main` e tem duas alteracoes rastreadas mais um README criado.
- PI4-API nao tem commits locais. Após `git fetch`, o remote `origin` não apresentou referências/branches visíveis nesta máquina. Os ficheiros da API e artefactos locais aparecem como não rastreados.
- PI4-Database esta numa arvore com um commit local e uma migração 002 nao rastreada. Branch local esta uma alteracao adiantada e uma atrasada em relacao ao remoto conhecido, sem sincronizacao realizada.
- A implementacao autentica utilizadores reais, gera sessoes opacas, revoga sessoes e determina os perfis ADMIN, COLLABORATOR e CLINIC.
- A validacao pratica local passou em 18 testes automatizados: 7 testes de regressao e 11 testes de integracao.
- Os testes browser passaram para ADMIN, COLLABORATOR, CLINIC Alfa e CLINIC Beta, credenciais invalidas, reload, logout, revogacao, expiracao, acesso sem autenticacao, isolamento clinico e indisponibilidade da API.
- As rotas de encomendas permanecem bloqueadas por 503.
- A autenticacao Mobile ainda nao existe. Foi encontrado um repositório Flutter unico oficial em `D:\GitHub\PI4-Mobile-Clinica`, mas a aplicacao atual usa apenas login e dados demonstrativos.

Nao foram executados fetch, pull, commit, push, merge, rebase, alteracoes remotas, migracoes no DIESTGV, modificacoes de codigo, migracoes existentes ou dados da aplicacao nesta auditoria.

## 2. Matriz de alinhamento pedagogico

Legenda:

- Aplicado: o conhecimento foi confirmado por codigo e evidencia local.
- Parcialmente aplicado: existe implementacao ou exemplo, mas nao cobre o conhecimento integral.
- Nao aplicado: nao existe implementacao local correspondente.
- Nao aplicavel: o tema nao pertence ao recorte atual.

### 2.1 ABD

| Conhecimento | Fonte academica encontrada | Evidencia no PI4 | Estado | Relevancia para defesa |
|---|---|---|---|---|
| Modelacao relacional | Migracao PostgreSQL local e materiais ABD de fichas | `PI4-Database/migrations/001_order_capture.sql`; `PI4-Database/migrations/002_auth_sessions.sql` | Aplicado | PK/FK, cardinalidades e entidade de sessao |
| Constraints e integridade referencial | Conteudos e SQL existente em `D:\TDM\ABD` | Migracao 002, linhas 3-39, e migracao 001 | Aplicado | Explicar CHECK, UNIQUE, PK, FK e ON DELETE |
| PostgreSQL e SQL | PostgreSQL 18.4 validado localmente | Migrations, consultas de validacao e testes persistencia | Aplicado | Demonstrar SQL real e validacao isolada |
| Vistas | Nao foi encontrado material local de vistas correspondente ao PI4 | Nenhuma implementacao | Nao aplicado | Conhecimento futuro, nao alegar que existe |
| Funcoes PL/pgSQL | Migracao 001 contem funcoes locais | `001_order_capture.sql`: gatilhos de integridade | Parcialmente aplicado | Definir claramente o que sao triggers e funcoes |
| Triggers | Migracao 001 contem triggers e constraint triggers | `ensure_order_has_works`, `ensure_work_has_stages`, snapshot e stage locks | Aplicado | Definir transacao diferida e preservacao historica |
| Transacoes | Node-pg e migracao runner usam transacoes | `PI4-API/test/persistence.test.ts`; `PI4-Database/scripts/migrate.mjs` | Aplicado | Explicar BEGIN/COMMIT/ROLLBACK e atomicidade |
| Roles e permissoes PostgreSQL | Conteudo nao identificado em fonte ABD local adicional | `pi4_runtime` foi criado localmente; as permissoes da aplicacao nao sao um role com policy per-object | Parcialmente aplicado | Separar papel SQL de papel funcional da aplicacao |
| MongoDB | `TDM/ABD/ABD_Ficha9/README.md` e `ficha9.mongodb.js` | Nao aplicado ao PI4; PI4 usa PostgreSQL | Nao aplicavel | Pode explicar a diferenca entre MongoDB e relacional |

O ficheiro `D:\TDM\ABD\abd_30229.sql` continha apenas uma consulta a tabelas de uma ficha, nao uma fonte completa de todos os temas. O Ficha 9 encontrada refere MongoDB, nao PostgreSQL. Portanto, nao foi inventado um conjunto completo de exercicios ABD.

### 2.2 AI3

A pesquisa local encontrou material AI3 no repositorio `D:\GitHub\AI3-2026-2027`, nomeadamente o guia do estudante e exercicios/auditorias de sprint. Nao foi encontrado um indice academico completo que permita atribuir obrigatoriamente todos os temas abaixo a uma ficha numerada. Esses temas sao classificados apenas com base no trabalho e nos materiais efetivamente existentes.

| Conhecimento | Fonte academica encontrada | Evidencia no PI4 | Estado | Relevancia para defesa |
|---|---|---|---|---|
| React/TypeScript frontend | Guia AI3 e codigo React existentes no PI4 | `PI4-Web/src/App.tsx`, `src/auth.ts` | Aplicado | Explicar estado, effects, formularios e login |
| Backend Express/TypeScript | Repositorio AI3 e exercicios Node/Express locais | `PI4-API/src/app.ts`, `server.ts`, `auth-router.ts` | Aplicado | Explicar routers, middleware e async |
| APIs REST | Contrato arquitetural PI4 e exercicios do repositorio AI3 | Endpoints `/auth/login`, `/auth/session`, `/auth/logout`, `/auth/clinics/:id` | Aplicado no recorte | Diferenciar implementado de contrato futuro |
| HTTP, JSON e cookies | Material de API/auditoria local | Requests browser/Express, HttpOnly, SameSite, JSON | Aplicado | Explicar status 401/403/404/503 e cookies |
| Autenticacao por sessao | Sprint 1, README da API e API-CONTRACT | `AuthService.login/current/logout`, cookie opaco | Aplicado | Nucleo da defesa AI3 |
| Hash seguro de passwords | Implementacao e auditoria tecnica | `auth.ts`, scrypt, salt e timingSafeEqual | Aplicado | Explicar que o servidor compara hashes |
| Middleware de autenticacao | Express implementado no PI4 | `requireIdentity`, `requireRoles` | Aplicado | Explicar composicao de middleware |
| Autorizacao por perfil | Testes browser e API | ADMIN/COLLABORATOR/CLINIC | Aplicado | Diferenciar perfil de permissoes |
| Isolamento entre tenants/clinicas | Testes reais e teste PostgreSQL | Verificacao propria=200, outra clinica=404 | Aplicado no endpoint disponivel | Explicar object-level authorization |
| Validacao de dados | Zod e scripts | `auth-router.ts`, `validation.ts` | Aplicado | Explicar validacao de corpo e parametros |
| Tratamento consistente de erros | DomainError/errorHandler | `errors.ts`, `app.ts` | Aplicado | Explicar codigos e requestId |
| Persistencia PostgreSQL | node-postgres e migrations | Pool, queries parametrizadas e transacoes | Aplicado | Explicar SQL parametrizado e pool |
| CORS/CSRF/Origin | Implementacao current-origin | `requireSameOrigin` | Aplicado no recorte Web | Explicar que Mobile necessita adaptacao |
| Refresh tokens | Contrato API ainda o contempla | Implementacao usa uma sessao unica sem refresh | Parcialmente aplicado | Nao apresentar refresh como implementado |
| OpenAPI | Repositorio AI3 referencia auditorias API; contrato PI4 ainda Markdown | `planning/architecture/API-CONTRACT.md` nao corresponde integralmente ao codigo | Nao aplicado integralmente | Definir como trabalho futuro |
| Service workers, offline e idempotencia | Encontrados no repositorio AI3, material de exercicios | Nao implementado no PI4 atual | Nao aplicavel nesta Sprint | Reservar para exercicios futuros |

O guia AI3 encontrado prova Git, forks, branches e Pull Requests. Os ficheiros de sprint existentes sao evidencias de exercicios da disciplina, nao alteracoes do PI4. Nenhuma tecnologia foi considerada obrigatoria apenas por aparecer em dependencias de terceiros.

### 2.3 ADM

Fonte academica encontrada: `D:\TDM\ADM\Projetos\adm_ficha4\FICHA4.md`, PDF local da ficha, exercicios 2 e 3 e evidencias. Foi lida a documentacao do projeto de aprendizagem existente.

| Conhecimento | Fonte academica, ficha ou exercicio | Evidencia no PI4 Mobile | Estado | Relevancia para defesa |
|---|---|---|---|---|
| Dart e Flutter | Ficha 4 ADM | Aplicacao Flutter existente em `PI4-Mobile-Clinica` | Aplicado no Mobile demonstrativo | Explicar Widgets, State, Material 3 |
| Widgets, layouts e formularios | Ficha 4, Exercicios 2 e 3 | `login_page.dart`, `workspace.dart`, `work_pages.dart` | Aplicado | Explicar composicao e controlo de formularios |
| Navegacao go_router | Ficha 4, exercicio 3, `defrotas.dart` | Mobile PI4 usa enum `MobilePage` e PopScope | Parcialmente aplicado | go_router ainda nao usado no PI4 |
| Navegacao Android e gesto Voltar | Ficha 4 ADM | `Workspace` usa `PopScope` e navegacao interna | Aplicado | Explicar comportamento do botao/back stack |
| Gestao de estado | Ficha 4; StatefulWidget | `setState`, StatefulWidgets no app demonstrativo | Aplicado | Explicar estado local e limites |
| Formularios e validacao | Ficha 4/login local | `LoginPage` valida formato minimo e password nao vazia | Parcialmente aplicado | A validacao ainda e demonstrativa |
| Comunicacao com APIs | Nao aplicado em fonte ADM encontrada nesta auditoria | Pubspec nao tem http/dio; login nao chama API | Nao aplicado | Trabalho central da Sprint 2 |
| Armazenamento seguro | Nao encontrado como requisito efetivo na fonte ADM | Nao existe secure storage | Nao aplicado | Necessario para adaptar autenticacao Mobile |
| Testes de widgets e dominios | Ficha 4 e testes Flutter existentes | `test/widget_test.dart`, `test/production_test.dart` | Aplicado | Definir o que e testado, sem confundir com API |

A Ficha 4 trata de login demonstrativo e go_router. Nao acrescenta por si so autenticacao real, armazenamento seguro, HTTP ou perfil clinico. Essas partes devem ser justificadas pela implementacao/API e nao apresentadas como conteudos aprovados da ficha.

### 2.4 Relevancia transversal

- SQL e integridade: explicar migrações, constraints, FKs e transacoes.
- REST/HTTP: explicar cookies, JSON, status e contratos implementados.
- Seguranca: explicar hash, timing-safe verification, token hash e HttpOnly.
- Frontend: explicar loading, estado nao autenticado, expired, unavailable e rota protegida.
- Mobile: explicar StatefulWidget, estado local, go_router futuro e separacao de perfis no mesmo app.
- Git: explicar estado, branch, remotos e divergencia sem corrigir automaticamente.

## 3. Estado Git dos repositorios

### 3.1 PI4-Web

- Branch: `main`.
- Relacao com remoto: igual ao `origin/main` no ultimo estado local conhecido.
- Remoto: `origin` aponta para `https://github.com/PI4-Catarina-Domingos/PI4-Web.git`.
- Historico local conhecido: cinco commits recentes identificados, incluindo `dac2ab4` “Add authenticated sessions and revise PI4 plans”.
- Alteracoes rastreadas:
  - `src/App.tsx`: alteracao de identidade CLINIC.
  - `src/auth.ts`: erros invalid/expired/unavailable.
- Nao rastreado:
  - `README.md`.
- Ignorados:
  - `dist/`, `node_modules/`.
- Identidade Git:
  - nome `Daniel`
  - email `dp9069501@gmail.com`
- Arquitetura local preservada em `planning/architecture/`.

A presenca de um README criado nesta sprint nao prejudica os ficheiros existentes de arquitetura.

### 3.2 PI4-API

- Branch: `main`.
- Estado: no commits yet; nao existe branch/commit local com o nome principal.
- Remoto configurado:
  - `origin` aponta para `https://github.com/PI4-Catarina-Domingos/PI4-API.git`.
- `git fetch --prune origin` foi executado.
- Não foram devolvidos HEAD/branches pelo remoto nesta máquina; não é possível comparar a árvore local com um commit remoto visível sem mais dados ou autenticação.
- Historico local: inexistente.
- Estado de trabalho:
  - todos os ficheiros principais, `.env.example`, `.gitignore`, README, package.json, package-lock, src, scripts e testes aparecem nao rastreados.
- Ignorados:
  - `.env`
  - `node_modules/`
  - `.test-postgres/`
  - `dist/`
- `.env` confirmado pelo output de `git check-ignore`.
- Nao foram encontrados `.env` ou dados sensiveis rastreados nesta auditoria.

Confirmacao especial: o repositório nao deve ser considerado uma base com commits locais confirmados. Qualquer commit futuro cobriria todo o projeto nao rastreado atual e deve ser aprovado.

### 3.3 PI4-Database

- Branch: `main`.
- Historico local: `bfac1d0` “Add local order-capture database migrations”.
- Relacao conhecida com remoto: `ahead 1, behind 1`.
- Remoto configurado:
  - `origin` aponta para `https://github.com/PI4-Catarina-Domingos/PI4-Database.git`.
- `git fetch --prune origin` devolveu `492739e estrutura`.
- Não existe base comum conhecida entre `bfac1d0` e `492739e`; os dois ramos têm histórias independentes observadas.
- `bfac1d0` é local e introduz `001_order_capture.sql`, runner, package e README.
- `492739e` é remoto e contém Django/estrutura Django: `manage.py`, `labatorio_core`, `backoffice_lab`, `portal_clinica` e `templates`.
- A comparação direta indica que publicar por integração simples substituiria ou removeria uma das estruturas. Não foi resolvida.
- Nao rastreado:
  - `migrations/002_auth_sessions.sql`.
- Ignorado:
  - `node_modules/`.
- Nao foi executada sincronizacao nem alterado o historico.

A divergencia nao foi resolvida porque exigiria fetch, merge/rebase/pull ou decisao de integracao.

### 3.4 Segredos e artefactos

Risco observado:

- `.env` da API existe apenas localmente e esta ignorado.
- Nao foram encontrados `node_modules`, dist, `.test-postgres` ou `.env` em planos futuros de commit da auditoria.
- A password administrativa fornecida nao foi escrita no `.env` nem no Git.
- Nomes de contas ficticias e IDs sintéticos nao sao credenciais reais.
- A migration 002 nao contem passwords.

Verificacao adicional necessaria antes de um futuro commit: executar `git ls-files` em `.env`, `node_modules`, dist, `.test-postgres` e ficheiros com strings de password.

## 4. Riscos e problemas encontrados

### 4.1 Risco Git alto: PI4-API sem base de commits local

Os ficheiros parecem completos, mas nao existe commit local. Um commit acidental sem verificacao poderia criar uma “importacao” artificial ou incluir ficheiros indevidos.

Mitigacao: antes de qualquer commit futuro, listar o ficheiro a preparar e confirmar `git ls-files` e `git check-ignore`.

### 4.2 Risco Git medio: PI4-Database divergente

Migração 002 nao rastreada coexistindo com historico divergente.

Mitigacao: nao resolver por pull/reset/rebase. Primeiro decidir o repositorio remoto autorizado e verificar o commit remoto sem ferramentas de implementacao.

### 4.3 Contrato desalinhado

`planning/architecture/API-CONTRACT.md` ainda descreve:

- access 15 minutos;
- refresh token de 7 dias;
- bearer Mobile;
- CSRF;
- password reset, activations e endpoints de recurso.

A implementacao atual usa:

- cookie HttpOnly unico;
- validade absoluta de 30 minutos;
- sem refresh;
- sem Bearer;
- sem CSRF;
- Origin same-origin em POST;
- sem password reset/activations.

Esta diferenca nao e um bug isolado: o contrato futuro esta mais amplo do que o recorte implementado.

### 4.4 Mobile

A aplicacao Mobile local usa dados demonstrativos e nao tem:

- HTTP;
- API;
- login real;
- persistencia segura;
- go_router;
- interface CLINIC;
- armazenamento de cookie.

O app atual esta focado em COLLABORATOR. A Sprint 2 nao pode alterar apenas o login sem adaptar navegacao e autenticacao ao perfil.

### 4.5 Decisoes provisórias

- D01: uma role por conta e uma clinica por conta foram pressupostos provisórios.
- D15: sessao absoluta de 30 minutos e cookie Web sao pressupostos provisórios.
- A migração 002 nao transforma estas provisoes em aprovacoes definitivas.
- D11/D12 continuam bloqueantes para infraestrutura e dados reais.

### 4.6 Limitações

Nao foi executada uma espera real de 30 minutos. A sessao expirada foi criada ao alterar `expires_at` no banco de testes.

Nao foram testadas todas as dimensoes dos browser e Mobile. A suite browser nao executou o fluxo clinico no interface completo demonstrativo, apenas o perfil CLINIC existente.

Nao existem evidencias locais de um ficheiro academico ABD com vistas, PL/pgSQL ou roles completos. A implementacao pode ser explicada, mas nao inventada como aprendizagem obrigatoria.

## 5. Plano de commits

Nenhum commit foi criado nesta auditoria.

### 5.1 PI4-Web

Commit individual recomendado:

- Mensagem: `feat: integrate Sprint 1 authentication in Web`
- Ficheiros:
  - `src/App.tsx`
  - `src/auth.ts`
- Finalidade:
  - recuperar sessao;
  - login/logout;
  - estados invalid/expired/unavailable;
  - reconhecimento de perfis.
- Dependencias:
  - API de autenticacao implementada;
  - cookie same-origin.
- Riscos/verificacao:
  - confirmar build e typecheck;
  - não incluir dist/node_modules;
  - nao confundir dados demonstrativos com dados reais.

Commit documental recomendado, separado:

- Mensagem: `docs: add local Web run instructions`
- Ficheiro:
  - `README.md`
- Finalidade:
  - explicar `8443`, proxy `/api` e servidor `3001`.
- Dependencia:
  - README da API e configuracao Vite.
- Risco:
  - nao incluir credenciais.

Alteracoes de arquitetura preexistentes nao devem ser misturadas nesse commit de autenticacao.

### 5.2 PI4-API

Como nao existem commits locais, nao e seguro criar automaticamente um segundo ou terceiro commit sem conhecer o historico remoto localmente.

Opcao recomendada, sujeita a aprovacao:

- Commit de baseline:
  - Mensagem: `feat: add PI4 API with authentication and order capture foundation`
  - Abrange: todos os ficheiros atuais nao rastreados do projeto, excluindo `.env`, node_modules, dist e `.test-postgres`.
  - Finalidade: registrar a implementacao existente como baseline.
  - Dependencias: verificar o remoto remoto antes de criar/associar commits.
  - Risco: este commit provavelmente inclui trabalho preexistente e trabalho dos colegas; nao aumentar artificialmente o numero de commits.

Alternativa mais precisa, apenas apos existir baseline:

- Commit de autenticacao:
  - Mensagem: `feat: implement opaque authentication sessions`
  - Ficheiros: `src/auth.ts`, `src/auth-router.ts`, testes relacionados e README.
- Commit de persistencia/recorte:
  - Mensagem: `feat: add order-capture foundation`
  - Ficheiros: order service/router/validation e migrations integration scripts.
- Commit so deve ser criado depois de definir a autoria real de cada ficheiro.

Nao criar commits neste momento. Os ficheiros nao rastreados sao preservados.

### 5.3 PI4-Database

Commit recomendado apos decidir divergencia:

- Mensagem: `feat: add authentication session schema`
- Ficheiro:
  - `migrations/002_auth_sessions.sql`.
- Finalidade:
  - tabelas users, roles, memberships, collaborator permissions e auth_sessions.
- Dependencias:
  - resolver historico divergente sem apagar a migracao 001.
- Riscos/verificacao:
  - migracao executada em PostgreSQL isolado;
  - nao incluir dados reais;
  - nao migrar DIESTGV.

Nao criar commit nesta fase.

### 5.4 PI4-Mobile

Nao fazer commit do estado atual como “autenticacao Mobile”. O app demonstrativo deve permanecer separado da implementacao real futura.

## 6. Documentacao a atualizar

### 6.1 Ajustes em API-CONTRACT.md

Separar claramente entre:

- contrato implementado;
- contrato proposto;
- decisoes pendentes.

O documento atual deve indicar, pelo menos:

1. No recorte atual, nao existem refresh tokens.
2. Mobile nao usa cookies/Bearer nesta implementacao.
3. Web usa `pi4_session` HttpOnly.
4. Sessao atual dura 30 minutos em expiracao absoluta provisionária.
5. Sem password reset/activation nesta Sprint.
6. Sem OpenAPI executavel final.
7. `POST /auth/login` nao recebe `clientType`.
8. A resposta atual devolve `{ data: { user, expiresAt } }`.
9. `/auth/session` devolve `{ data: { user } }`.
10. `/auth/logout` devolve 204.
11. `/auth/clinics/:clinicId` existe como recurso de validacao, nao como modulo completo de clinics.

### 6.2 Ajustes no README da API

O README ja descreve o estado atual, mas deve continuar a indicar:

- a API nao aplica migrations ao arrancar;
- a configuracao local `pi4_*`;
- o cookie e o limite de 30 minutos;
- o 503 das rotas de encomendas;
- que 18 testes e browser sao evidencias desta implementacao.

### 6.3 Ajustes nos ficheiros de arquitetura

`D01` e `D15` devem continuar marcados como pendentes. Qualquer texto que descreva o pressuposto provisório como aprovacao deve ser corrigido apenas numa sprint futura.

## 7. Preparacao da Sprint 2

### 7.1 Estado Mobile encontrado

O repositorio local `D:\GitHub\PI4-Mobile-Clinica` esta numa branch `main`, com commit `d3675c9`, atrasado em relacao ao remoto conhecido. E uma aplicacao unica Flutter/Android:

O `git fetch` confirmou `origin/main` em `b6954aa Update gradle.properties`, descendente imediato de `d3675c9`. Isto significa que o trabalho Mobile do colaborador já está local e o remoto adicionou apenas `mobile_colaborador/android/gradle.properties` nesse estado observado. Não foi feito pull.

- nome: `mobile_colaborador`;
- perfil atual demonstrativo: COLLABORATOR;
- login local;
- dados de producao locais;
- setState;
- PopScope;
- sem go_router no app principal;
- sem HTTP;
- sem storage seguro;
- sem interface CLINIC implementada.

Outro workspace em `PI_4_LAB_Catarina_Domingues` contem app web, um Flutter e uma branch de feature. Foi identificado como workspace alternativo, nao como repositorio oficial de Mobile.

### 7.2 Adaptacao da API para Mobile

A API atual nao pode aceitar o app Mobile como esta:

- Cookies nao sao uma garantia segura entre todos os clientes Mobile.
- A Vite restringe a mesma origem.
- `requireSameOrigin` bloqueia POST sem Origin/Host correspondentes.
- Mobile precisa de transporte definido, armazenamento seguro e expiracao.

Nao implementar isto nesta auditoria.

Opcao futura a validar:

- POST login Mobile recebe email/password/clientType MOBILE.
- API devolve um token opaco Bearer e expira-o.
- Token pode ser associado a uma sessao da tabela atual.
- Flutter guarda o token em flutter_secure_storage.
- Cada request envia Authorization.
- Logout revoga a sessao pelo token Bearer.
- Rotas protegidas nao dependem de headers de perfil.
- Perfil e clinicId continuam a ser obtidos da sessao e da BD.

Se a decisao D15 exigir refresh:

- separar access 15 minutos e refresh 7 dias;
- persistir hashes/familias;
- implementar rotacao;
- definir armazenamento seguro e revogacao concorrente.

Essas decisoes ainda nao estão aprovadas.

### 7.3 Navegacao Flutter

Com base na Ficha 4 ADM, a Sprint 2 pode manter uma unica aplicacao e usar:

- login;
- splash/restauro de sessao;
- router autenticado;
- redirect por perfil;
- interfaces COLLABORATOR e CLINIC no mesmo projeto;
- go_router para rotas com nome;
- provider/Riverpod/ChangeNotifier apenas se aprovado pela equipa;
- widgets separados por perfil.

A navegacao deve usar a identidade real da API, nao um seletor visual de perfil.

### 7.4 Estado seguro

- nao guardar password.
- guardar token apenas em secure storage.
- nao guardar role como autorizacao local definitiva.
- validar role/permissoes no servidor.
- limpar a interface ao logout.
- impedir regressao de dados entre utilizadores.
- resolver perda de rede sem dados ficticios apresentados como reais.

## 8. Checklist de fecho da Sprint 1

- [x] Migracoes 001/002 validadas em PostgreSQL local.
- [x] Utilizadores reais da base usados no login.
- [x] Hash seguro implementado.
- [x] Sessao opaca implementada.
- [x] Sessao atual implementada.
- [x] Logout e revogacao implementados.
- [x] Expiracao implementada.
- [x] Middleware e perfis implementados.
- [x] Isolamento de clinica testado no recurso disponivel.
- [x] React conectado a API.
- [x] Sessao restaurada apos reload.
- [x] Logout React implementado.
- [x] Estados invalid/expired/unavailable implementados.
- [x] 7 testes de regressao aprovados.
- [x] 11 testes de integracao aprovados.
- [x] API/Web typecheck e build aprovados.
- [ ] Mobile autenticacao integrada.
- [ ] Contrato OpenAPI executavel aprovado.
- [ ] Refresh implementado e aprovado.
- [ ] D01 e D15 aprovados definitivamente.
- [ ] Rotas de encomendas desbloqueadas.
- [ ] Deploy/DIESTGV autorizado.
- [ ] Divergencias Git resolvidas.

## 9. Conhecimentos que preciso dominar para as defesas

### ABD

- Criar um diagrama ER e justificar cardinalidades.
- Explicar PK, FK, UNIQUE, CHECK e indexes.
- Explicar o role de aplicacao no PostgreSQL e separar role SQL de perfil funcional.
- Executar transacoes, transacao diferida e rollback.
- Ler e explicar trigger, constraint trigger e função PL/pgSQL.
- Explicar uma vista apenas se existir no projeto; nao afirmar a existencia sem implementacao.
- Explicar porque o isolamento clinico nao vem apenas da FK.

### AI3

- Explicar o fluxo HTTP login/cookie/session/logout.
- Definir HttpOnly, SameSite, Secure, Origin e CSRF.
- Demonstrar 401, 403, 404, 503 e 422 sem expor detalhes internos.
- Explicar scrypt, salt, timingSafeEqual e armazenamento apenas do hash da sessao.
- Ler o middleware e explicar a ordem de execucao.
- Explicar que a UI nao define autorizacao.
- Demonstrar login, reload, logout e API indisponivel no browser.
- Explicar as diferencas entre evidencia, demonstracao e decisao pendente.

### ADM

- Explicar StatefulWidget, setState, TextEditingController e disposicao.
- Explicar o que go_router faz e por que o app atual ainda nao o usa.
- Explicar navegação por enum vs route-based navigation.
- Explicar como o app devolve role, clinicId e permissoes da API.
- Explicar flutter_secure_storage sem afirmar que ja esta implementado.
- Explicar como evitar navegacao e dados privados apos logout.
- Explicar os testes unitarios/widgets e a sua cobertura real.

### Git e defesa tecnica

- Distinguir branch atual, remoto, ahead/behind e divergencia.
- Explicar por que PI4-API nao tem commits locais.
- Explicar por que a migration 002 nao esta rastreada.
- Explicar por que nao se faz fetch/pull neste recorte.
- Mostrar que `.env`, node_modules, dist e `.test-postgres` nao fazem parte dos futuros commits.
- Explicar a sequencia de commits sem afirmar que foi criada nesta auditoria.

## 10. Conclusao

A Sprint 1 esta tecnicamente consolidada no ambito local, mas nao fechada para o Mobile nem para homologacao definitiva. Os commits e correcoes ficam aguardando aprovacao. A implementacao atual deve ser defendida como resultado de login/sessoes/perfis Web/API, nao como modelo completo de autenticacao/refresh ou como implementacao de encomendas.

# PI4 — Recovery & Implementation, Sprints 0, 0.5 e 1

Data de validação: 30 de novembro de 2026  
Âmbito: infraestrutura de desenvolvimento, remoção de simulação no percurso normal e gestão administrativa de utilizadores

## Resultado executivo

O Django principal está ligado à **Neon development**, base `neondb`, schema `pi4`, branch `br-icy-hall-bjuudymk`. O health direto e o health pelo proxy Vite devolvem HTTP 200 e `environment=neon-development`.

A Neon development foi populada de forma transacional com as contas sintéticas ADMIN, COLLABORATOR e CLINIC, uma clínica TESTE, a membership da conta clínica e as permissões do colaborador. Os três perfis autenticam, recuperam e revogam a sessão no Django e pelo proxy. Todos os ensaios deixaram zero sessões ativas na Neon.

O Backoffice passou a ter uma área **Utilizadores** persistente. O fluxo validado é React → Django → ORM → PostgreSQL → resposta real → nova consulta da interface. As restantes áreas sem backend deixaram de apresentar dados ou operações simuladas no percurso autenticado normal.

## Recuperação da execução interrompida

Foram inspecionados os cinco repositórios e os ficheiros temporários da execução anterior. Não foi feita uma reversão global.

### Trabalho preservado

- Compatibilidade scrypt Node/Django e autenticação Web/Mobile.
- Health real com consulta à base de dados e renderer JSON.
- Seleção de base `local`, `neon` e `test` em `config/database.py`.
- Bloqueio de testes automatizados a SQLite isolado em memória.
- Guard de projeto/branch Neon em cada nova ligação.
- Proxy Vite configurável apenas para portas locais.
- Models `managed=False`, incluindo o trabalho já existente de médicos.
- Auditoria anterior em `planning/audits/2026-11-30-estado-real-pi4.md`.

### Ficheiros temporários

O diretório temporário `PI4-neon-audit-2d7afb37cc6e` continha os scripts e resultados de comparação. Os scripts foram revistos antes de voltar a executar. A primeira verificação desta execução recusou corretamente um endpoint diferente. Uma verificação posterior revelou um falso negativo no teste do schema porque a ligação direta ainda estava em `public` antes de o Django aplicar `search_path=pi4,public`. O helper foi corrigido, repetido e confirmou a branch autorizada. Nenhuma escrita ocorreu nos ensaios recusados.

As instâncias temporárias nas portas 8001 e 8445 foram terminadas após a promoção da ligação validada para 8000/8443. A janela protegida terminou e não ficou nenhum prompt pendente.

## Sprint 0 — Neon development

### Identidade da ligação

| Propriedade | Valor validado |
| --- | --- |
| Projeto | `pi4_dev` |
| Project ID | `withered-term-06684353` |
| Branch | `development` |
| Branch ID | `br-icy-hall-bjuudymk` |
| Base / schema | `neondb` / `pi4` |
| TLS | Certificado validado com `verify-full` e channel binding obrigatório |
| Django principal | Neon development, porta 8000 |
| Proxy principal | Vite 8443 → Django 8000 |

A connection string direta foi guardada como variável de utilizador Windows `NEON_DATABASE_URL`, não num ficheiro versionado. Também ficaram definidas as variáveis não secretas de branch e bundle CA. O `.env` continua ignorado pelo Git.

### Comparação do schema

| Catálogo | Local `pi4_dev` | Neon development | Divergência |
| --- | ---: | ---: | --- |
| Tabelas | 14 | 12 | `doctors` e `doctor_clinics` só no local |
| Colunas | 56 | 45 | 11 colunas das duas tabelas de médicos |
| Constraints | 58 | 48 | 10 constraints das tabelas de médicos |
| Índices | 25 | 21 | 4 índices das tabelas de médicos |
| Triggers | 7 | 7 | Iguais nas tabelas comuns |
| Funções | 4 | 4 | Iguais |
| Views | 0 | 0 | Sem divergência |

As tabelas de autenticação `users`, `user_roles`, `clinic_memberships`, `collaborator_permissions`, `auth_sessions` e `clinics` são compatíveis nas duas bases, incluindo colunas, constraints, índices e triggers relevantes.

Migrações aplicadas:

- Local: `001_order_capture.sql`, `002_auth_sessions.sql`, `003_doctors.sql`.
- Neon development: `001_order_capture.sql`, `002_auth_sessions.sql`.
- Não aplicadas: `003_clinics_profile.sql` e `004_order_optional_works.sql`.

Não foi aplicado SQL estrutural. A ordem concorrente de dois ficheiros `003_*` deve ser resolvida com os responsáveis de BD antes de qualquer migração adicional.

### Roles PostgreSQL

- Local: `pi4_runtime` e `pi4_migrator` existem, mas `pi4_runtime` ainda tem privilégios superiores ao mínimo desejável.
- Neon: a credencial disponível usa `neondb_owner`, com privilégios de owner, `CREATEDB` e `CREATEROLE`.
- Pendente: criar na Neon um role de runtime com apenas CONNECT, USAGE e DML necessário nas tabelas da aplicação. Esta alteração requer coordenação de infraestrutura e não foi feita unilateralmente.

### Seed e estado final

O seed usa scrypt no formato original da API Node, salts individuais, advisory lock, transação e guard da branch. Existe agora um comando reproduzível:

```powershell
.\.venv\Scripts\python.exe manage.py seed_neon_development --confirm-branch br-icy-hall-bjuudymk
```

O comando pede a palavra-passe de forma oculta e, se encontrar uma conta existente, valida-a sem a sobrescrever.

Estado final da Neon development:

| Entidade | Contagem |
| --- | ---: |
| Utilizadores | 4 |
| Utilizadores ativos | 3 |
| Roles | 4 |
| Clínicas | 1 |
| Memberships | 1 |
| Registos de permissões | 2 |
| Sessões | 16 |
| Sessões ativas | 0 |

As três contas acordadas estão ativas. A quarta conta é o ensaio sintético do CRUD Sprint 1 e ficou inativa. Não foi copiado qualquer dado local, sessão, token ou dado pessoal para a Neon.

## Sprint 0.5 — Interface honesta

### Alterações transversais

- Nome, email, role, permissões, iniciais e clinic ID vêm da sessão autenticada.
- O health devolve uma classificação segura do ambiente validada pelo backend.
- O frontend mostra Neon development, PostgreSQL local, base indisponível, API indisponível ou estado desconhecido.
- Indicadores sem endpoint apresentam travessão, não zero inventado.
- Operações de domínio sem backend foram retiradas do percurso normal e substituídas por “Esta secção ainda não está ligada à API”.
- A aplicação Flutter não inicia mais um modo demo implícito quando falta a variável da API.
- As fixtures Flutter continuam disponíveis exclusivamente para testes que injetam `DemoAuthRepository`.

### Matriz por página

| Página | Dados reais | Mocks removidos do percurso normal | Mocks restantes | Endpoint necessário | Operações bloqueadas | Responsável |
| --- | --- | --- | --- | --- | --- | --- |
| Login Web | Sessão, role e CSRF | Identidade demo | Nenhum | Já disponível | Nenhuma | W + A |
| Visão geral | Identidade e ambiente | KPI, datas, atividade, prioridades e gráficos | Componentes antigos não roteados | Dashboard/agregados | Nova encomenda e agenda | W + A, depende BD |
| Utilizadores | Lista, filtros, contadores, detalhes e mutações | Arrays e sucesso local | Nenhum | Já disponível | Nenhuma no âmbito Sprint 1 | W + A |
| Pedidos | Nenhum | Encomendas, pacientes e ações locais | Código de protótipo excluído da rota normal | `/orders` e comandos | Criar, associar, aceitar | W + A |
| Trabalhos | Nenhum | Trabalhos, etapas e transições locais | Código de protótipo excluído da rota normal | `/works` e comandos | Todas as mutações | W + A, depende produção |
| Tipos de trabalho | Nenhum | Catálogo e editor local | Código de protótipo excluído da rota normal | `/work-types` | Criar e editar | W + A, depende BD |
| Clínicas | Apenas opções reais na gestão de utilizadores | Diretório e ficha fictícios | Código de protótipo excluído da rota normal | `/clinics` | CRUD | W + A, depende equipa BD |
| Médicos | Nenhum na Neon | Médicos e associações fictícias | Código de protótipo excluído da rota normal | `/doctors` | CRUD | Daniel, depende migração BD |
| Pacientes | Nenhum | Pacientes fictícios | Código de protótipo excluído da rota normal | Modelo/endpoint por decidir | CRUD | Por confirmar |
| Colaboradores | Contas e permissões em Utilizadores | Diretório fictício | Código de protótipo excluído da rota normal | Perfil profissional futuro | Gestão profissional | Daniel |
| Relatórios / Definições | Nenhum | Indicadores e formulários simulados | Código de protótipo excluído da rota normal | Por definir | Todas | Por confirmar |
| Portal Clínica | Nome, email, clinic ID, sessão e ambiente | Encomendas/documentos/notificações demo | Nenhum no percurso normal | API clínica scoped | Todas as operações de domínio | W + A |
| Flutter Colaborador | Nome, email, role, permissões e sessão Bearer | Trabalhos, contadores, alertas e ações locais | Fixtures apenas em testes | Fila e comandos de produção | Produção e alertas | Mobile + A |

O sistema visual, a navegação, tipografia, paleta e formulários foram preservados. Os componentes antigos mantidos como material de protótipo/documentação não são montados no percurso autenticado normal.

## Sprint 1 — Gestão administrativa de utilizadores

### Endpoints implementados

| Método | Endpoint | Resultado |
| --- | --- | --- |
| `GET` | `/api/v1/admin/users` | Lista, pesquisa e filtros por role/estado, contadores e opções de clínica |
| `POST` | `/api/v1/admin/users` | Criação transacional com scrypt e relações por role |
| `GET` | `/api/v1/admin/users/{id}` | Detalhe sem campos sensíveis |
| `PATCH` | `/api/v1/admin/users/{id}` | Nome, email, role, estado, permissões e membership |
| `POST` | `/api/v1/admin/users/{id}/password` | Novo hash com salt e revogação das sessões |
| `POST` | `/api/v1/admin/users/{id}/sessions/revoke` | Revogação explícita das sessões ativas |

Não existe hard delete. Os models continuam `managed=False` e não foi criada nenhuma migration Django.

### Segurança

- Apenas uma sessão Web ADMIN pode usar as rotas.
- COLLABORATOR e CLINIC recebem 403.
- Pedidos anónimos recebem 401.
- Todas as mutações preservam CSRF e sem token recebem 403.
- Email é normalizado e duplicados recebem 409.
- Passwords exigem pelo menos 12 caracteres e quatro classes, são codificadas em UTF-8 e guardadas apenas como scrypt legado compatível.
- Alterações de role, estado, permissões, membership e password revogam sessões.
- Relações incoerentes são rejeitadas.
- O último ADMIN ativo é protegido dentro da transação.
- O PostgreSQL bloqueia, em ordem estável, as linhas de todos os administradores ativos com `FOR UPDATE OF u, r`. Duas operações concorrentes não podem observar simultaneamente o mesmo “último administrador”.
- Respostas não incluem password, hash, token ou connection string.

Não existe ainda uma tabela de auditoria administrativa. A implementação não inventa esse mecanismo. Esta dependência estrutural fica pendente de aprovação da equipa de BD.

### Backoffice

A área Utilizadores inclui:

- Listagem real, pesquisa, filtros e contadores.
- Criação, edição, role, estado, permissões e clínica.
- Redefinição de password e revogação de sessões.
- Confirmação de revogação, estados loading/empty/error/success e atualização após resposta real.
- Persistência verificada após nova consulta e recarregamento.

Uma captura visual autenticada confirmou a página, os registos reais, os filtros e o indicador PostgreSQL local. A mesma API passou depois na Neon development. O browser integrado não estava disponível, pelo que a inspeção visual foi feita com Microsoft Edge local em modo headless e a janela Opera foi deixada aberta no Backoffice.

## Validação executada

| Verificação | Resultado |
| --- | --- |
| `python manage.py check` | Sem erros |
| Suite Django isolada | 56/56 testes aprovados |
| Testes Node de referência | 10/10 aprovados |
| Testes do migrador | 7/7 aprovados |
| React `tsc --noEmit` | Aprovado |
| Build Vite | Aprovado, apenas avisos futuros do loader Vite |
| Flutter analyze | Sem problemas |
| Flutter test | 14/14 aprovados |
| CRUD HTTP local direto | Create 201, edit/reset/deactivate/reactivate 200, duplicado 409, CSRF 403, não ADMIN 403 |
| Persistência local | Confirmada por ORM e login da conta criada |
| CRUD HTTP Neon | Create 201, persistência confirmada, edit/reset/deactivate 200, duplicado 409 |
| Password antiga/nova Neon | 401 / 200 |
| Conta inativa Neon | Login 401 |
| ADMIN/COLLABORATOR/CLINIC Neon | Login, sessão e logout 200 direto e proxy |
| Reutilização de sessão revogada | 401 nos três perfis |
| Health direto e proxy principal | 200, `neon-development` |
| Validação visual Web | Login e área Utilizadores renderizados sem erro |
| Validação visual Flutter | Ecrã de entrada PI4 API aberto no emulador |

## Ficheiros principais

### Django

- `apps/accounts/admin_service.py` — regras transacionais e scrypt.
- `api/v1/admin_users.py` — autenticação administrativa, validação e respostas.
- `api/v1/urls.py` — rotas.
- `apps/accounts/management/commands/seed_neon_development.py` — seed protegido.
- `api/v1/test_admin_users.py` — integração ORM isolada e guard de concorrência.
- `config/database.py`, `config/test_runner.py`, `apps/core/test_database.py` — separação de ambientes.
- `api/v1/health.py` — saúde e ambiente seguro.
- `README.md`, `.env.example` — operação e configuração.

### React

- `src/AdminUsersPage.tsx` — interface administrativa.
- `src/adminUsers.ts` — cliente HTTP real.
- `src/EnvironmentStatus.tsx` — estado seguro da infraestrutura.
- `src/App.tsx`, `src/auth.ts`, `src/index.css` — sessão real, navegação honesta e sistema visual.
- `vite.config.ts` — seleção opcional da porta Django, limitada a loopback.

### Flutter

- `lib/app.dart` — API obrigatória na execução normal.
- `lib/features/workspace/workspace.dart` — estados não integrados sem dados locais.
- `lib/features/auth/auth_session.dart` — email e identidade real.
- `lib/features/auth/collaborator_profile_page.dart` — perfil real.
- Testes em `test/` — fixtures explicitamente injetadas.

Nenhum ficheiro foi alterado em `PI4-Database` ou `PI4-API`. Não foram feitos commits, pushes, merges ou rebases.

## Arquitetura e defesa académica

### ABD

As tabelas usam UUID como PK. `user_roles`, `clinic_memberships` e `collaborator_permissions` usam `user_id` simultaneamente como PK/FK, garantindo no máximo uma relação de cada tipo por conta. `auth_sessions.user_id` é FK para `users`. As constraints da BD são complementadas por transações e validação de relações no serviço.

### AI3

O backend separa autenticação, regras de aplicação e transporte HTTP. As credenciais originam tokens opacos. Só o SHA-256 do token é persistido. O cliente Web usa cookie HttpOnly com CSRF e o Flutter usa Bearer de curta duração apenas em memória.

### ADM

O Backoffice usa `fetch` assíncrono, estados de loading/erro/sucesso, filtros controlados e nova consulta após mutações. O Flutter distingue configuração, indisponibilidade, sessão e funcionalidade não integrada. Nenhum cliente liga diretamente à PostgreSQL.

### PI4

O incremento demonstra integração vertical real entre interface, API, ORM e duas bases de desenvolvimento, com segurança por role, testes de regressão, interoperabilidade com o backend legado e documentação explícita das limitações.

## Problemas pendentes

1. Aplicar `003_doctors.sql` à Neon apenas depois de resolver a ordem das duas migrations `003_*` com a equipa de BD.
2. Criar um role Neon de runtime com privilégios mínimos e reservar o owner ao migrador.
3. Decidir e implementar auditoria persistente das operações administrativas.
4. Definir reset por convite/recuperação para utilização fora do fluxo administrativo autenticado.
5. Implementar os endpoints reais de colaboradores e médicos, próxima sprint recomendada.
6. Implementar catálogo, encomendas e produção após fechar A04/A11 e as decisões D03/D04/D16/D19/D22–D26.
7. Eliminar progressivamente o código de protótipo não roteado quando deixar de ser necessário para documentação, em coordenação com os respetivos responsáveis.

## Arranque

PostgreSQL local, mesmo quando o Django usa Neon:

```powershell
Start-Service postgresql-x64-18
```

Django local:

```powershell
cd D:\GitHub\PI4-Django
$env:PI4_DB_TARGET='local'
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --noreload
```

Django Neon development, usando variáveis locais não versionadas:

```powershell
cd D:\GitHub\PI4-Django
$env:PI4_DB_TARGET='neon'
$env:PI4_NEON_READ_ONLY='false'
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --noreload
```

Backoffice:

```powershell
cd D:\GitHub\PI4-Web
npm.cmd run dev -- --host 0.0.0.0 --port 8443
```

Flutter no emulador com ADB reverse:

```powershell
adb -s emulator-5554 reverse tcp:8000 tcp:8000
cd D:\GitHub\PI4-Mobile-Clinica\mobile_colaborador
flutter run -d emulator-5554 --dart-define=PI4_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

## Estado operacional no fecho

- PostgreSQL local ativo em 5432, preservado.
- Django ativo em `127.0.0.1:8000`, ligado à Neon development.
- Vite ativo em `localhost:8443`, proxy para o Django principal.
- pgAdmin aberto.
- Opera aberto no Backoffice.
- Emulador `android35` ativo com a aplicação Flutter instalada e aberta.
- Portas temporárias 8001 e 8445 encerradas.

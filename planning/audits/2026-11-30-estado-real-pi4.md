# Estado real do PI4 em 30 de novembro de 2026

O PI4 local já autentica os três perfis em Django e PostgreSQL. O Backoffice continua a ser um protótipo operacional sobre dados locais para a maior parte do domínio. O primeiro incremento a aprovar é a administração real de contas e permissões, seguido de um percurso persistente de catálogo, encomenda e produção. Há modelos e código de referência reutilizáveis, mas as branches ainda não convergem no mesmo contrato.

## Regressão do backend e validação local

O Django que serve `127.0.0.1:8000` devolvia 200 com `Accept: application/json` e 500 com o cabeçalho de navegação de um browser. O Vite reproduzia ambos os resultados. O traceback do Django terminou em `TemplateDoesNotExist: rest_framework/api.html` porque o DRF selecionava o renderer navegável e `TEMPLATES` estava vazio. O serviço PostgreSQL 18.4 estava ativo e a ligação efetiva do Django, com a role `pi4_runtime`, executou `SELECT 1` em `pi4_dev`, schema `pi4`.

`PI4-Django/api/v1/health.py` passou a responder diretamente em JSON, após executar a consulta real. A falha de ligação continua a devolver 503. A configuração DRF em `config/settings.py` passou a usar o renderer JSON. Um GET de browser à rota móvel de login, que só aceita POST, passou de 500 a 405. Os testes de regressão estão em `api/v1/test_health.py` e `api/v1/test_mobile_auth.py`.

| Verificação | Resultado |
|---|---|
| Health com `Accept` de browser | 200 JSON e `database=up` no Django e através do Vite |
| Android `android35` via ADB reverse, com `Accept: text/html` | 200 JSON |
| PostgreSQL indisponível, teste controlado | 503 JSON |
| GET a `/api/v1/auth/mobile/login` com cabeçalho de browser | 405 JSON no Django e no Vite |
| `manage.py check` e suite Django | Sem erros, 38 testes passaram |
| Build PI4-Web | Sucesso, com avisos do carregador futuro de configuração Vite |
| Flutter colaborador | Análise de `lib` e `test` sem problemas. 14 testes passaram. Build instalado no emulador. |
| Node de referência e ferramenta de migrações | 10 testes Node e 7 testes do migrador passaram. |

### Contas de teste

Foram criadas duas contas ativas na base local. O colaborador de teste tem ambas as permissões de criação a falso. A conta de clínica tem uma membership para a nova entidade **Clínica TESTE PI4 local**. O modelo atual representa o colaborador por utilizador, role e permissões, sem uma tabela de colaborador separada. A função original Node gerou os hashes das novas contas e o Django verificou a palavra-passe e os três salts distintos. A conta ADMIN existente foi usada para autenticação e revogação das sessões criadas no ensaio.

| Perfil | Conta | Serviço Django | Web direto e Vite | API móvel |
|---|---|---|---|---|
| ADMIN | `teste@gmail.com` | Aceite | Login 200, sessão 200, logout 200, reutilização 401 | Login 403 |
| COLLABORATOR | `colaborador.teste@example.com` | Aceite | Login 200, sessão 200, logout 200, reutilização 401 | Login e sessão 200, logout 204, reutilização 401 |
| CLINIC | `clinica.teste@example.com` | Aceite | Login 200, sessão 200, logout 200, reutilização 401 | Login 403 |

Nos seis percursos Web, o login sem CSRF deu 403, a identidade recuperada correspondeu ao utilizador, a sessão ficou registada em PostgreSQL e o logout revogou-a. O token móvel do colaborador também foi persistido e revogado, e foi rejeitado como cookie Web com 401. As duas contas novas ficaram com zero sessões ativas após os testes. A sessão ADMIN aberta separadamente foi preservada. As rotas de sessão anónimas e o logout móvel sem Bearer devolveram 401. Os pedidos de negócio sem sessão a utilizadores, clínicas, médicos, pacientes, encomendas, trabalhos, tipos e notificações devolveram 404 porque as rotas não estão montadas. Esses 404 não demonstram autorização por recurso.

## Interfaces e repositórios

| Interface | Situação no checkout ativo | Evidência e validação |
|---|---|---|
| Backoffice Web | Login, sessão e logout reais. Dashboard, diretórios, produção e configuração usam dados de demonstração. | `PI4-Web/src/auth.ts:22`, `src/App.tsx:646`. HTTP e build verificados. Janela Opera disponível em `http://localhost:8443`. Browser integrado indisponível para inspeção do conteúdo Web. |
| Portal Web da clínica | O mesmo site aceita CLINIC e mostra o nome e o identificador da clínica da sessão. O portal de encomendas, documentos e notificações é protótipo. | `PI4-Web/src/App.tsx:491`, `:537`, `:697`. A sessão clínica foi validada por HTTP. `PI4-Database/portal_clinica/urls.py` e `views.py` estão vazios. |
| Flutter colaborador | A API real fornece identidade, permissões e sessões em modo API. Trabalhos, execução e alertas são locais. | `PI4-Mobile-Clinica/mobile_colaborador/lib/app.dart:14`, `lib/features/auth/api_auth_repository.dart:79`. Emulador `android35` com ADB reverse na porta 8000. Inspeção visual confirmou o ecrã de entrada «PI4 API». O ensaio autenticado foi por HTTP. |
| Flutter clínica | O requisito A15 prevê o percurso no mesmo Flutter. O projeto ativo restringe o acesso ao colaborador e não contém o módulo clínico. | `PI4-Mobile-Clinica/mobile_colaborador/lib/app.dart:53`. A pasta Flutter aninhada é um contador de exemplo. A API móvel atual devolve 403 a CLINIC. |

O checkout alternativo `PI_4_LAB_Catarina_Domingues`, branch `feature/public-website`, contém o website institucional `/website`, uma vista de portal explicitamente demonstrativa `/?area=clinica` e um protótipo Flutter colaborador. Não constitui outro portal autenticado. Os cinco checkouts PI4 e este checkout alternativo foram inspecionados. A documentação histórica e as refs Git locais permitem identificar os trabalhos em paralelo. A pesquisa GitHub da organização devolveu erro de acesso ou pesquisa, pelo que os assignees atuais ficam por confirmar.

| Referência paralela | O que existe | Implicação para a integração |
|---|---|---|
| Node local `923bb6b` | `src/orders/router.ts:9`, `service.ts:52` e `catalog-router.ts:14` implementam C/R de encomendas e R de catálogo, com nomes livres, transação, snapshots e escopo de clínica. | Referência a portar para Django após alinhar A04/A11. A autorização legada de criação direta pela clínica diverge dos requisitos confirmados. |
| Node `origin/main` em `2ea9d4d` | `src/clinics/router.ts` lista, consulta, cria e edita clínicas, com rota de relatórios. O serviço prevê campos de perfil. | Referência de outro ramo funcional, sem execução neste Django. Aproveitar com Caló/Dinis após rever a migração de clínicas. |
| Web `origin/tipos-trabalho` em `42fb355` e Node `origin/tipos-trabalho` em `907dc86` | Páginas e rotas para tipos e trabalhos. Usam `/tipos-trabalho`, `/trabalhos`, IDs numéricos e tabelas legadas singulares. | O schema `pi4` ativo usa UUID e tabelas plurais. Adaptar contratos e mutações CSRF antes de reutilizar. A eliminação física presente nessa branch exige decisão de retenção. |
| Web `origin/main` em `df677d1` | Extensão de UI em `src/App.tsx`, incluindo ficha de pacientes. | A versão servida parte de `4db98a0` com alterações locais. Rever o diff e integrar com a equipa antes de mexer nas mesmas áreas. |

## Matriz de CRUD e persistência

**Estados** — T = implementado e testado, I = implementado sem teste executado, P = parcial, M = mock, F = em falta, NA = não aplicável ao contrato atual. C/R/U/D referem-se à operação exposta pela API Django, exceto onde se indique ORM ou referência Node. Os models PostgreSQL são geridos por migrações SQL e mapeados com `managed=False`. A API ativa não tem serializers DRF de domínio. `serialize_user` em `api/v1/auth.py:28` projeta o perfil de sessão.

| Entidade | PostgreSQL e model Django | C / R / U / D | API, validação e testes | Web / Mobile |
|---|---|---|---|---|
| Utilizadores | `users` / `PI4User` | F / P / F / NA | Login e leitura do próprio perfil por sessão. Email normalizado único, hash e estado ativo. Criação via ORM demonstrada só para fixtures. | Identidade real. Gestão administrativa em falta. |
| Roles | `user_roles` / `UserRole` | F / P / F / NA | FK e uma role por conta, restrita a ADMIN, COLLABORATOR ou CLINIC. Perfil em sessão passou nos três casos. | O cliente recebe a role, sem editor. |
| Permissões individuais | `collaborator_permissions` / `CollaboratorPermission` | F / P / F / NA | Leitura de duas flags independentes na sessão. Ainda sem endpoint de escrita ou ação de domínio para as impor. | Perfil e sessão mostram valores. A UI de produção não prova aplicação da flag. |
| Sessões | `auth_sessions` / `AuthSession` | T / T / T / NA | `auth/{login,session,logout}` e equivalentes móveis. Hash do token, FK, expiração e revogação. U é revogação própria. Falta gerir sessões de terceiros. | Cookie Web com CSRF, Bearer móvel em memória. |
| Colaboradores | `users` + `user_roles` + `collaborator_permissions` | F / P / F / NA | Perfil próprio disponível. Lista de colaboradores elegíveis, vínculo profissional e atribuições pendentes. | Diretório Web M. Flutter mostra perfil real em modo API. |
| Clínicas | `clinics` / `Clinic` | F / F / F / F | Base ativa tem apenas `id,name`. Node tem R básico e branch C/R/U/relatórios. Conteúdo de perfil depende de SQL 003 ainda por aplicar. | Diretório/fichas M. A sessão clínica só fornece o vínculo. |
| Memberships | `clinic_memberships` / `ClinicMembership` | F / P / F / F | Uma clínica por conta, FKs e coerência de role em `serialize_user`. Fixture e leitura de sessão verificadas. | ID da clínica real no portal mínimo. Sem gestão. |
| Médicos e associação | `doctors`, `doctor_clinics` / `Doctor`, `DoctorClinic` | F / F / F / F | Dados de contacto/especialidade com limites, pares médico-clínica únicos. Sem views. | Registo, ficha e relações M. |
| Pacientes | `orders.patient_name` como texto, sem tabela/model próprio | F / F / F / NA | A03 garante nome livre obrigatório. Identificador clínico D22 em aberto. | Protótipo do registo e relações M, ficha adicional em branch. |
| Moradas e contactos | Só previstos em `003_clinics_profile.sql`; sem model atual completo | F / F / F / F | D05 define snapshot a validar. Atualmente faltam campos de morada e snapshot da entrega. | Diretório e ficheiro de clínica M. |
| Encomendas | `orders` / `Order` | F / F / F / F | FK clínica anulável, nomes livres obrigatórios. Node C/R validado em testes próprios de referência. Triggers locais ainda exigem trabalho ao fechar a transação. | Lista, filtros, criação, associação, aceitação e prazos M. Portal M. |
| Trabalhos | `works` / `Work` | F / F / F / F | FK encomenda e tipo, ordem única por encomenda. Definição de tipo/snapshot imutável. Node cria com encomenda. | Web e Flutter M. |
| Tipos de trabalho | `work_types` / `WorkType` | F / F / F / F | Nome e indicador ativo. Node local R de ativos, branch alternativa C/R/U/D com outro esquema. | Editor Web M, mobilidade sem catálogo remoto. |
| Etapas definidas e snapshots | `work_type_stages`, `work_stages` / `WorkTypeStage`, `WorkStage` | F / F / F / F | Posição única, snapshots imutáveis e triggers de fluxo completo. Snapshot persistido no ensaio Node. | Editor e timelines M. |
| Execuções e atribuições | Sem tabela/model | F / F / F / F | Sem ator, estado, instante, revisão ou comandos persistentes. D04, D24, D26. | Assumir, iniciar, pausar, retomar, concluir e encaminhar M. |
| Odontogramas | Sem tabela/model | F / F / F / F | A14 confirma presença no formulário clínico. Representação e obrigatoriedade D09/D20. | Desenhos e seleção demonstrativos. |
| Notas | Sem tabela/model | F / F / F / F | Falta autoria, visibilidade e associação por clínica/trabalho, D08/D25. | Notas iniciais e adição local M. |
| Anexos e documentos | Sem tabela/model | F / F / F / F | Upload, armazenamento, download autorizado e remoção lógica pendentes, D08/D11/D14. | Ficheiros e pré-visualização M. |
| Notificações | Sem tabela/model | F / F / F / NA | Persistência e canal dependem de D10. | Alertas, contadores e marcas de leitura M. |
| Histórico de produção e administração | Sem tabela/model de eventos | F / F / NA / NA | `created_at` e `revoked_at` são metadados pontuais. Faltam eventos imutáveis com ator, timestamp e revisão. | Timelines e histórico de sessão M. |
| Migrações | `schema_migrations` / `SchemaMigration` | NA / P / NA / NA | Registo de migrações aplicado, leitura operacional. | Fora dos clientes. |

O catálogo PostgreSQL mostra aplicadas `001_order_capture.sql`, `002_auth_sessions.sql` e `003_doctors.sql`. `003_clinics_profile.sql` e `004_order_optional_works.sql` existem no repo e ainda não constam da base. Uma clínica pode faltar na encomenda por desenho. Criar a encomenda sem nenhum trabalho é uma decisão diferente, bloqueada no schema local pelos triggers `order_requires_works` e `preserve_order_works`. Referências em `PI4-Database/migrations/` e `PI4-Django/docs/DATABASE-MAPPING.md`.

## Permissões atuais e alvo

| Operação | ADMIN | COLLABORATOR | CLINIC | Validação no Django ativo |
|---|---|---|---|---|
| Autenticação Web e sessão própria | Permitida | Permitida | Permitida com membership | 200 nos três perfis, CSRF 403 sem token |
| Autenticação Bearer mobile atual | Negada | Permitida | Negada | 403, 200 e 403. A15 prevê também um percurso clínico futuro. |
| Gestão de utilizadores, flags, roles e memberships | Alvo administrativo | Negar | Negar | Sem rota. Ausência confirmada por 404, sem política de domínio exercitável. |
| Ler clínicas, médicos, pacientes e contactos | Global conforme finalidade | Só contexto técnico necessário, a definir | Próprios associados | Falta aplicar escopo e projeção. |
| Ler encomendas | Global | Acesso mínimo indireto pelo trabalho, a confirmar | Próprias | Sem rota Django. Node legado tem escopo ADMIN/CLINIC. |
| Criar encomendas | Sim, clínica opcional | Condicionada à flag e ao âmbito D21 | Negada em A04/A11 | Sem rota Django. |
| Aceitar, reagendar, associar clínica e estados administrativos | Sim, com regras e motivo quando aplicável | Negar | Negar | Sem rota. Prazo D03 e associação D16 por fechar. |
| Criar trabalho | Sim | Condicionada à flag e ao âmbito D21 | Sim para trabalhos clínicos, encomenda de origem D19 | Sem rota. Trabalho herda a clínica da encomenda. |
| Ler e executar trabalho/etapa | Global. Atribuição administrativa | Próprio ou disponível autorizado. Transições do responsável conforme D04/D24 | Resumo próprio, sem execução e sem histórico interno | Sem rota. Guardas React/Flutter só controlam navegação. |
| Notas, anexos e histórico | Global com política de publicação | Técnico nos trabalhos autorizados | Apenas informação partilhada da própria clínica | Planeado. Executar testes de acesso cruzado com duas clínicas antes da entrega. |
| Notificações | Destinatário | Destinatário | Destinatário | Decisão de persistência D10. Sem endpoint. |

As duas flags de criação são lidas de PostgreSQL. A role e o estado ativo são consultados ao recuperar a sessão. Falta validar a alteração de role/permissões através do Backoffice porque essa operação ainda não existe. No desenho futuro, reautorizar cada operação e revogar sessões quando necessário ao desativar, redefinir password ou alterar privilégios. Bloquear a desativação ou despromoção do último ADMIN ativo dentro da mesma transação, com concorrência testada. Usar uma projeção de resposta explícita sem hash, token armazenado ou atributos privados. Manter o controlo CSRF Web e a separação de Bearer móvel.

### Gestão de contas em falta

Criar uma área **Utilizadores** distinta de **Colaboradores**. Falta listar todas as contas, pesquisar, filtrar por estado/role/clínica, ordenar, consultar detalhe, criar, editar, alterar role e flags, associar e desassociar memberships, ativar, desativar, executar redefinição segura da palavra-passe, revogar sessões de terceiros e consultar histórico administrativo. A criação de fixtures por ORM demonstrou a persistência e o formato de hash, mas não constitui uma API administrativa. Médico e paciente são entidades do domínio e não recebem conta por defeito.

Para aceitar a área, criar um utilizador pela própria UI com um ADMIN, autenticar com essa conta, aplicar cada flag independentemente, alterar papel/membership sob as regras aprovadas, verificar a revogação da sessão antiga e repetir cada mutação com colaborador, clínica e sessão anónima. As respostas da API devem demonstrar autorização, independentemente dos controlos visíveis.

## Inventário de mocks por página e integração prevista

**Responsabilidade na tabela** — **W** = Web, Daniel/Silva, partilhada. **A** = API, Daniel/Dinis, partilhada. **M** = Mobile, equipa. **B** = base de dados, Caló/Dinis, responsabilidade de outros elementos. Uma ocorrência pode ter dono de UI e dependência de API/BD distintos. Linhas referem-se ao checkout ativo.

| Interface e evidência | Funcionalidade e origem atual | Origem real, contrato necessário e dependências | Responsabilidade / prioridade |
|---|---|---|---|
| Backoffice, `PI4-Web/src/App.tsx:228` | Dashboard, KPI, gráficos, prazos e atividade de constantes ou de `initialOrders`. | Agregados sobre `orders`, `works` e eventos. Definir contagens por estado e prazos antes de criar `GET /dashboard` ou composição de consultas. | W + A, depende B / P1 |
| Backoffice, `src/App.tsx:119`, `:343`, `:486` | Encomendas e pesquisa global sobre arrays. Filtros e detalhe não fazem pedidos. | `GET /orders`, `GET /orders/{id}`, pesquisa e paginação autorizadas. Dados em `orders` e `works`. | W + A / P0 |
| Backoffice, `src/App.tsx:289`, `:352`, `:683`, `:699` | Criação, clínica pendente, edição de vínculo e aceitação com prazo são mutações em React, seguidas de sucesso local. | `POST/PATCH /orders` e comandos de associação/aceitação, transação e erros. Alinhar A03/A04, D03/D16/D22/D23 e SQL 004. | W + A, depende B / P0 |
| Backoffice, `src/App.tsx:314`, `:370`, `:686` | Trabalhos criados e listados em memória, com prazo e responsável vindos do protótipo. | `GET /works`, `POST /orders/{id}/works`, filtros por responsável e revision, `works`. | W + A, depende B / P0 |
| Backoffice, `src/App.tsx:379`, `:393`, `:407`, `:431` | Transições e timeline locais. Atores, motivo de pausa e encaminhamento provêm do protótipo/estado em memória. | Execuções, eventos, `GET /works/{id}/executions` e comandos transacionais, D04/D24/D26. | W + A, depende B e produção / P0 |
| Backoffice, `src/App.tsx:92`, `:333` | Catálogo e editor de etapas com `setTypes`. Bloqueio de tipo usado é local. | `GET/POST/PATCH /work-types`, versões/etapas e snapshots na BD, D06. Reutilizar UI da branch após alinhar UUID e CSRF. | W + A, depende B / P0 |
| Backoffice, `src/App.tsx:40`, `:441`, `:472` | Diretório de clínicas, ficha, morada e associação são exemplos. | `GET/POST/PATCH /clinics`, perfil físico 003, associações e filtros. | W + A, depende B e autores do módulo Node / P0 |
| Backoffice, `src/App.tsx:153`, `:454`, `:458`, `:474` | Cadastro e relações médico–paciente–clínica são arrays. Formulários locais sem persistência. | `/doctors`, `/patients`, `/clinics/{id}/doctors` e associações. Usar tabelas de médicos existentes e validar D02/D22 antes do cadastro de pacientes. | W + A, depende B / P0 médicos, P1 pacientes |
| Backoffice, `src/App.tsx:441`, `:467`, `:678` | Colaboradores e permissões aparecem em diretório/definições demonstrativas. Falta uma área de gestão de contas. | `GET/POST /users`, `GET/PATCH /users/{id}`, permissões, memberships e sessões. Regras administrativas no backend antes dos formulários. | W + A / P0 |
| Backoffice, `src/App.tsx:409`, `:415`, `:425` | Odontograma, notas, ficheiros e envio/preview são protótipos. | Dados clínicos, notas/anexos persistentes e download scoped, D08/D09/D11/D14/D25. | W + A, depende B, infra e clínica / P1 |
| Backoffice, `src/App.tsx:441`, `:480`, `:644`, `:694` | Materiais e alertas demonstrativos. Relatórios encaminham para placeholder. | Aprovar âmbito D10/D18. Se aprovado, backends de destinatário e agregações reais, com estados vazios. | W + A / P2 se aprovado |
| Portal, `src/App.tsx:169`, `:500`, `:515`, `:521`, `:527`, `:537` | Encomendas, ficheiros e notificações demonstrativas, vinculadas a uma clínica de exemplo. | Catálogo e leituras clínicas por membership, projeção externa de estado, anexos partilhados e criação de trabalho D19. | W + A, depende B / P0 leitura, P1 documentos |
| Galeria PT2, `src/App.tsx:566`, `:601`, `:611`, `:615` | Capturas com componentes de demonstração e ações inertes. | Conservar como material documental. Separar de percursos autenticados e de aceite de produção. | W / P2 |
| Flutter colaborador, `PI4-Mobile-Clinica/mobile_colaborador/lib/app.dart:28`, `lib/data/demo_data.dart:47`, `lib/features/workspace/workspace.dart:118`, `lib/features/production/work.dart:124` | Fila, execução, histórico e alertas em memória. Modo demo pode autenticar localmente se faltar `PI4_API_BASE_URL`. | Fila e comandos de produção autorizados, histórico real e recuperação de ciclo de sessão. Tornar demonstração explícita por configuração de teste e falhar de modo visível quando falta API. | M + A, depende B / P0 |
| Website alternativo, `PI_4_LAB_Catarina_Domingues/src/website/PublicWebsite.tsx:6` | Ligação pública para o portal demonstrativo. Conteúdo editorial e catálogo ilustrativo. | Validar conteúdos e apontar para portal autenticado aprovado quando disponível. | Equipa 3.6 / P1 |

No checkout Web ativo, os únicos pedidos `fetch` do código da aplicação estão em `src/auth.ts`. Não foi encontrado uso de `localStorage` ou `sessionStorage` como substituto da BD. Os dados demo fazem parte das interfaces de protótipo. As contas TESTE persistidas e as fixtures de suites representam ambientes controlados de ensaio.

## Responsabilidades e requisitos

| Classificação | Trabalho confirmado no cronograma local | Pressuposto para esta entrega |
|---|---|---|
| Daniel, responsabilidade principal partilhada | API 3.3 com Dinis, Backoffice 3.4 com Silva. API-01 a API-05 e WEB-03 a WEB-05 são a referência de trabalho por área. | Nenhum subtema tem evidência suficiente de atribuição exclusiva a Daniel. Confirmar responsáveis de cards, branches e revisões antes de editar código de terceiros. |
| Partilhada com a equipa | Mobile 3.5, website 3.6, integração 3.7 e fecho 3.8. | Daniel pode desbloquear contratos/integração nas áreas confirmadas. Autoria de commits não atribui funcionalidades nem transferência de ownership. |
| Outros elementos | BD e DIESTGV 3.2 com Caló/Dinis, conteúdos 3.1 com Ana/Caló. | Pedir revisão de SQL, roles de operação, restauro, campos clínicos e conteúdos. |
| Por confirmar | Gestão de reset/convites, alteração de papéis, notificações, materiais, relatórios, decisões clínicas e donos de branches. | Equipa e cliente resolvem alcance e proprietário antes de incluir no caminho crítico. |

**Requisitos com evidência confirmada** — A02–A08 e A11–A15 cobrem cardinalidade, nomes obrigatórios de entrada livre, clínica opcional no registo interno, criação clínica de trabalhos, tipos e etapas, snapshots, permissões independentes, visibilidade clínica restrita e Flutter único. A regra A04/A11 substitui o critério antigo de a clínica criar encomendas diretamente em API-03/WEB-04/CLI-02. D19 ainda precisa definir a encomenda de origem de um trabalho clínico. A migração para Django é o estado operacional observado. A01 histórico referencia Express e o contrato/documentação devem explicitar a decisão.

**Propostas adicionais ou condições abertas** — Gestão de contas é prioritária e faz parte do objetivo do utilizador. `API-CONTRACT.md:137` prevê lista, consulta, criação e alteração de utilizadores. D15 mantém em aberto convite, ativação, redefinição e duração de sessão. Aprovar política de histórico administrativo, filtros, ordenação e revogação em massa. D02/D22 precisam conciliar código de paciente com A03. D03/D23 precisam distinguir prazo aceite de data da próxima consulta. D10/D18 deixam notificações persistentes, materiais e relatórios sujeitos a âmbito. O histórico de produção é parte do núcleo previsto em API-04.

Fontes de decisão — `planning/phase3/REPORT.md:22`, `planning/architecture/BUSINESS-RULES.md:14`, `planning/architecture/OPEN-DECISIONS.md:15` e `planning/architecture/API-CONTRACT.md:131`.

## Riscos e pontos de aprovação

1. **Autorizar pelo recurso**. Testar ADMIN, colaborador com cada flag, clínica própria e clínica alheia usando IDs sintéticos. Revalidar a autorização no backend em cada operação. Distinguir 401, 403 e 404 sem divulgar recursos de outras clínicas.
2. **Administração autenticada**. Aprovar bootstrap, pesquisa/paginação, criação por convite ou credencial inicial, edição e desativação, validação de memberships, concorrência do último administrador e revogação auditada. O contrato de alteração deve registar ator e instante, limitar a alteração de privilégios e proteger segredos.
3. **Ambiente de desenvolvimento**. O Vite escuta em `0.0.0.0:8443` e o PostgreSQL escuta em interfaces gerais na porta 5432. Confirmar firewall e limitar acesso antes de partilhar o ambiente. Usar apenas as contas marcadas TESTE e credenciais próprias do ambiente. Rever limitação de tentativas de login, cache de respostas de sessão Web, chave de produção e TTL/remoção de sessões expiradas antes de publicar.
4. **Integridade do domínio**. Consolidar UUID, nomes de rotas, validações e migrações com Caló/Dinis. Tratar o estado de catálogo e snapshots como dados persistidos, com efeitos sobre trabalho existente explicitados antes de importar a branch de tipos.
5. **UI honesta**. Cada integração deve usar React/Flutter → Django → ORM → PostgreSQL. Mostrar carregamento, vazio, validação, erro e 401/403. Atualizar a página apenas após confirmação persistida. Limpar dados de sessão ao trocar de conta. Manter demonstrações claramente identificadas.

## Plano por sprints e esforço proposto

Horas de engenharia para a equipa, incluindo revisão e testes. Estimativas pressupõem reutilização do scrypt e sessões, contrato acordado e disponibilidade de quem revê SQL. Jornadas completas de anexos, notificações persistentes e relatórios avançados dependem de decisões e não cabem automaticamente no prazo da API.

| Prazo | Entrega verificável | Responsabilidade e bloqueios | Esforço estimado |
|---|---|---|---|
| 30/11–04/12 | Aprovar matriz de acesso. API administrativa de conta, roles, flags, memberships, ativação, política de redefinição e revogação. Testes de escalada e último ADMIN. | Daniel/Dinis; D15/D21 e revisão Caló/Dinis. | 24–36 h |
| 05/12–10/12 | API de catálogo e etapas, clínicas e médicos, C/R de encomendas e trabalhos. Prazos e comandos mínimos em transação com eventos, se migrações/decisões a tempo. Contrato de restantes operações e testes de isolamento. | Daniel/Dinis + Caló/Dinis. D03/D04/D16/D19/D22–D26 são dependências reais. | 38–56 h |
| 11/12–20/12 | Backoffice com utilizadores/permissões e percurso real de encomenda, trabalho e catálogo. Portal Web de leitura clínica e Flutter com fila/operação que já tenham API. Website revisto. | Daniel/Silva no Web, equipa no Mobile/website. Publicação exige decisões de infra e conteúdos. | 38–58 h |
| 21/12–27/12 | Ensaio integrado com duas clínicas, três perfis, prazos, snapshots, concorrência, reinício, logout e eventos. Dados visíveis nas interfaces autorizadas após recarregar. | Equipa e responsáveis DB-04/API-06/WEB-08/COL-04/CLI-04. | 18–28 h |
| 28/12–03/01 | Corrigir bloqueantes, preparar artefactos e documentação, demonstrar o percurso e fechar produção. | Todos. Decidir desvios do âmbito aprovados antes da entrega. | 12–20 h |
| 04/01–10/01 | Regressão final, validação de papéis e privacidade, evidências, registo de defeitos e aceitação. | Todos, com validação do cliente quando se aplica. | 12–20 h |

Total indicativo **142–218 h de equipa**, das quais **62–92 h antes de 10/12**. O intervalo traduz incerteza de decisões, SQL e reutilização da referência. Se houver indisponibilidade, proteger administração, autorização, catálogo e percurso persistente de encomenda **antes** de documentos, relatórios e notificações. A capacidade e a repartição individual devem ser fechadas no planeamento da equipa.

## Ficheiros para estudo e defesa

- `PI4-Django/api/v1/urls.py`, `auth.py`, `mobile_auth.py` e `health.py` mostram a superfície ativa, os transportes e a verificação da BD.
- `PI4-Django/apps/accounts/auth_service.py`, `authentication.py` e `models.py` explicam scrypt, identidade, sessões, validade e revogação. Ver `test_legacy_interop.py`, `api/v1/tests.py` e `test_mobile_auth.py`.
- `PI4-Database/migrations/001_order_capture.sql`, `002_auth_sessions.sql`, `003_doctors.sql`, `003_clinics_profile.sql` e `004_order_optional_works.sql` distinguem o schema ativo das alterações disponíveis.
- `PI4-API/src/auth.ts`, `src/orders/{router,service,validation}.ts` e `test/persistence.test.ts` são a referência de scrypt e persistência do primeiro fluxo.
- `PI4-Web/src/App.tsx`, `src/auth.ts`, `vite.config.ts` e `PI4-Mobile-Clinica/mobile_colaborador/lib/{app.dart,features/auth/api_auth_repository.dart,data/demo_data.dart}` mostram a fronteira entre a API e o protótipo.
- `PI4-Web/planning/phase3/REPORT.md` e `planning/architecture/{BUSINESS-RULES,API-CONTRACT,OPEN-DECISIONS}.md` são o guião de responsabilidades, regras e escolhas pendentes.

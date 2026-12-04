# Estado funcional integral

## Critério de conclusão

Uma capacidade só conta como concluída quando tem requisito rastreável, implementação, UI quando aplicável, integração, persistência quando aplicável, segurança/validações, testes, evidência de contribuição, disponibilidade para a equipa e validação no ambiente pretendido. Código de protótipo, uma branch não integrada ou uma proposta SQL isolada contam como progresso parcial.

## Sprints obrigatórias revistas

| Sprint | Estado confirmado em 04/12 | Alterações/limites posteriores |
|---|---|---|
| Sprint 0 — Infraestrutura | Parcial | Neon development e PostgreSQL local funcionam; DIESTGV/restauro final sem prova |
| Sprint 0.5 — Remoção de mocks | Parcial | percurso administrativo usa dados reais e os protótipos foram isolados; muitos módulos continuam placeholder/demo |
| Sprint 1 — Utilizadores | Principal concluído | Django + Web + testes; validação final/entrega ainda transversal |
| Sprint 1.5 — Segurança e auditoria | Parcial | CSRF, bearer, roles, hardening e proteção de último admin; audit flag desligada e migration/procedure não aplicadas |
| Sprint 2 — Colaboradores | Principal concluído | Django + Web reais; permissões/produção E2E ainda incompletas |
| Sprint 3 — Médicos | Parcial | Django/Web/testes locais; `003_doctors` ausente na Neon auditada e colide com `003_clinics_profile` |
| Sprint 3.5 — Operational API | Estrutura de leitura | capabilities/snapshots/etapas read-only; comandos persistentes não implementados |
| Sprint 4A — Mobile Foundation | Principal parcial | login/perfil/configuração reais e testes; workspace de produção indisponível |
| Sprint ABD — Database Logic | Propostas validadas isoladamente | 7 views + procedure, 6/6 testes e 12→7 queries; nada aplicado na Neon/local corrente |

Depois da Sprint ABD, Database recebeu `005_order_status.sql` e um scaffold Django; Django recebeu o perfil de clínica. As propostas ABD não foram promovidas, a colisão 005 mantém-se e também existe a colisão 003 na sequência atual.

## Capacidade funcional — denominador de 40

| # | Capacidade única | Estado em 04/12/2026 | Evidência principal |
|---:|---|---|---|
| 1 | Autenticação/sessão Web admin | **Concluída** | Django cookies/CSRF + Web real + testes |
| 2 | Autenticação Mobile colaborador | Parcial | bearer login/session/logout real; aceitação Android final pendente |
| 3 | Autenticação Mobile clínica | Parcial | backend aceita CLINIC; app principal rejeita esse role |
| 4 | Roles e autorização por recurso | Parcial | checks Django; matriz ponta a ponta incompleta |
| 5 | Gestão de utilizadores | **Concluída** | Django + Web + persistência + testes |
| 6 | Gestão de colaboradores | **Concluída** | Django + Web + persistência + testes |
| 7 | Gestão de clínicas | Parcial | tabelas/Node/Django de leitura; sem UI corrente integrada |
| 8 | Gestão de médicos | Parcial | Django/Web local; migration ausente na Neon auditada |
| 9 | Gestão de pacientes | Parcial | Django deriva nomes de encomendas; não há entidade/cadastro final |
| 10 | Criação de encomenda | Parcial | Node implementa; backend Web corrente é Django |
| 11 | Listagem/detalhe de encomendas | Parcial | Node e componentes Web; fluxo corrente incompleto |
| 12 | Aceitação de encomendas e prazos | Ausente | sem comando persistente no backend corrente |
| 13 | Estados de encomenda | Parcial | migration 005 local/merge; integração e sequência por fechar |
| 14 | Tipos de trabalho | Parcial | tabelas + branch API/Web; percurso corrente não integrado |
| 15 | Templates/sequência de etapas | Parcial | modelo relacional; gestão final ausente |
| 16 | Criação de trabalhos | Parcial | modelo e Node; contrato clínico ainda aberto |
| 17 | Filas disponível/atribuída | Parcial | UI/testes e API de capabilities; produção responde indisponível |
| 18 | Detalhe técnico do trabalho | Parcial | protótipos Web/Mobile; fonte real incompleta |
| 19 | Assumir/claim | Ausente | sem comando persistente |
| 20 | Iniciar etapa | Ausente | sem comando persistente |
| 21 | Pausar com motivo | Ausente | comportamento apenas demonstrativo |
| 22 | Retomar | Ausente | comportamento apenas demonstrativo |
| 23 | Concluir | Ausente | comportamento apenas demonstrativo |
| 24 | Encaminhar/próxima etapa | Ausente | decisão funcional e comando em falta |
| 25 | Atribuições de produção | Ausente | schema/API/UX final em falta |
| 26 | Histórico de produção | Parcial | snapshots/leitura e protótipos; eventos persistentes finais em falta |
| 27 | Odontograma | Ausente | requisito obrigatório; endpoint Django devolve 501 |
| 28 | Notas | Ausente | sem modelo/API final com visibilidade |
| 29 | Upload/download de documentos | Ausente | sem armazenamento/contrato final |
| 30 | Separação interno/partilhado | Ausente | regra documentada; sem prova E2E |
| 31 | Notificações | Ausente | UI de demonstração/painel indisponível |
| 32 | Pesquisa e filtros | Parcial | vários protótipos e pesquisas simples; não transversal |
| 33 | Dashboards e indicadores | Parcial | dashboard Web honesto/vazio; queries propostas; sem métricas reais integradas |
| 34 | Auditoria administrativa | Parcial | proposta/flag e serviço; desativada e não aplicada na Neon |
| 35 | Médicos da clínica | Parcial | Django lê associações reais; Mobile não integrado |
| 36 | Pacientes da clínica | Parcial | derivados de `orders.patient_name`; IDs hash, não cadastro próprio |
| 37 | Isolamento entre clínicas | Parcial | filtros e testes unitários; cenário E2E duas clínicas pendente |
| 38 | Website institucional | Parcial | implementação em `origin/feature/public-website`, fora de `main` |
| 39 | CMS draft/preview/publish | Ausente | conceito planeado; implementação não encontrada |
| 40 | SEO/publicação/deploy | Ausente | sem alojamento ou URL de entrega comprovados |

Resultado estrito: **3/40 = 7,5% concluídas**; **22/40 = 55,0% parciais**; **15/40 = 37,5% ausentes**. Esta percentagem não substitui os 31,3% de prontidão: mede apenas capacidades totalmente aceites.

## Base de dados

Consulta somente de leitura ao Neon development:

- ledger: apenas `001_order_capture.sql` e `002_auth_sessions.sql`;
- 12 tabelas incluindo ledger; 0 views; 0 procedures;
- 4 funções: `ensure_order_has_works`, `ensure_work_has_stages`, `lock_stage_type`, `reject_snapshot_mutation`;
- 7 triggers da aplicação; 40 triggers internos de FK; 21 índices; 10 FKs, 12 PKs e 5 uniques;
- `PUBLIC` sem `USAGE` ou `CREATE` no schema; a ligação de auditoria tinha privilégios de owner, sem alteração efetuada.

PostgreSQL local `pi4_dev`: migrations 001/002/003_doctors, 14 tabelas, 4 funções, 7 triggers da aplicação e 48 internos de FK. Não tem as sete views nem a procedure ABD. Existem dois ficheiros `003_*` no repositório, pelo que uma instalação limpa com o migrator atual é bloqueada por ordinal duplicado.

Sprint ABD foi confirmada como **proposta isolada**: sete views, `revoke_user_sessions_audited`, flag Django opcional, redução de 12 para 7 queries no cenário testado e testes de concorrência/rollback/privilégios. O teste isolado passou 6/6; o operacional passou 8/8. Nada disso foi apresentado como aplicado na Neon. A colisão 005 permanece.

## API atual e API anterior

### Django — API corrente

O Web encaminha `/api` para `127.0.0.1:8000`, e o Flutter consome os contratos Django. Estão operacionais: health, auth Web e Mobile, sessões/logout, users, collaborators, doctors, leitura de doctors/patients por clínica e leitura administrativa de snapshots/etapas. O endpoint operacional anuncia indisponibilidade quando a produção não está configurada. O odontograma devolve 501.

Segurança observada: cookies/CSRF Web, bearer Mobile, checks de role, transações/locks, compatibilidade de password hash, proteção do último admin e auditoria opcional. Suite: 81/81 testes e `check` sem problemas.

### Node/Express — legado/referência

Tem auth, encomendas, catálogo/tipos, clínicas e relatórios. O commit de João com trabalhos/tipos está numa branch remota não integrada. Em `src/server.ts`, `clinicsRouter` é criado mas não é passado a `createApp`, logo as rotas de clínicas não ficam montadas no arranque real. Os testes principais passaram 12/12 e os testes unitários de clínicas 3/3; typecheck passou. Os testes de persistência não foram executados contra uma BD de teste porque exigem `TEST_DATABASE_URL` isolada e a sequência de migrations tem ordinal 003 duplicado.

## Backoffice administrativo

| Área | Estado real |
|---|---|
| Login/sessão | Real, Django |
| Utilizadores | Real e testado |
| Colaboradores | Real e testado |
| Médicos | Real local; Neon pendente |
| Dashboard | Ambiente/estado vazio, sem dados fictícios |
| Clínicas, pacientes, encomendas, trabalhos, tipos, relatórios, definições | Placeholder no `App` corrente |
| Etapas, atribuição, odontograma, notas, anexos, histórico, notificações, CMS | Protótipo ou ausente; não integrado |
| Responsividade | CSS/protótipos existem; QA browser formal não executado |

Componentes ricos e fixtures permanecem como documentação/protótipo; `initialOrders=[]`, clínicas vazias e os pacientes de protótipo não são roteados. Não contam como produção.

## Portal Web da clínica

Existe uma shell autenticada e componentes históricos, mas o `App` corrente não disponibiliza um portal funcional de encomendas, trabalhos, documentos ou notificações. A identidade da sessão é real; isolamento e projeção por clínica só estão parcialmente cobertos no backend. Não existe fluxo E2E de duas clínicas.

## Mobile colaborador

App Flutter principal para COLLABORATOR, com configuração explícita de API, login bearer, perfil real, refresh/logout, identidade visual e consulta de capabilities. Sem `PI4_API_BASE_URL`, recusa configuração em vez de usar demo silencioso. A API atual devolve produção indisponível, pelo que filas e comandos não são chamados. UI de pesquisa, detalhe, odontograma, start/pause/resume/complete, histórico e notificações existe apenas em modo demonstrativo/testes.

Validação: 22/22 testes Flutter, `flutter analyze` sem issues. Existe APK debug de 02/12/2026; não é build final nem foi revalidado em dispositivo nesta auditoria.

## Mobile clínica

`clinic_prototype_main.dart` e `clinic_prototype.dart` implementam um protótipo separado com dados locais. Não é a entrada principal, não usa fluxo real persistente e não prova isolamento. O backend Django já expõe doctors e patients derivados, mas o protótipo não os consome. O repositório separado `PI4-Mobile-Colaborador` não existe; o remoto do checkout `PI4-Mobile-Clinica` chama-se `PI4-Mobile` e o plano prevê uma única app com dois percursos.

## Design, identidade, website e CMS

Existem SVG/PNG dark/light/icon/monochrome, favicon, manual, ícones e splash screens. A UI usa a marca “Atelier”, enquanto também existe `Logo_Lab_Catarina_Domingos.png`; a identidade oficial precisa de confirmação da cliente. O site “Dental Couture / The Art of the Bite” está implementado em `feature/public-website`, incluindo componente 3D, mas não está em `main`, não tem publicação comprovada nem QA de acessibilidade/browser. CMS, media library, draft, preview e publish não foram encontrados.

## Gestão académica

O enunciado oficial confirma requisitos, fases, percentagens de avaliação e necessidade de commits individuais. O relatório Word encontrado (`RELATÓRIO PI FINAL.docx`) é de outro projeto PI1 e não serve como relatório PI4. A política de privacidade é um template genérico com placeholders. Não foram encontrados issues, PRs ou milestones GitHub; os 32 IDs são um plano local, não issues criadas.

## Controlos não funcionais — denominador de 12

| Controlo | Estado |
|---|---|
| Cookies seguros e CSRF Web | **Concluído** |
| Password hashing e interoperabilidade | **Concluído** |
| Bearer/session storage Mobile | Parcial; aceitação final pendente |
| RBAC e isolamento por recurso | Parcial |
| Integridade/constraints/snapshots | Parcial |
| Atomicidade, locks e concorrência | Parcial |
| TLS, configuração e segredos | Parcial |
| Menor privilégio e separação de roles | Parcial |
| Auditabilidade | Parcial |
| Desempenho/índices/queries | Parcial |
| Acessibilidade e responsividade | Parcial |
| Backup, restauro e disponibilidade final | Ausente |

Resultado estrito: **2/12 = 16,7% concluídos**, 9/12 parciais e 1/12 ausente.


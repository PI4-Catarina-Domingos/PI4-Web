# PI4 — auditoria consolidada de progresso e equipa

**Data de referência:** 04/12/2026 · Europe/Lisbon  
**Projeto:** Aesthetics Design Lab / PI4  
**Natureza:** auditoria e planeamento; nenhuma alteração a código funcional, Excel/Word, migrations, Neon, privilégios ou Git remoto.

## 1. Resultado executivo

A prontidão global estimada é **31,3%** sobre as 32 tarefas oficiais únicas do roadmap. Cada tarefa tem quatro scores e igual peso; o score final é `50% implementação + 25% integração + 15% validação + 10% disponibilidade partilhada`.

Em paralelo, o indicador existente do Excel, depois de preencher as 44 linhas propostas, é **53,5% = 2354,3/4400**. É uma média simples histórica — PT1 100,0%, PT2 72,3%, PT3 41,6%, PT4 17,5%, PT5 12,5% — e não mede a prontidão de entrega porque mistura fases concluídas e decomposição de PT3. A fórmula original deve ser preservada; 31,3% e 53,5% têm denominadores e finalidades diferentes.

| Medida | Resultado | Denominador |
|---|---:|---|
| Implementação | 33,8% | 32 tarefas |
| Integração | 23,0% | 32 tarefas |
| Validação | 35,3% | 32 tarefas |
| Disponibilidade partilhada | 33,8% | 32 tarefas |
| **Prontidão global** | **31,3%** | média ponderada |

Fases: fundações 58,5% (6 tarefas); API core 40,4% (5); canais 28,6% (10); integração 12,9% (5); fecho 16,2% (6).

Famílias oficiais: Web/conteúdo/backoffice/site 37,2%; BD 35,7%; API 33,6%; Mobile colaborador 31,2%; Mobile clínica 12,0%. Diagnósticos sobrepostos, que não entram outra vez no global: Django 52,2%; Node 37,2%; Portal clínica 12,5%; Design/identidade 52,8%; Website/CMS 37,2%; gestão académica 47,2%.

O checklist estrito tem **3/40 capacidades funcionais concluídas (7,5%)**, 22 parciais e 15 ausentes. As concluídas são autenticação/sessão Web admin, gestão de utilizadores e gestão de colaboradores. Nos controlos não funcionais, **2/12 (16,7%)** estão concluídos: CSRF/cookies Web e password hashing/compatibilidade.

Estes rácios estritos não contradizem os 31,3%: o primeiro só conta aceitação completa; o segundo atribui progresso a implementação parcial, integração e testes.

Sprints revistas: Infraestrutura parcial; remoção de mocks parcial; Utilizadores principal concluído; Segurança/Auditoria parcial; Colaboradores principal concluído; Médicos parcial/local; Operational API apenas leitura; Mobile Foundation principal parcial; ABD validada isoladamente mas não promovida. Depois de ABD entraram order status/scaffold na Database e perfil clínica no Django; continuam as colisões 003/005.

## 2. Estado real por módulo

### Base de dados

Neon development, consultada apenas por metadata e com transação read-only: migrations 001/002, 12 tabelas, 0 views, 0 procedures, 4 funções, 7 triggers da aplicação, 40 triggers internos FK, 21 índices, 10 FKs, 12 PKs e 5 uniques. O local `pi4_dev` tem 001/002/003_doctors, 14 tabelas e 48 triggers FK internos.

As sete views e `revoke_user_sessions_audited` da Sprint ABD são propostas testadas isoladamente, não estruturas Neon. O teste ABD passou 6/6, confirmou redução 12→7 queries no cenário e cobriu concorrência/rollback/privilégios. O operacional passou 8/8. Existem duas colisões críticas: `003_doctors.sql`/`003_clinics_profile.sql` e `005_order_status.sql`/`proposals/005_admin_audit.sql`.

### APIs

Django é a API corrente: o Web encaminha `/api` para Django e o Flutter consome auth/capabilities Django. Estão reais health, auth Web/Mobile, sessões, users, collaborators, doctors, leitura clínica de doctors/patients derivados e snapshots de produção. A produção anuncia indisponibilidade, não oferece os comandos obrigatórios; odontograma devolve 501. Suite 81/81 e system check limpo.

Node é anterior/referência: auth, encomendas, catálogo, clínicas e relatórios existem. `clinicsRouter` é criado em `server.ts`, mas não é passado a `createApp`, logo não é montado no arranque real. Testes principais 12/12, clínicas 3/3 e typecheck aprovado. A branch de João com tipos/trabalhos não está integrada em `main`. Persistência Node não foi testada contra uma BD partilhada devido ao requisito de `TEST_DATABASE_URL` isolada e à colisão 003.

### Backoffice e portal

No `main`, login, users, collaborators e doctors usam Django. Dashboard é honesto/vazio. Clínicas, pacientes, encomendas, tipos, trabalhos, relatórios e definições encaminham para placeholders; componentes ricos/fixtures são protótipo. Portal clínica é uma shell, sem fluxo real de encomendas, produção, documentos ou notificações.

### Mobile

O repositório partilhado é `PI4-Mobile`, apesar do checkout `PI4-Mobile-Clinica`; não existe checkout separado de colaborador. A app principal aceita COLLABORATOR, tem login/perfil reais, configuração explícita de API e consulta capabilities. Como a API responde indisponível, filas/comandos não são executados. Testes Flutter 22/22 e analyze limpo; APK encontrado é debug, não release validada.

O percurso clínica está em `clinic_prototype_main.dart`/`clinic_prototype.dart`, com dados locais, fora da entrada principal. Não prova integração nem isolamento.

### Identidade, website e CMS

Existem logos dark/light/icon/monochrome, manual, favicon, launchers e splash. A marca usada é “Atelier”, mas também existe o logo Catarina Domingues; oficialidade por confirmar. O site Dental Couture está no remoto `feature/public-website`, fora de `main`, sem URL de deploy ou QA browser/a11y. CMS, media library, draft, preview e publish não foram encontrados.

### Académico

O enunciado oficial confirma requisitos e prazos. O DOCX encontrado é de PI1/Acampamento Viriato, não deste PI4. A política de privacidade é um template genérico. Não existem issues, PRs ou milestones GitHub; os 32 IDs são plano local.

## 3. Git e disponibilidade partilhada

| Repositório | Branch/HEAD | Estado |
|---|---|---|
| Database | `main` / `3c148769` | limpo, igual ao remoto |
| Django | `main` / `79ae103` | limpo, igual ao remoto |
| API | `main` / `e6b288b` | limpo, igual ao remoto |
| Web | `main` / `24f3536` | limpo, igual ao remoto |
| Mobile | `main` / `6c60e66` | limpo, igual ao remoto |

Branches úteis: Web `feature/public-website` `e5df15f`; Web `tipos-trabalho` `42fb355`; API `tipos-trabalho` `907dc86`; Mobile `feature/mobile-authentication` `a1b6da9`. O checkout `PI_4_LAB_Catarina_Domingues` é uma cópia Web desatualizada e não deve ser usado como fonte corrente. Refs ocultas de agentes não são trabalho partilhado.

## 4. Responsabilidades e progresso da equipa

O Excel distribui domínios: Ana Costa pedidos; Ana Caló clínicas; Daniel colaboradores/médicos; Dinis pacientes; João trabalhos/tipos. O roadmap distribui fases: Ana Costa/Caló conteúdo; Caló/Dinis DB; Daniel/Dinis API; Daniel/João Web; restantes 19 tarefas partilhadas. Ambas as camadas devem ser confirmadas, sem reatribuição retroativa.

| Elemento | Identidade Git | Tarefas | Workstream | Evidência confirmada |
|---|---|---:|---:|---|
| Ana Costa | `anaflcosta2006-bit` | 21 | 26,0% | pedidos Node/Web; perfil clínica Django; conteúdo/marca; protótipo clínica |
| Ana Caló | `Catarina Caló` | 24 | 28,5% | migration/queries clínicas; módulo/testes Node clínicas |
| Daniel Pereira | `Daniel` | 27 | 26,7% | auth/admin Django/Web; BD/ABD; Mobile real; planeamento |
| Dinis Alves | `Dinis-Alves1` | 27 | 27,5% | protótipo Web amplo; trabalho recente DB/API/pacientes por confirmar |
| João Silva | `SilvaCDC297` | 22 | 23,6% | rotas/páginas tipos/trabalhos em branches |

As percentagens incluem as 19 tarefas partilhadas e não são nota, crédito de autoria ou medida de esforço. Commits de merge indicam integração, não autoria integral. Figma, reuniões e trabalho local sem histórico ficam POR CONFIRMAR.

## 5. Prazos, bloqueios e decisões

Prazos confirmados: API 10/12/2026; Backoffice/Mobile/site 20/12; integração 27/12; produção/Moodle 03/01/2027; validação 10/01. API-04 termina em 05/12 sem workflow persistente: risco crítico.

Decisões P0:

1. D19–D26: criação de encomenda/trabalho, paciente/anatomia/odontograma, próxima etapa/colaborador, notas/ficheiros e filas.
2. Sequência/promoção de migrations 003 e 005.
3. Django como backend corrente e destino do código Node útil.
4. PostgreSQL final/DIESTGV, role runtime, TLS, backup e restauro.
5. Escopo obrigatório do CMS e identidade oficial.
6. Executor e revisor de cada uma das 19 tarefas “Todos”.

Caminho crítico: decisões → migrations → contrato Django → encomenda/trabalho/produção persistentes → Web/Mobile → E2E/segurança/restauro → builds/documentação → validação/defesa.

## 6. Backlog sem duplicação

| ID | Pri. | Trabalho | Owner oficial | Data |
|---|---|---|---|---|
| RW-001 | P0 | fechar D19–D26/glossário | owners DB/API + equipa | 06/12 |
| RW-002 | P0 | resolver ordinal 003 | Caló/Dinis | 06/12 |
| RW-003 | P0 | decidir colisão 005 | equipa/owners DB | 07/12 |
| RW-004 | P0 | DIESTGV/TLS/roles/backup/restauro | Caló/Dinis | 08/12 |
| RW-005 | P0 | fixar API corrente e limites Node | Daniel/Dinis | 05/12 |
| RW-006 | P0 | encomendas/trabalhos/tipos no Django | Daniel/Dinis + owners de domínio | 08/12 |
| RW-007 | P0 | comandos de produção concorrentes | Daniel/Dinis | 10/12 |
| RW-008 | P1 | notas/documentos/visibilidade | Daniel/Dinis | 10/12 |
| RW-009 | P0 | montar clínicas Node ou descontinuar | Caló/owners API | 06/12 |
| RW-010 | P0 | módulos reais no Backoffice | Daniel/João + owners | 16/12 |
| RW-011 | P1 | produção/odontograma/anexos Web | Daniel/João + equipa | 20/12 |
| RW-012 | P1 | Portal clínica real | Web + equipa | 20/12 |
| RW-013 | P0 | filas/comandos Mobile colaborador | Todos | 16/12 |
| RW-014 | P1 | histórico/docs/notificações Mobile | Todos | 20/12 |
| RW-015 | P0 | role CLINIC na app única | Todos | 10/12 |
| RW-016 | P1 | médicos/pacientes/trabalhos/odontograma Mobile | Todos | 20/12 |
| RW-017 | P1 | rever/integrar site público | Todos | 12/12 |
| RW-018 | P1 | conteúdo/a11y/SEO/deploy | Todos | 20/12 |
| RW-019 | P1 | decidir/implementar CMS mínimo | Todos | 08/12 |
| RW-020 | P0 | primeiro E2E vertical | Todos | 15/12 |
| RW-021 | P0 | matriz de segurança/isolamento | Todos | 27/12 |
| RW-022 | P1 | QA browser responsivo/a11y | Todos | 27/12 |
| RW-023 | P1 | relatório PI4/diagramas/manual | Todos | 03/01 |
| RW-024 | P0 | builds/pacote/restauro reproduzíveis | Todos | 03/01 |
| RW-025 | P1 | demo/evidências/contingência | Todos | 10/01 |

Aceitação mínima do primeiro vertical: admin/clínica/colaborador autenticam; duas clínicas ficam isoladas; tipo tem etapas; encomenda/trabalho persistem; claim concorrente tem um vencedor; start/pause com motivo/resume/complete/forward persistem após restart; interno não é exposto; logout/expiração bloqueiam; instalação e restauro são reproduzíveis.

## 7. Atualização do Excel

Excel atual: `C:\Users\dp906\Downloads\PI4_ControloProgressoProjecto_design_melhorado.xlsx`, 26/11/2026 15:35. Folhas `Tracking Projecto` A1:I68 e `Notas de Atualização` A1:B34. Não tem tabelas/gráficos/dashboard/Gantt real; contém 99 shapes e uma fórmula global que espera 44 valores. O original não foi alterado.

Atualizações das 44 tarefas-folha:

| Linha | ID | Anterior | Proposto | Estado proposto resumido |
|---:|---|---:|---:|---|
| 6 | T1.1 | 100 | 100 | concluído |
| 7 | T1.2 | 100 | 100 | concluído, evidência parcial |
| 8 | T1.3 | 100 | 100 | fase histórica concluída |
| 9 | T1.4 | 100 | 100 | confirmar autores |
| 10 | T1.5 | 100 | 100 | concluído/manutenção |
| 13 | T2.1 | 100 | 100 | conteúdo histórico concluído |
| 14 | T2.2 | 100 | 100 | navegação histórica concluída |
| 15 | T2.3 | 100 | 100 | protótipo histórico concluído |
| 16 | T2.4 | 100 | 100 | arquitetura histórica concluída |
| 17 | T2.5 | 100 | 75 | validação bloqueada |
| 18 | T2.5.1 | 100 | 75 | validação bloqueada |
| 19 | T2.5.2 | 100 | 50 | parcial; owner por confirmar |
| 20 | T2.6 | 100 | 100 | protótipo histórico concluído |
| 21 | T2.7 | 0 | 10 | usabilidade formal pendente |
| 22 | T2.8 | 50 | 10 | privacidade bloqueada |
| 23 | T2.8 | 100 | 75 | reunião: evidência parcial |
| 26 | T3.1 | 0 | 75 | conteúdo em validação |
| 27 | T3.2 | 75 | 50 | BD/servidor bloqueado |
| 28 | T3.3 | 10 | 31,3 | estimativa auditada |
| 30 | 3.3.1.1 | 40 | 25 | Mobile trabalhos parcial |
| 31 | 3.3.1.2 | 40 | 25 | Mobile pedidos protótipo |
| 32 | 3.3.1.3 | 40 | 25 | Mobile clínicas protótipo |
| 33 | 3.3.1.4 | 45 | 50 | auth/perfil real, operações bloqueadas |
| 34 | 3.3.1.5 | 40 | 25 | pacientes protótipo/derivado |
| 36 | 3.3.2.1 | vazio | 25 | API tipos branch |
| 37 | 3.3.2.2 | vazio | 50 | pedidos Node legado |
| 38 | 3.3.2.3 | vazio | 50 | clínicas parciais/router defeituoso |
| 39 | 3.3.2.4 | 40 | 75 | Django principal; Neon pendente |
| 40 | 3.3.2.5 | vazio | 25 | paciente derivado |
| 42 | 3.3.3.1 | vazio | 25 | branch/protótipo |
| 43 | 3.3.3.2 | vazio | 25 | camada parcial |
| 44 | 3.3.3.3 | vazio | 10 | placeholder |
| 45 | 3.3.3.4 | 15 | 75 | integrado local |
| 46 | 3.3.3..5 | vazio | 25 | protótipo não roteado |
| 48 | 3.3.4.1 | vazio | 75 | modelo principal |
| 49 | 3.3.4.2 | vazio | 75 | modelo principal |
| 50 | 3.3.4.3 | vazio | 75 | principal/promoção pendente |
| 51 | 3.3.4.4 | 60 | 50 | local/Neon divergentes |
| 52 | 3.3.4.5 | vazio | 10 | sem entidade paciente |
| 53 | T3.4 | 10 | 23,0 | integração auditada |
| 56 | T4.1 | 0 | 25 | testes técnicos parciais |
| 57 | T4.2 | 0 | 10 | conformidade iniciada |
| 60 | T5.1 | 0 | 25 | docs técnicas; relatório ausente |
| 61 | T5.2 | 0 | 0 | distribuição final por iniciar |

Preservar T2.8/MP2.1 duplicados e `3.3.3..5` até haver mapeamento histórico aprovado. Adicionar as tarefas novas do backlog numa única tabela, com bloqueio/dependência/evidência, sem apagar histórico. Não substituir `Notas de Atualização!B5` por valor estático; criar área distinta de prontidão auditada e um dashboard/Gantt apenas depois de validar referências.

## 8. Comunicação à equipa

Mensagem geral sugerida:

> Pessoal, o ponto de 04/12 dá **31,3% de prontidão global estimada**: Web 37,2%, BD 35,7%, API 33,6%, Mobile colaborador 31,2% e Mobile clínica 12,0%. Temos bases reais fortes em auth/admin/testes, mas o risco está na fragmentação entre Django, Node, branches e protótipos. Esta semana precisamos de fechar D19–D26, migrations 003/005, uma API corrente e o primeiro vertical persistente. O prazo API de 10/12 está em risco crítico e condiciona Web/Mobile de 20/12 e integração de 27/12. Proponho executor + revisor em cada tarefa partilhada, sem mudar os owners oficiais. Quem tiver Figma, atas, commits locais ou testes não encontrados deve partilhar as referências.

Mensagens individuais resumidas:

- **Ana Costa — 26,0%:** pedidos, clínica e conteúdo confirmados; validar conteúdo/identidade e integrar o protótipo clínica após fechar API. A integração não lhe é atribuída unilateralmente.
- **Ana Caló — 28,5%:** clínicas DB/Node confirmadas; prioridade à sequência 003, clean install, DIESTGV/restauro e backend corrente.
- **Daniel — 26,7%:** base Django/Web/Mobile/BD forte; prioridade ao vertical persistente, comandos concorrentes e integração com owners de domínio.
- **Dinis — 27,5%:** protótipo Web confirmado; pedir evidência atual de pacientes/DB/API antes de redistribuir; fechar modelo de paciente/odontograma e contrato com os pares.
- **João — 23,6%:** trabalhos/tipos em branches confirmados; reconciliar com Django, integrar no `App` e validar dados/testes reais.

## 9. Validação e limites

Passaram: Database 10/10; Django 81/81 e check; ABD 6/6; operacional 8/8; Node 12/12 e clínicas 3/3; typecheck API/Web; Flutter 22/22 e analyze. Não foram executados E2E completo, QA browser, dispositivo Android, deploy, restore DIESTGV ou teste de persistência Node em BD partilhada.

A inspeção Excel usou Excel COM/OOXML read-only porque `@oai/artifact-tool` não estava instalado. PDFs foram lidos com pypdf/PyMuPDF porque Poppler não estava disponível. Estas limitações estão registadas e não alteraram ficheiros-fonte.

## 10. Artefactos produzidos

Foram criados no mesmo diretório: `00-EXECUTIVE-SUMMARY.md` a `10-EVIDENCE-INDEX.md`, `progress-tasks.csv`, `progress-modules.csv`, `progress-members.csv`, `excel-updates.csv`, `remaining-work.csv`, `08-EXCEL-UPDATE-PROMPT.txt` e este consolidado. Os CSV são as fontes estruturadas para Excel e planeamento; os Markdown mantêm justificação, evidência e comunicação.


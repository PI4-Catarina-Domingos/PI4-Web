# Índice de evidências

## Âmbito e cadeia de custódia

Data de corte: 04/12/2026. A inspeção foi local e remota em modo de leitura. Não houve pull/fetch mutável, merge, rebase, reset, commit, push, migration, alteração de privilégios ou escrita Neon. Não foram lidos nem copiados registos clínicos; as queries de BD limitaram-se a metadata/catálogos/ledger e `transaction_read_only=on`.

## Repositórios

| Repositório | Evidência principal |
|---|---|
| `D:\GitHub\PI4-Database` | `migrations/`, `proposals/`, `queries/`, `scripts/`, `test/`, `docs/ABD-DATABASE-LOGIC.md`, histórico Git |
| `D:\GitHub\PI4-Django` | `api/v1/`, `apps/`, `docs/`, `scripts/test-abd-postgres.py`, `scripts/test-operational-postgres.py`, settings e histórico Git |
| `D:\GitHub\PI4-API` | `src/server.ts`, `src/app.ts`, `src/auth*`, `src/orders/`, `src/clinics/`, `test/`, histórico/branches Git |
| `D:\GitHub\PI4-Web` | `src/App.tsx`, páginas admin, clientes API, `vite.config.ts`, `public/brand/`, `planning/`, branches `feature/public-website` e `tipos-trabalho` |
| `D:\GitHub\PI4-Mobile-Clinica` | `mobile_colaborador/lib/`, `test/`, assets Android, README, APK debug, histórico Git; remoto `PI4-Mobile` |

`D:\GitHub\PI4-Mobile-Colaborador` não existe. `D:\GitHub\PI_4_LAB_Catarina_Domingues` é um checkout Web desatualizado e foi tratado apenas como evidência histórica. `D:\TDM\PI4` não existe nesta máquina.

## Planeamento e auditorias locais

- `D:\GitHub\PI4-Web\planning\architecture\IMPLEMENTATION-ROADMAP.md` — 32 tarefas, owners, datas, dependências, D19–D26.
- `D:\GitHub\PI4-Web\planning\phase3\REPORT.md` e `plan.json` — plano e Gantt de base.
- `D:\GitHub\PI4-Web\planning\architecture\API-CONTRACT.md` e demais documentos de domínio.
- `D:\GitHub\PI4-Web\planning\audits\2026-11-30-estado-real-pi4.md`.
- `D:\GitHub\PI4-Web\planning\audits\2026-11-30-sprint-0-1-implementation.md`.
- `D:\GitHub\PI4-Web\planning\audits\2026-12-01-administrative-consolidation.md`.
- `D:\GitHub\PI4-Web\planning\audits\2026-12-01-sprint-2-implementation.md`.
- `D:\GitHub\PI4-Web\planning\audits\2026-12-02-administrative-release.md`.
- documentação das Sprints 0, 0.5, 1, 1.5, 2, 3, 3.5, 4A e ABD nos READMEs/docs/histórico dos repositórios.

## Documentos académicos e cliente

Localizados em Downloads/Desktop/OneDrive Desktop:

- `PI4_Projeto_2627.pdf` — enunciado oficial, 8 páginas; requisitos, fases, avaliação e commits individuais.
- `Arquitetura_PI4_2627.pdf` — arquitetura académica.
- `Tutorial_PI4_Neon_pgAdmin.pdf` — orientação de infraestrutura.
- `notas_cliente.pdf` — 3 páginas manuscritas; vários tipos por encomenda, timestamps por etapa, encaminhamento e sequências de produção.
- `Politica de Privacidadepdf.pdf` — template genérico com placeholders; não está pronto para entrega.
- `RELATÓRIO PI FINAL.docx` — 24 páginas/2395 palavras; projeto PI1 “Acampamento Viriato”, sem comments/revisions; não é relatório deste PI4.
- `Reporta_Divisao_Trabalho_Grupo.pdf` — projeto AI3 não relacionado.

Não foi localizado um relatório Word PI4 atual. Os PDFs foram extraídos com `pypdf`/PyMuPDF; páginas manuscritas foram inspecionadas visualmente. Poppler não estava disponível. O Word foi inspecionado read-only por COM.

## Excel

- Atual: `C:\Users\dp906\Downloads\PI4_ControloProgressoProjecto_design_melhorado.xlsx` — 26/11/2026 15:35, 19 999 bytes.
- Anterior: `C:\Users\dp906\Desktop\PI4_ControloProgressoProjecto_v1.xlsx` — 26/11/2026 15:33, 38 702 bytes.
- PDF histórico: OneDrive Desktop `PI4_ControloProgressoProjecto_v1.pdf`.

Inspeção read-only por Excel COM e OOXML; renderização das 8 páginas verificada visualmente. O pacote `@oai/artifact-tool`, preferido pela skill de spreadsheets, não estava instalado (`Module not found`), pelo que se usou o fallback read-only. Nenhum workbook foi guardado.

## Git e GitHub

- `git status`, `git log`, `git show`, `git branch -a`, `git rev-list` e `git ls-remote` foram usados sem alterar refs locais.
- `gh` autenticado consultou repositórios privados, PRs, issues e milestones: nenhum registo aberto/fechado encontrado.
- Remotos `main` confirmados: Database `3c148769`, Django `79ae103`, API `e6b288b`, Web `24f3536`, Mobile `6c60e66`.
- Branches relevantes: Web `feature/public-website` `e5df15f`, Web `tipos-trabalho` `42fb355`, API `tipos-trabalho` `907dc86`, Mobile `feature/mobile-authentication` `a1b6da9`.

## Base de dados

### Neon development, read-only

Metadata confirmada: migrations 001/002; 12 tabelas; 0 views; 0 procedures; 4 funções; 7 triggers app; 40 triggers internos FK; 21 índices; 10 FKs; 12 PKs; 5 uniques. `PUBLIC` sem `USAGE`/`CREATE` no schema. Não foram listadas credenciais, nomes clínicos ou linhas de negócio.

### PostgreSQL local `pi4_dev`, read-only

Migrations 001/002/003_doctors; 14 tabelas; 0 views/procedures; 4 funções; 7 triggers app; 48 triggers FK internos.

### Propostas ABD

- `proposals/2026-12-02-abd-read-views.sql` — views propostas.
- `proposals/2026-12-02-abd-audited-session-revocation.sql` — procedure proposta.
- `proposals/2026-12-02-abd-doctor-clinics-view.sql`.
- `proposals/005_admin_audit.sql` — colide no ordinal com migration 005.
- `docs/ABD-DATABASE-LOGIC.md` e `queries/inventory_pi4_objects.sql`.

## Validações executadas

| Área | Validação | Resultado |
|---|---|---:|
| Database | `npm.cmd test` | 10/10 |
| Django | suite `manage.py test` | 81/81 |
| Django | `manage.py check` | sem issues |
| ABD isolado | `scripts/test-abd-postgres.py` | 6/6 |
| Operacional isolado | `scripts/test-operational-postgres.py` | 8/8 |
| Node API | `npm.cmd test` | 12/12 |
| Node clínicas | teste `test/clinics.test.ts` executado separadamente | 3/3 |
| Node API | typecheck | aprovado |
| Web | `npx.cmd tsc --noEmit` | aprovado |
| Flutter | `flutter test` | 22/22 |
| Flutter | `flutter analyze` | sem issues |

Os testes de persistência Node não foram corridos contra uma BD partilhada: exigem `TEST_DATABASE_URL` isolada e a sequência de migrations tem ordinal duplicado. Não foi executado QA browser interativo, teste em dispositivo Android, deploy, restore no DIESTGV ou ensaio E2E completo. A pasta temporária criada pelo teste operacional isolado foi removida após sucesso; nenhum artefacto do projeto foi eliminado.

## Artefactos desta auditoria

- [00-EXECUTIVE-SUMMARY.md](00-EXECUTIVE-SUMMARY.md)
- [01-FUNCTIONAL-STATUS.md](01-FUNCTIONAL-STATUS.md)
- [02-GIT-AND-CONTRIBUTIONS.md](02-GIT-AND-CONTRIBUTIONS.md)
- [03-TEAM-PROGRESS.md](03-TEAM-PROGRESS.md)
- [04-PROGRESS-METHODOLOGY.md](04-PROGRESS-METHODOLOGY.md)
- [05-REMAINING-WORK.md](05-REMAINING-WORK.md)
- [06-DEPENDENCIES-AND-RISKS.md](06-DEPENDENCIES-AND-RISKS.md)
- [07-EXCEL-UPDATE-MATRIX.md](07-EXCEL-UPDATE-MATRIX.md)
- [08-EXCEL-UPDATE-PROMPT.txt](08-EXCEL-UPDATE-PROMPT.txt)
- [09-TEAM-MESSAGES.md](09-TEAM-MESSAGES.md)
- [progress-tasks.csv](progress-tasks.csv), [progress-modules.csv](progress-modules.csv), [progress-members.csv](progress-members.csv), [excel-updates.csv](excel-updates.csv), [remaining-work.csv](remaining-work.csv)
- [PI4-PROGRESS-CONSOLIDATED.md](PI4-PROGRESS-CONSOLIDATED.md)


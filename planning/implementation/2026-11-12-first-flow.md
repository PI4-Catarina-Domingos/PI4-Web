# PI4 — auditoria e primeiro incremento de persistência

Data: 12/11/2026, Europe/Lisbon. Trabalho local concluído dentro do recorte confirmado na sessão. Não equivale à conclusão de DB-01/02/03, API-01/02/03 ou do MVP.

## Autorizações e recorte

Foram lidos os documentos de `planning/architecture/` e `planning/phase3/`, incluindo as classificações A/B/C e D01–D18. O pedido desta sessão autoriza implementação, substituindo os limites da tarefa documental anterior; não aprova automaticamente as propostas de negócio.

Após a auditoria inicial, o utilizador autorizou verificar os remotos, clonar API/Database nos respetivos diretórios irmãos se vazios e implementar sem push. Confirmou explicitamente o recorte: médico/paciente como texto obrigatório, clínica opcional e trabalhos com cópias das etapas; sem estados de produção, prazos, urgências, entrega ou odontograma. Criação/consulta testadas internamente com PostgreSQL; rotas HTTP normais bloqueadas até autenticação real.

## Repositórios e implementação encontrada

| Diretório | Estado observado |
|---|---|
| `D:\GitHub\PI4-Web` | `main`, HEAD `1bedd2b`; árvore limpa à entrada. React com dados de demonstração em `src/App.tsx`, criação em estado local, login simulado; não foram encontradas chamadas fetch/axios ou persistência de aplicação em src. Protótipo preservado. |
| `D:\GitHub\PI4-API` | Não existia. Remoto confirmado vazio por CLI: size=0, branches vazias, commits devolvem 409 “Git Repository is empty”. Clonado para este destino após verificar a sua ausência; ficheiros novos ainda sem commit. |
| `D:\GitHub\PI4-Database` | Mesma confirmação de ausência local e remoto vazio; clonado sem sobrepor ficheiros. Ficheiros novos ainda sem commit. |
| `D:\GitHub\PI4-Mobile` | Não encontrado na pesquisa local de D:\GitHub; não criado. |
| `D:\GitHub\PI4-Mobile-Clinica` | Apenas `.git`, sem commits/ficheiros versionados; preservado. |
| `D:\GitHub\PI_4_LAB_Catarina_Domingues` | Branch `feature/public-website`, HEAD `797df39`, 6 commits alcançáveis, 100 ficheiros versionados, sem alterações locais observadas. Contém Flutter em `mobile_colaborador`, dados demonstrativos, login fictício e testes existentes. Há também scaffold aninhado, identificado no README como anterior. Não migrado nem modificado. |

A pesquisa local percorreu D:\GitHub, excluindo dependências, artefactos de build e ligações de diretórios. Não prova ausência de cópias noutros discos/computadores; o utilizador não confirmou outros caminhos. O estado de tracking do Web/projeto antigo é o estado Git local, sem fetch para comprovar sincronização remota.

O conector GitHub devolveu 404 para API/Database; isso não foi tratado como prova de vazio. A CLI autenticada confirmou ambos em `PI4-Catarina-Domingos`, apenas por GET. Clonagem apenas de leitura remota. Para leitura dos repositórios antigos foi usada `safe.directory` limitada ao processo, sem modificar configuração Git persistente.

## Ambiente

| Item | Verificação |
|---|---|
| Node/npm | Node 24.17.0, npm 11.13.0 disponíveis. O Web declara Node 22 e pnpm 10.34.3 em `.mise.toml`; pnpm e mise não estão no PATH. |
| Web | React 19/Vite 8/Tailwind 4 declarados. Dependências não resolvidas a partir do checkout, sem node_modules local; build Web não executado nem dependências alteradas. |
| API | Instalados Express 5.3.0, pg 8.23.1, Zod 4.6.7, TypeScript 5.9.3, tsx 4.23.15 e tipos; lockfile incluído. Instalação sem scripts de terceiros. |
| Database | pg 8.23.1 instalado e fixado no lockfile. |
| PostgreSQL | Serviço `postgresql-x64-18` ativo; binários em `D:\PostgreSQL\18\bin`, versão 18.4; 127.0.0.1:5432 aceita ligações. psql/postgres/pg_isready não estavam no PATH. Não foram usados dados/credenciais dessa instância. |
| Teste PostgreSQL | Cluster separado criado com SCRAM, password aleatória, loopback e porta dinâmica. Migrações e testes reais concluídos; cluster desligado e ficheiro transitório de password removido. |
| Flutter/Dart | Executáveis no PATH; metadados locais do SDK indicam Flutter 3.47.5 e Dart 3.13.4. Não foram executados builds/testes Flutter nesta sessão. |
| Docker | Não encontrado no PATH; não foi necessário. |
| PowerShell | Execução de .ps1 desativada. O executor de testes foi implementado em Node, sem alterar a política de execução. |

## Modelo e endpoints

Implementado: `clinics`, `work_types`, `work_type_stages`, `orders`, `works`, `work_stages`, no schema `pi4`, e registo `schema_migrations`. A encomenda guarda `doctor_name`/`patient_name` obrigatórios, `clinic_id` opcional, UUID e instante técnico. Os trabalhos guardam snapshots do nome do tipo e das etapas. Não são criados cadastros de médico/paciente nem contas a partir de nomes.

FKs, posições únicas, validações e triggers diferidas protegem integridade e existência de trabalhos/etapas no commit. Locks coordenam captura e edição do catálogo. Os snapshots são preservados quando o catálogo muda. A criação é uma transação num único client PostgreSQL, com rollback total.

| Endpoint | Estado real |
|---|---|
| `GET /api/health` | Implementado; verifica SELECT 1. 200/503, sem detalhes da ligação. Não verifica versão do schema. |
| `POST /api/v1/orders` | Adapter implementado e exercitado no harness de testes: 201 + Location, nomes livres e vários trabalhos. Bloqueado no servidor normal. |
| `GET /api/v1/orders/{id}` | Adapter lê dados persistidos; contexto interno limita a clínica. Bloqueado no servidor normal. |
| `GET /api/v1/orders` | Adapter limita a 20 resumos no âmbito do contexto interno. Sem cursor/filtros neste ensaio. Bloqueado no servidor normal. |

No servidor normal, todos os métodos de `/api/v1/orders`, subcaminhos e `/api/orders` devolvem `503 ORDER_FLOW_NOT_ENABLED`. Não existe token/flag/header de bypass. O servidor escuta apenas 127.0.0.1. Contextos sintéticos de testes não são autenticação, e o adapter não está montado por `server.ts`.

Limites técnicos provisórios: nomes 1–200 caracteres após trim; 1–50 trabalhos; campos desconhecidos rejeitados. O DTO experimental contém só o recorte aprovado. O contrato documental mais amplo e OpenAPI final continuam pendentes. Não há API separada para Web e Mobile.

## Ficheiros criados

### PI4-API — 20 ficheiros para revisão

```text
.env.example
.gitignore
README.md
package.json
package-lock.json
tsconfig.json
tsconfig.build.json
scripts/test-local-postgres.mjs
src/app.ts
src/config.ts
src/database.ts
src/errors.ts
src/server.ts
src/orders/router.ts
src/orders/service.ts
src/orders/validation.ts
test/helpers.ts
test/http.test.ts
test/persistence.test.ts
test/unit.test.ts
```

### PI4-Database — 7 ficheiros para revisão

```text
.env.example
.gitignore
README.md
package.json
package-lock.json
migrations/001_order_capture.sql
scripts/migrate.mjs
```

### PI4-Web

Apenas este relatório: `planning/implementation/2026-11-12-first-flow.md`. Nenhuma alteração ao protótipo, configurações ou dependências Web.

Artefactos locais ignorados: dependências nos dois novos repositórios, build `PI4-API/dist`, cluster desligado e logs em `PI4-API/.test-postgres/run-118e577031096099edffdba3`. Não constituem ficheiros para commit. Não foi criado `.env` com credenciais reais.

## Testes e resultados

| Comando em PI4-API | Resultado |
|---|---|
| `npm.cmd run typecheck` | Passou. |
| `npm.cmd test` | 7 testes passaram, zero falhas/ignorados. |
| `node scripts/test-local-postgres.mjs` | 9 cenários de integração passaram; runner Node conta 10 incluindo o teste agregador. PostgreSQL real 18.4. |
| `npm.cmd run build` | Passou. |

Cobertura: nomes livres, valores/campos inválidos, destinos de ambiente, health positivo/negativo, bloqueio HTTP incluindo headers falsificados, migração numa base vazia e repetição, checksum alterado, persistência noutra ligação, clínica sem conta, isolamento de consulta por contexto, rollback após falha do segundo trabalho, snapshots após alteração de catálogo e restrições SQL. Criação e consulta HTTP exercitadas apenas no harness interno de teste.

Verificações adicionais: sintaxe dos executores Node, dependências instaladas, exclusão de build/cluster/passwords pelo Git, estado Git e ausência de alterações em src/configurações Web. Confirmado que o cluster temporário parou e o serviço PostgreSQL original continua ativo. Não foram executados testes de UI, autenticação real, concorrência completa, backup/restauro ou DIESTGV.

## Bloqueios e próximos passos

1. **Acesso real:** D01/D15 e autenticação/autorização centralizadas continuam por implementar. Testes com contextos sintéticos não satisfazem API-02. Antes de ligar clientes, testar sessões, revogação e isolamento com duas identidades reais; aplicar projeções D08.
2. **Contrato/modelo definitivo:** fechar D02 (cadastros opcionais), D03 (estados/prazos), D08 (visibilidade), D09 (anatomia) e D13 (idempotência). Implementar versões publicadas de catálogo e OpenAPI comum. Repetir a criação atual cria nova encomenda; não existe replay seguro.
3. **Âmbito posterior:** entrega/cancelamento dependem de D05/D06; não foi escolhida política silenciosamente. Referências comerciais, auditoria de ator, materiais, anexos e notificações não estão implementados.
4. **Infraestrutura:** D11/D12 e autorização própria antes de deploy/DIESTGV/dados reais. READMEs incluem preparação local e roles separadas, mas os comandos de provisionamento na instância existente não foram executados.
5. **Clientes:** só integrar React e Flutter após disponibilizar rotas realmente protegidas. Preservar/reconciliar o Flutter existente no projeto antigo antes de iniciar a app única PI4-Mobile.

O fluxo de persistência é operacional nos testes; não está disponível a utilizadores via HTTP normal. Não houve commit, push, criação de Issues, alterações remotas, migração DIESTGV ou sobrescrita de trabalho preexistente.

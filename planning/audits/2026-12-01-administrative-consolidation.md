# PI4 — Consolidação administrativa: Sprint 1.5, validação Sprint 2 e Sprint 3

Data: 1 de dezembro de 2026  
Destino ativo: Neon development `br-icy-hall-bjuudymk`, `neondb`, schema `pi4`

## Resultado executivo

- Utilizadores e Colaboradores continuam funcionais contra a Neon development.
- Colaboradores foi validado visualmente em Edge local, incluindo criação, edição, permissões, desativação, refresh, filtros, erro e viewport 390×844.
- Médicos está implementado em Django e React e aprovado em testes isolados.
- Médicos ainda não está operacional na Neon: as tabelas não existem e a API devolve 503 explícito, não HTTP 500 nem sucesso fictício.
- Nenhuma migration, role, grant ou tabela foi aplicada à Neon nesta execução.

## Sprint 1.5 — segurança e infraestrutura

### Roles atuais

| Ambiente | Role observada | Estado |
|---|---|---|
| Local `pi4_dev` | `pi4_runtime` | É owner da base/schema e tem privilégios estruturais e DML total; não é runtime mínimo. |
| Neon development | `neondb_owner` | `CREATEDB` e `CREATEROLE`; continua a ser a credencial efetivamente usada pelo Django. |

Não existem sequences nem views em `pi4`. Existem quatro funções de trigger; o runtime não as invoca diretamente. A proposta concede apenas CONNECT, USAGE e DML explícito às tabelas usadas. O Django passou a preferir `NEON_RUNTIME_DATABASE_URL`, mantendo `NEON_DATABASE_URL` como fallback temporário para não interromper o ambiente antes do provisionamento protegido.

SQL preparado, não aplicado: `PI4-Database/proposals/2026-12-01-neon-runtime-role.sql`.

### Migrations

Estado do ledger:

- Local: `001_order_capture.sql`, `002_auth_sessions.sql`, `003_doctors.sql`.
- Neon development: `001_order_capture.sql`, `002_auth_sessions.sql`.

A duplicação do ordinal 003 torna a pasta atual incompatível com o histórico local. Estratégia proposta:

1. Preservar `003_doctors.sql` sem alterações.
2. Renomear os nunca aplicados `003_clinics_profile.sql` → `005_clinics_profile.sql` e `004_order_optional_works.sql` → `006_order_optional_works.sql`.
3. Criar `004_doctors_status.sql`, adicionando estado lógico a médicos/associações e unicidade normalizada da licença.
4. Adicionar um limite explícito ao migrador e aplicar apenas até 004; clínicas/encomendas permanecem pendentes.

A sequência 001/002/003_doctors/004_doctors_status foi aplicada duas vezes numa PostgreSQL isolada: primeira aplicação completa, segunda idempotente. Colunas, relações e duplicado de licença foram verificados. Nada foi aplicado a `pi4_dev` ou Neon.

### Auditoria administrativa

Foi preparada uma tabela append-only com ator opcional, entidade, operação, instante, nomes de campos alterados e resultado confirmado. Não guarda valores de password, hashes, tokens ou dados clínicos. UPDATE/DELETE seriam bloqueados por trigger; o runtime teria apenas SELECT/INSERT.

Falhas que provoquem rollback não podem ser auditadas atomicamente na mesma transação PostgreSQL; devem ir para logging operacional separado. Não foi simulada auditoria em `localStorage`.

SQL preparado, não aplicado: `PI4-Database/proposals/2026-12-01-admin-audit.sql`.

## Sprint 2 — Colaboradores

### Validação visual real

Passaram: login ADMIN, navegação, listagem, pesquisa, filtros, detalhe, criação, edição, permissões, desativação, persistência após refresh, seleção do modo de associação de conta existente e erro real para pesquisa inválida. As repetições de diagnóstico deixaram 13 contas visuais sintéticas; as 13 estão inativas e têm zero sessões ativas. Não foram apagadas devido à política sem hard delete.

Foi corrigida a responsividade administrativa: sidebar compacta, topbar reduzida, título legível, filtros/KPIs empilhados e tabela com scroll interno em 390×844. O design preto/champanhe foi preservado.

### Evolução proposta do perfil profissional

| Campo | Origem recomendada |
|---|---|
| Nome completo, email, estado de login, criação | Reutilizar `users`; não duplicar. |
| Permissões operacionais | Reutilizar `collaborator_permissions`. |
| Código interno, telefone, função, data de entrada, estado laboral | Nova tabela `collaborator_profiles`, PK/FK `user_id`, apenas após aprovação. |
| Especialidades | Relação normalizada apenas se o catálogo/requisito for aprovado. |
| Fotografia | Referência a media privada; depende da política de ficheiros. |
| Atividade/trabalhos | Depende do futuro modelo de produção; não derivar estatísticas fictícias. |

Estado laboral deve ser distinto de `users.active`: desativar login não apaga o vínculo histórico, e cessar atividade laboral não deve reescrever produção passada.

## Sprint 3 — Médicos

### Domínio preservado

- Médico é uma entidade profissional, não uma conta de autenticação.
- `doctor_clinics` mantém N:N: um médico pode estar associado a várias clínicas.
- Associações e médicos são desativados logicamente; não existe hard delete.
- `orders.doctor_name` e texto livre permanecem inalterados.
- Não foi criada tabela de pacientes nem FK de encomendas; D02/D22 continuam pendentes.

### Endpoints implementados

| Método | Endpoint | Função |
|---|---|---|
| GET/POST | `/api/v1/admin/doctors` | Lista/filtros/opções e criação transacional. |
| GET/PATCH | `/api/v1/admin/doctors/{id}` | Detalhe, edição, estado e conjunto de clínicas. |

Incluem ADMIN no servidor, CSRF, validação, transações, duplicado de licença, relações válidas, filtros por texto/estado/clínica e respostas sem informação sensível. Enquanto o schema falta, devolvem 503 `doctors_unavailable`.

O Backoffice inclui listagem, filtros, detalhe profissional, criação/edição, associações, estado, loading/vazio/erro/sucesso e aviso honesto de que histórico de encomendas/pacientes ainda não está integrado.

## Testes

| Verificação | Resultado |
|---|---|
| Django `check` | Aprovado |
| Django isolado | 65/65 |
| Médicos administrativos | criação, edição, persistência, N:N, duplicados, estado, CSRF e roles aprovados |
| React TypeScript/build | Aprovados; apenas avisos futuros já existentes do loader Vite |
| Flutter analyze/test | Sem problemas; 14/14 |
| Migrador unitário | 7/7 |
| Sequência proposta em PostgreSQL isolada | Aprovada e idempotente |
| API Node typecheck/test | Aprovado; 10/10 |
| Health direto/proxy | 200, `neon-development` |
| Colaboradores direto | 200 |
| Médicos direto/proxy antes da DDL | 503 esperado |

## Ficheiros principais desta execução

### Django

- `api/v1/admin_doctors.py`
- `apps/doctors/admin_service.py`
- `apps/doctors/models.py`
- `api/v1/urls.py`
- `api/v1/test_admin_users.py`
- `config/database.py`, `.env.example`, `apps/core/test_database.py`

### Web

- `src/AdminDoctorsPage.tsx`, `src/adminDoctors.ts`
- `src/App.tsx`, `src/index.css`
- `planning/architecture/IMPLEMENTATION-ROADMAP.md`

### Database

- `proposals/004_doctors_status.sql`
- `proposals/2026-12-01-migration-sequence.md`
- `proposals/2026-12-01-neon-runtime-role.sql`
- `proposals/2026-12-01-admin-audit.sql`
- `scripts/test-proposed-doctors.mjs`

## Identidade visual

Não foi encontrado qualquer PNG/SVG/ICO/WebP nos cinco repositórios PI4. O logótipo não foi inventado. É necessário receber o original, preferencialmente SVG e variantes clara/escura, antes de integrar login, sidebar, favicon e Mobile.

## Git e proposta de commits

Não foram feitos commits, pushes, merges ou rebases. O worktree contém alterações acumuladas das Sprints 0–3 e diretórios anteriores `1x/`, `Recursos_ADM/` e `recursos_ficha9/`, preservados.

Proposta futura, depois de revisão:

1. `PI4-Django`: autenticação/ambientes acumulados das Sprints 0–2.
2. `PI4-Django`: API administrativa de médicos e testes.
3. `PI4-Database`: correção aprovada da sequência e migration de médicos.
4. `PI4-Database`: runtime role/auditoria, apenas se aprovados.
5. `PI4-Web`: módulos administrativos Utilizadores/Colaboradores/Médicos e responsividade.
6. `PI4-Mobile-Clinica`: remoção anterior do demo implícito e regressão de sessão, sem misturar com Sprint 3.
7. Documentação/roadmap num commit separado.

Artefactos temporários: o cluster isolado está parado e ignorado em `.test-postgres/doctors-a3ccbca6c4fbbe408292fa3d`; o ficheiro de password temporário foi removido. Capturas sintéticas ficaram no diretório temporário do Windows. A remoção automática foi recusada pelo ambiente de execução; nenhum destes artefactos é versionado.

## Estado operacional e retoma

- PostgreSQL local: 5432, ativo e preservado.
- Django: 8000, Neon development, ainda com `neondb_owner`.
- Vite: 8443, proxy operacional.
- pgAdmin e Opera abertos; emulador Android `emulator-5554` ativo.
- Production não foi tocada.

Ponto de retoma após autorização:

1. Renomear apenas migrations nunca aplicadas e promover a proposta 004.
2. Acrescentar limite/guard ao migrador e repetir o ensaio isolado.
3. Aplicar 003+004 exclusivamente à Neon development.
4. Validar CRUD HTTP/React real de Médicos.
5. Criar `pi4_runtime_development`, introduzir password protegida, configurar `NEON_RUNTIME_DATABASE_URL` e repetir health/auth/CRUDs antes de abandonar o owner.
6. Aplicar auditoria append-only apenas se também for autorizada.

# Sprint 1 - Evidencias para o relatório académico

Data: 18/11/2026

Este documento consolida evidencias locais da Sprint 1 de autenticação. Não substitui o relatório académico nem aprova decisões pendentes.

## Arquitetura aplicacional

- PI4-Web: React 19, TypeScript e Vite.
- PI4-API: Express 5 e TypeScript.
- PI4-Database: PostgreSQL 18.4.
- PI4-Mobile: aplicação Flutter única, ainda demonstrativa e separada da autenticação real.
- Configuração real do login: Web → proxy Vite `/api` → Express → PostgreSQL.
- As rotas de encomendas continuam bloqueadas em todos os ambientes.

Ficheiros principais:

- `PI4-Web/src/auth.ts`
- `PI4-Web/src/App.tsx`
- `PI4-Web/vite.config.ts`
- `PI4-API/src/auth.ts`
- `PI4-API/src/auth-router.ts`
- `PI4-API/src/app.ts`
- `PI4-API/src/server.ts`

## Implementação da base de dados

- Migração 001: encomendas, trabalhos, tipos e etapas.
- Migração 002: utilizadores, roles, membros de clínica, permissões e sessões.

A tabela `pi4.auth_sessions` guarda:

- UUID da sessão;
- referência ao utilizador;
- SHA-256 do token opaco;
- data de criação;
- data absoluta de expiração;
- data opcional de revogação.

Constraints relevantes:

- email normalizado e único;
- role limitada a `ADMIN`, `COLLABORATOR` e `CLINIC`;
- membership por utilizador e clínica;
- token_hash único com formato hexadecimal;
- expiração posterior à criação;
- revogação posterior ou igual à criação.

Ficheiros:

- `PI4-Database/migrations/001_order_capture.sql`
- `PI4-Database/migrations/002_auth_sessions.sql`
- `PI4-Database/scripts/migrate.mjs`

## Implementação da API

Ficheiros:

- `PI4-API/src/auth.ts`
- `PI4-API/src/auth-router.ts`
- `PI4-API/src/errors.ts`

Endpoints implementados:

- `POST /api/v1/auth/login`
- `GET /api/v1/auth/session`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/clinics/:clinicId`

Login válido:

```json
{
  "data": {
    "user": {
      "id": "uuid",
      "displayName": "Nome",
      "role": "ADMIN",
      "clinicId": null,
      "permissions": {
        "canCreateOrders": true,
        "canCreateWorks": true
      }
    },
    "expiresAt": "2026-11-18T12:13:28.449Z"
  }
}
```

Erros:

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "requestId": "uuid"
  }
}
```

Não são devolvidos password, password_hash ou token.

## Implementação Web

- Formulário existente aproveitado.
- `currentSession` restaura uma sessão válida após atualização.
- Login determina automaticamente o perfil.
- ADMIN abre o painel administrativo.
- COLLABORATOR abre “Trabalhos”.
- CLINIC mostra o contexto da sua clínica.
- Logout revoga a sessão e volta ao formulário.
- Loading inicial, credenciais inválidas, sessão expirada e servidor indisponível estão diferenciados.

Os dados demonstrativos do protótipo não são apresentados como dados reais da PostgreSQL.

## Segurança

- Password protegida por scrypt com salt aleatório.
- Verificação de password e hash esperado usa comparação segura.
- Token de sessão gerado com 32 bytes aleatórios.
- Apenas SHA-256 do token é persistido.
- Cookie HttpOnly impede leitura pelo JavaScript.
- Cookie SameSite=Strict protege o contexto Web.
- POST exige correspondência entre Origin e Host.
- Não existe um mecanismo dedicado de token CSRF nesta implementação.
- Sessão expira absolutamente aos 30 minutos.
- Logout revoga a sessão.
- Utilizadores inativos são recusados.
- CLINIC não recebe recurso de outra clínica.
- COLLABORATOR não recebe o endpoint administrativo de clínica.
- Rotas de encomendas continuam bloqueadas.

Decisões provisórias:

- D01: uma role por conta e no máximo uma clínica por conta.
- D15: sessão absoluta de 30 minutos, sem refresh neste recorte.

Estas decisões não são definitivas.

## Testes e resultados

Automatizados:

- 7 testes de regressão aprovados.
- 11 testes de integração PostgreSQL aprovados.
- 18 testes automatizados no total.
- API typecheck aprovado.
- API build aprovado.
- Web build aprovado.
- Web typecheck aprovado.

Browser:

- Login ADMIN aprovado.
- Login COLLABORATOR aprovado.
- Login CLINIC Alfa aprovado.
- Login CLINIC Beta aprovado.
- Credenciais inválidas aprovadas.
- Atualização da página aprovada.
- Logout aprovado.
- Revogação aprovada.
- Expiração aprovada.
- Acesso sem autenticação aprovado.
- Clínica própria 200.
- Clínica alheia 404.
- COLLABORATOR em clínica 403.
- API indisponível aprovado como estado da UI.

Não foi feita espera real de 30 minutos; a expiração foi simulada alterando `expires_at` em dados sintéticos.

## Limitações

- Não existe refresh token.
- Não existe Bearer Mobile.
- Não existe storage seguro Mobile.
- Não existe interface CLINIC Mobile.
- Não existe mecanismo dedicado CSRF.
- Não existe OpenAPI final.
- Não existem rotas protegidas reais de encomendas/trabalhos.
- Não foram alteradas decisões D01/D15.
- Não foram usados Neon ou DIESTGV.
- Não foi feita sincronização Git remota.

## Contribuições individuais

Identificar na defesa cada autor pelos commits reais antes de atribuir funcionalidades.

Atividades desta consolidação:

- auditoria documental;
- alinhamento dos contratos;
- preparação de evidências;
- sem alterações funcionais.

Não atribuir a outro membro trabalho que não esteja confirmado no histórico ou nos ficheiros modificados.

## Trabalho futuro

- Aprovar D01 e D15.
- Definir refresh Bearer para Mobile.
- Implementar o armazenamento seguro no Flutter.
- Aplicar go_router e rotas por perfil.
- Atualizar o contrato para OpenAPI executável.
- Integrar encomendas e trabalhos apenas após aprovação.
- Resolver divergências Git sem pull/merge/rebase neste momento.

## Capturas e diagramas sugeridos

- Diagrama React → Vite `/api` → Express → PostgreSQL.
- Diagrama da tabela `auth_sessions`.
- Captura do login administrador.
- Captura do login colaborador.
- Captura do perfil clínico.
- Captura das credenciais inválidas.
- Captura da sessão expirada.
- Captura da API indisponível.
- Captura do isolamento entre clínicas.
- Captura dos resultados 7+11.

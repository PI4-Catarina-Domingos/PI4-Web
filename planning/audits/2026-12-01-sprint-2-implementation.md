# PI4 — Sprint 2: Gestão de Colaboradores

Data: 1 de dezembro de 2026  
Base ativa: Neon `development`, branch `br-icy-hall-bjuudymk`, schema `pi4`

## Checkpoint 1 — backend

- Implementados `GET/POST /api/v1/admin/collaborators` e `GET/PATCH /api/v1/admin/collaborators/{id}`.
- O contrato separa `account` (identidade/autenticação) de `profile.permissions` (perfil profissional).
- O schema não contém uma tabela de perfil de colaborador nem campos profissionais adicionais. O recurso é, por isso, uma composição real de `users`, `user_roles` e `collaborator_permissions`; não foi inventado schema.
- Criação de conta nova e associação de conta existente reutilizam `create_user`/`update_user`, scrypt, transações, validação de duplicados, proteção do último ADMIN e revogação de sessões.
- Apenas ADMIN por cookie Web; mutações mantêm CSRF; não existe hard delete.

## Checkpoint 2 — Backoffice

- A rota existente **Colaboradores** passou a usar a API real.
- Listagem, pesquisa, filtros de estado/permissão, detalhe/edição, criação, associação a conta, permissões e ativação/desativação estão implementados.
- Estados loading, vazio, erro e sucesso refletem respostas reais; a lista é novamente consultada após cada mutação.
- Foi preservado o sistema visual da gestão de utilizadores.
- Não foram encontrados assets oficiais do logótipo dentro dos repositórios PI4; tarefa adiada sem redesenho.

## Checkpoint 3 — validação

- Django `check`: aprovado.
- Django isolado: 60/60 testes aprovados.
- React `tsc --noEmit`: aprovado.
- React build: aprovado; apenas avisos futuros já existentes do loader Vite.
- Flutter analyze: sem problemas.
- Flutter: 14/14 testes aprovados; nenhuma alteração Mobile necessária.
- Neon, CRUD HTTP real: create 201, detail 200, update 200, persistência confirmada, login 200 com cookie, deactivate 200 e login inativo 401.
- Proxy Vite: listagem de colaboradores 200.
- Associação real: 201; role/permissões persistidas; sessões anteriores revogadas; repetição 409.
- Segurança real: mutação sem CSRF 403 e COLLABORATOR nas rotas administrativas 403.
- As contas sintéticas dos ensaios ficaram inativas e sem sessões ativas; não houve delete.

## Limitações e retoma

1. Dados profissionais adicionais (função, telefone, horário, especialidade) exigem decisão e alteração de schema; não cabem nas tabelas atuais.
2. O browser integrado estava indisponível. A UI foi validada por typecheck/build e o seu transporte pelo proxy, mas o fluxo manual por clique deve ser confirmado no próximo arranque autenticado.
3. Retomar em: validação visual autenticada de criar/editar em **Colaboradores** e, se aprovada pela equipa de BD, desenho do perfil profissional persistente.
4. Mantêm-se pendentes o role PostgreSQL de runtime, auditoria persistente e resolução das migrations `003`.

Não foram feitos commits, pushes, merges, alterações de schema ou escritas na branch production.

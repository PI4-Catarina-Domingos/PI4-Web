# Consolidação administrativa PI4

02/12/2026 · Aesthetics Design Lab · Sprints 0, 0.5, 1, 1.5, 2 e 3

A consolidação local e a verificação de leitura da Neon development estão prontas. A aplicação estrutural, a validação funcional nessa branch e os pushes finais aguardam os gates abaixo.

## Neon development

A ligação SQL confirmou `br-icy-hall-bjuudymk`, `neondb`, schema `pi4` e TLS 1.3 com certificado validado pelo cliente. A transação de leitura encontrou apenas 001 e 002 no ledger, com checksums iguais aos do PI4-Database. As tabelas de médicos e auditoria e o role `pi4_runtime_development` estão por criar. Todas as consultas desta sessão à Neon ocorreram em development e em modo de leitura.

O owner na Neon tem `CREATEROLE` e é não-superutilizador. O ensaio isolado reproduziu esse cenário e confirmou o grant automático de administração apenas no sentido do criador para o runtime, com `SET` e `INHERIT` desativados. A matriz continua a rejeitar privilégios do runtime sobre outros roles, ownership, DDL persistente, escrita no ledger e mutações na auditoria. [Documentação PostgreSQL 18](https://www.postgresql.org/docs/18/role-attributes.html)

As ACLs observadas em development concedem `CONNECT` e `TEMPORARY` na base e `USAGE` no schema `public` a `PUBLIC`. `TEMPORARY`, `USAGE` e o `EXECUTE` residual documentado foram aceites exclusivamente para development. A proposta preserva as ACLs globais e concede `EXECUTE` diretamente apenas ao validador de `changed_fields`.

Uma verificação de leitura em development confirmou que `ensure_order_has_works`, `ensure_work_has_stages`, `lock_stage_type` e `reject_snapshot_mutation` correspondem à migration 001. Todas devolvem `trigger`, executam com os privilégios do chamador e rejeitaram a invocação direta. `PUBLIC` não tem `TRIGGER` sobre as tabelas de `pi4`. O `EXECUTE` herdado nestas funções não concede elevação de privilégios. A validação efetiva do novo runtime será feita depois da criação do role.

## Versão para aprovação estrutural

| Ficheiro no PI4-Database | SHA-256 dos bytes revistos |
|---|---|
| `migrations/003_doctors.sql` | `8d97e9f983383829d932190f1857d6e7aeae66f1b2c74a19eea75094d6a86b51` |
| `proposals/004_doctors_status.sql` | `8d38e1605c6ccc827de320e1b7eeb4f9b9b1cf8ad7515f0e285548d2b48c832f` |
| `proposals/005_admin_audit.sql` | `32c511c3beb9e7e185733e541642bd8e919c808c4533ccbbd5e963b4fa4528a7` |
| `proposals/2026-12-01-neon-runtime-role.sql` | `02e808ffb5be8a1c2fcd0bb67cbdac77a3b606be8172719d23259f8f036dd6c3` |
| `proposals/2026-12-01-migration-sequence.md` | `f3d8b17f0c0b0cebe141c6a39889b529f665c33e6b0bc8faa2c3f832d43299f4` |

A 003 preserva `email`, `phone`, `license_number` e `specialty` como obrigatórios. A divergência face ao contrato arquitetural está descrita na proposta de sequência e requer decisão do responsável pelo modelo. A 004 acrescenta estado lógico e unicidade normalizada. A 005 cria a auditoria append-only com triggers `ALWAYS` e validação por operação.

Os cinco checksums foram reconfirmados. A autorização para executar é condicionada à aprovação estrutural dos responsáveis da base de dados e à confirmação do responsável pelo modelo sobre os quatro campos. Os registos locais e as PRs e issues consultadas do PI4-Database, PI4-Web e PI4-Django não contêm esse registo. Manter a obrigatoriedade, uma vez confirmada, será uma decisão desta release e poderá ser revista numa release posterior.

Após confirmação, verificar a identidade e os checksums novamente, criar e validar uma branch de recuperação e recolher contagens e dependências. Aplicar 003/004 e validar médicos, associações, índices e constraints. Aplicar 005 numa segunda transação. As migrations 006/007 ficam fora do alvo.

Criar o runtime com `NOLOGIN`, validar os privilégios efetivos, configurar a credencial por entrada protegida e só então ativar `LOGIN`. Selecionar a Neon no Django com a credencial runtime e confirmar `current_user`, health e regressão. Uma recuperação após commit requer revisão das escritas da equipa.

## Aplicação e regressão

O Django regista os eventos de sucesso de utilizadores, colaboradores e médicos na transação da mutação. Os registos contêm o ator, entidade, operação e nomes de campos. A base atribui data e resultado. Uma falha da auditoria reverte a mutação e gera logging operacional. O modo Neon do Django exige a credencial runtime e valida o role na ligação. O PostgreSQL local permanece disponível e permite testar com a auditoria ativada após instalar 005.

| Verificação | Resultado |
|---|---|
| Django `manage.py check` e suite isolada | Sem alertas e 67 testes passaram, incluindo metadados da auditoria e rollback |
| PostgreSQL 18 isolado | 003/004, gate até 005, idempotência, `changed_fields`, append-only e privilégios passaram com owner sem SUPERUSER |
| Migrador e API Node | 10/10 em cada suite. Typecheck da API passou |
| Web | TypeScript e build React/Vite passaram após os merges |
| HTTP direto e via proxy | Health 200. Sessão anónima e credenciais inválidas 401. POST login sem CSRF 403. As três rotas administrativas devolveram 401 sem sessão |
| Flutter | `analyze` sem alertas sobre a app ativa, 14 testes aprovados e APK debug gerado |
| Backoffice e Android em dispositivo | O Browser integrado continuou indisponível. O APK existente foi instalado no `emulator-5554`. Com acesso ao backend local via `adb reverse`, mostrou «Email ou palavra-passe incorretos» para credenciais sintéticas inválidas e manteve o formulário de login. Os percursos autenticados em development permanecem pendentes |

Django ficou disponível em `http://127.0.0.1:8000` com PostgreSQL local. Vite ficou disponível em `http://localhost:8443`. A instalação do pgAdmin foi localizada, mas o processo terminou durante o arranque. O login dos três perfis, CRUD e persistência de eventos na Neon com o novo role, testes em dispositivo e revisão visual autenticada constituem a regressão final pendente. Usar contas de teste identificáveis, desativá-las e revogar as sessões no fim.

### Validação manual após a transição

1. Verificar `http://127.0.0.1:8000/api/health` e `http://localhost:8443/api/health`. Ambos devem devolver `neon-development`. Abrir `http://localhost:8443` e entrar com a conta sintética de administrador.
2. Percorrer Utilizadores, Colaboradores e Médicos. Testar pesquisa, filtros, criação e edição de registos sintéticos. Confirmar que os dados persistem após recarregar e que os formulários funcionam também com a janela estreita. Confirmar que os perfis Colaborador e Clínica recebem acesso recusado às rotas administrativas.
3. No emulador, executar `adb -s emulator-5554 reverse tcp:8000 tcp:8000` se a associação da porta tiver sido perdida. Para reinstalar a app de desenvolvimento, na pasta `mobile_colaborador` executar `flutter run -d emulator-5554 --dart-define=PI4_API_BASE_URL=http://127.0.0.1:8000/api/v1`. Entrar com o colaborador sintético, verificar o perfil, terminar sessão e confirmar o regresso ao login.
4. Conferir os eventos na auditoria com o owner, incluindo ator e operações, e confirmar a revogação das sessões de teste. Registar o resultado dos percursos e o ambiente de cada evidência.

## Consolidação Git

| Repositório | Estado |
|---|---|
| PI4-Web | `main` com merges locais `835da53` e `6d3d331`, sobre o remoto `9c823a0`. Autenticação Django, módulos administrativos, estado do ambiente e código de pacientes e encomendas preservados. Os componentes de encomendas aguardam as rotas Django |
| PI4-Database | `856c7d2` alinhado com o remoto. Proposta do role, ensaio isolado e nota de privilégios prontos para o commit de consolidação |
| PI4-Django | `579be67` alinhado com o remoto. Auditoria, configuração Neon e testes na worktree |
| PI4-Mobile-Clinica | `d14adf4` alinhado com o remoto. Configuração de análise separa pastas de referência da app ativa |
| PI4-API | `2ea9d4d` alinhado com o remoto. Worktree limpa |

O diff das alterações desta sessão passou a verificação de espaços. A comparação acumulada do Web com o remoto ainda assinala três quebras de linha Markdown com dois espaços em relatórios anteriores, preservadas. A revisão de nomes de artefactos versionados e padrões de credenciais identificou apenas referências de exemplo e fixtures nos ficheiros inspecionados. As referências remotas dos cinco repositórios foram conferidas, sem novos commits publicados. A publicação das branches `main` continua condicionada à regressão final aprovada.

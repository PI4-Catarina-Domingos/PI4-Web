# PI4 — Contrato inicial da API v1

Atualização: 2026-11-18 · Contrato observado na implementação local Sprint 1/2. A extensão Mobile Bearer é experimental; D01/D15 e os restantes contratos propostos continuam pendentes de aprovação.

Este documento suporta API-01 e mocks de Web/Flutter. Não substitui o OpenAPI executável exigido por API-01. As capacidades confirmadas pela reunião estão em A11–A15 de [BUSINESS-RULES.md](BUSINESS-RULES.md); método, caminho, payload, tipos e projeção continuam propostas, sujeitas a [OPEN-DECISIONS.md](OPEN-DECISIONS.md). PI4-Mobile é um único repositório Flutter com perfis Clínica e Colaborador.

As sete indicações gerais dos docentes estão auditadas em [GENERAL-GUIDANCE-AUDIT.md](GENERAL-GUIDANCE-AUDIT.md). Este contrato ainda contém exemplos anteriores de `patient.name`, `materialText` e COMPLETE sem sucessor explícito. São exemplos **a rever** por D22/D18/D24, não critérios finais. `requestedDueDate` não significa automaticamente “próxima consulta” (D23).

## 1. Convenções

- Base /api/v1, HTTPS; JSON UTF-8, application/json, salvo binários.
- Mesmo recurso/DTO para Web e Flutter; projeção deriva do perfil, não do nome do cliente.
- UUIDs opacos; referências ORD/TR apenas para apresentação. Campos desconhecidos rejeitados (422 FIELD_NOT_ALLOWED).
- Datas YYYY-MM-DD; instantes RFC 3339 UTC. Enumerações em maiúsculas. Valores null explicitam ausência; PATCH distingue campo omitido de null.
- GET não altera negócio. POST criação retorna 201 + Location. Comandos retornam 200, salvo operação assíncrona indicada. DELETE de associação/sessão retorna 204.
- Recursos singulares: {"data":{...}}. Listas: {"data":[],"page":{...}}.
- Campos derivados e de auditoria são só leitura: id, reference, status, progress, createdBy, occurredAt, clinicId em sessão clínica e snapshots.
- A API nunca recebe um Work completo para “guardar estado”; recebe campos permitidos ou comandos explícitos.
- PATCH/PUT de recurso existente e comandos exigem expectedRevision desse recurso/aggregate. Revisão desatualizada: 409 REVISION_CONFLICT. Não se usa If-Match nesta versão; não misturar as duas estratégias.
- Criações e comandos não naturalmente idempotentes exigem Idempotency-Key UUID. Exceções: login, refresh, password-reset e PUT/DELETE naturalmente idempotentes, descritas abaixo.
- X-Request-Id devolvido para suporte; não incluir tokens, nomes de pacientes ou conteúdos clínicos em logs gerais.

### Limites iniciais propostos

Nomes 1–200 caracteres; instruções/notas 1–10000 quando presentes; motivo 1–1000; 1–50 trabalhos por criação; 1–100 etapas por versão; limite de JSON 1 MiB. Limites são escolhas operacionais, sujeitos a D14. Normalizar espaços exteriores, não alterar nomes próprios arbitrariamente.

## 2. Autenticação e sessão (D01, D15)

**Implementado e testado localmente**

- Login real de utilizadores persistidos em PostgreSQL.
- Password verificada com scrypt, salt aleatório e comparação segura.
- Sessão opaca com sufixo aleatório de 32 bytes: apenas o SHA-256 do token é persistido.
- Cookie Web `pi4_session`, HttpOnly, SameSite=Strict, Secure em produção e limitado ao caminho `/api/v1/auth`.
- Transporte Mobile experimental com token Bearer devolvido apenas pelo endpoint Mobile.
- Tokens Web (`w_`) e Mobile (`m_`) têm prefixos de transporte e são rejeitados no transporte oposto. Sessões Web antigas sem prefixo continuam aceites apenas como cookie.
- A tabela `pi4.auth_sessions` não foi alterada para suportar Mobile.
- Expiração absoluta provisória de 30 minutos.
- Revogação por `revoked_at` no logout ou pela expiração.
- Identidade revalidada em cada pedido autenticado.
- Perfis `ADMIN`, `COLLABORATOR` e `CLINIC`.
- Permissões independentes de criação por colaborador.
- Isolamento disponível para o recurso de clínica, com 404 entre clínicas distintas.
- Cookies não são expostos ao JavaScript.

No transporte Web, `POST /login` e `POST /logout` exigem que `Origin` e `Host` correspondam à mesma origem. O cookie usa `SameSite=Strict`. Estes mecanismos reduzem risco CSRF para o navegador, mas não existe um token CSRF dedicado implementado. Não usar as palavras “CSRF token” para descrever o estado actual.

O transporte Mobile usa rotas `/mobile/*`, não aceita o cookie `pi4_session` e não usa autenticação por cookie. Os endpoints Web rejeitam o header `Authorization`; as rotas Mobile exigem Bearer para identidade. O login Mobile não exige `Origin`, pois não usa credenciais ambientais de cookie. Isto não remove a validação Origin do Web nem configura CORS. A app móvel deve usar HTTPS fora do ambiente local/debug.

Os pressupostos provisórios são:

- uma role por conta;
- no máximo uma clínica por conta;
- expiração absoluta de 30 minutos;
- ausência de refresh nesta Sprint.

D01 e D15 permanecem decisões pendentes e não são aprovadas por esta implementação.

**Contratos implementados**

| Método e caminho | Entrada | Saída / regra |
|---|---|---|
| POST `/api/v1/auth/login` | `{ "email": "...", "password": "..." }` | 200 `{ "data": { "user": Identity, "expiresAt": "RFC3339" } }`; cookie HttpOnly. Credenciais inválidas: 401 `INVALID_CREDENTIALS`. |
| GET `/api/v1/auth/session` | Cookie `pi4_session` | 200 `{ "data": { "user": Identity } }`; sem sessão válida: 401 `UNAUTHENTICATED`. |
| POST `/api/v1/auth/logout` | Cookie opcional | 204 e revogação da sessão; limpa o cookie. |
| GET `/api/v1/auth/clinics/:clinicId` | Cookie e UUID | 200 para ADMIN ou CLINIC própria; 403 para COLLABORATOR; clínica alheia: 404. |
| POST `/api/v1/auth/mobile/login` | `{ "email": "...", "password": "..." }` | 200 `{ "data": { "token": "m_…", "user": Identity, "expiresAt": "RFC3339" } }`; não define cookie. Credenciais inválidas: 401 `INVALID_CREDENTIALS`. |
| GET `/api/v1/auth/mobile/session` | `Authorization: Bearer m_…` | 200 `{ "data": { "user": Identity } }`; sessão inválida/expirada/revogada: 401 `UNAUTHENTICATED`. |
| POST `/api/v1/auth/mobile/logout` | `Authorization: Bearer m_…` | 204; revoga a sessão. |
| GET `/api/v1/auth/mobile/clinics/:clinicId` | `Authorization: Bearer m_…` e UUID | Mesmas regras de perfil e isolamento do endpoint Web. |

Erros seguem `{ "error": { "code": "...", "requestId": "..." } }`. Password e `password_hash` nunca são retornados. O token só é devolvido na resposta de login Mobile; no Web é enviado exclusivamente como cookie HttpOnly.

Enviar o cookie `pi4_session` a qualquer rota Mobile, ou `Authorization` a qualquer endpoint Web, devolve 400 `AMBIGUOUS_AUTH`. Uma sessão de um transporte não autentica pedidos no outro.

**Proposto, não implementado**

- Refresh/renovação, rotação de refresh, password reset, activation e OpenAPI executável permanecem fora da implementação atual.
- A extensão Mobile Bearer foi implementada experimentalmente em branch local, mas não é aprovação definitiva de D15 nem um contrato de produção.
- O mecanismo Mobile de 30 minutos usa expiração absoluta; não há refresh.

Exemplo de login Mobile:

```json
{
  "data": {
    "token": "m_<token-opaco>",
    "user": {
      "id": "uuid",
      "displayName": "Nome",
      "role": "COLLABORATOR",
      "clinicId": null,
      "permissions": {
        "canCreateOrders": false,
        "canCreateWorks": false
      }
    },
    "expiresAt": "RFC3339"
  }
}
```

Permissões são informativas para UI; o servidor verifica cada operação e recurso. Utilizador inativo, clínica inativa ou associação revogada bloqueia o acesso mesmo com token ainda não expirado. Perfil desconhecido ou associação ambígua falha fechado. A interface móvel administrativa não faz parte das quatro interfaces aprovadas; as rotas locais de encomendas autorizam a role ADMIN autenticada sem criar uma interface móvel administrativa.

Confirmado: o administrador configura separadamente, por colaborador, criar encomendas e criar trabalhos. Proposta de representação na sessão: `orders:create` e `works:create`, sem derivar uma da outra. Valores iniciais, âmbito e revogação exigem D21; estes nomes não são ainda contrato aprovado.

## 3. Paginação, pesquisa e filtros

Listagens usam cursor opaco validado, limit default 20/max 100, ordenação determinística por createdAt DESC,id DESC. Resposta:

```json
{"data":[],"page":{"limit":20,"nextCursor":null,"hasMore":false}}
```

- Query cursor/limit em todas as listas; q (máximo 100 caracteres) nas listas pesquisáveis.
- orders: status, createdFrom, createdTo, dueFrom, dueTo, clinicId (só ADMIN), sort=createdAt:desc ou dueDate:asc.
- works: status, orderId, typeId, assignee=me|unassigned|UUID, dueFrom, dueTo. UUID de outro colaborador só ADMIN.
- Consulta de trabalho atribuído a mim, disponível para assumir e pendente de ação administrativa exige filtros/projeções distintos e autorização de recurso; nomes de filtros, contagens e regras finais são D26.
- work-types: active, q; cadastros: active, q e clinicId autorizado.
- documents: workId, visibility, state; a autorização é aplicada antes da paginação.
- notifications: read=true|false; events: occurredFrom, occurredTo.
- sort/datas inválidos: 422. Datas são comparadas como datas, não strings localizadas.
- dueDate de pesquisa significa acceptedDueDate quando presente, senão requestedDueDate; nulls no fim.
- Cursor está ligado a utilizador/âmbito, filtros e ordenação. Modificar filtros exige reiniciar cursor; cursor inválido devolve 400 INVALID_CURSOR.
- Paginação não promete snapshot transacional entre páginas; resultados podem evoluir durante trabalho concorrente. Não devolver totalCount dispendioso por omissão.

## 4. Catálogo de endpoints

A=ADMIN; C=COLLABORATOR; L=CLINIC. “Autorizado” inclui pertença ao recurso e, nas criações de C, a permissão individual; não é apenas perfil. Consulta clínica nunca devolve atualizações ou histórico interno das etapas. Rotas por ID inacessível devolvem 404 para não revelar existência; operação proibida pelo perfil sobre recurso visível devolve 403.

### Cadastros e configuração

| Método/caminho | Perfil | Pedido / resposta |
|---|---|---|
| GET, POST /clinics | A | Lista / ClinicCreate → Clinic, 201 |
| GET, PATCH /clinics/{id} | A; L GET própria | Clinic / campos mutáveis + expectedRevision |
| GET /users/me | A,C,L | User público e contexto |
| GET, POST /users | A | Lista / {email,displayName,role,clinicId?} → utilizador PENDING_ACTIVATION; ativação D15 |
| GET, PATCH /users/{id} | A | active/displayName/role/clinicId + expectedRevision; permissões independentes de criação por colaborador, formato de escrita pendente D21 |
| GET /collaborators | A,C | Identidades elegíveis para encaminhar; C só id/displayName/productionEnabled |
| GET, POST /doctors | A; L GET próprios | Lista / {name,email?,phone?} |
| GET, PATCH /doctors/{id} | A; L GET associado | Doctor / campos mutáveis + expectedRevision |
| GET, POST /patients | A; L GET próprios | Lista / {name} |
| GET, PATCH /patients/{id} | A; L GET associado | Patient / campos mutáveis + expectedRevision |
| PUT, DELETE /clinics/{id}/doctors/{doctorId} | A | Associação/desassociação lógica, esperado revision da clínica |
| PUT, DELETE /clinics/{id}/patients/{patientId} | A | Associação/desassociação lógica, esperado revision da clínica |
| PUT, DELETE /clinics/{id}/doctors/{doctorId}/patients/{patientId} | A | Relação contextual; exige ambas associações; revision da clínica |
| GET, POST /work-types | A; C,L GET ativos publicados | Lista / {code,name,description?} → tipo em rascunho |
| GET, PATCH /work-types/{id} | A; C,L GET ativo | {name?,description?,active?,expectedRevision} |
| GET, POST /work-types/{id}/versions | A | Lista / {copyFromVersionId?} → draft |
| GET, PATCH /workflow-versions/{id} | A; C,L GET publicada autorizada | Substituição de definições do draft + expectedRevision |
| POST /workflow-versions/{id}/publish | A | {expectedRevision} → versão publicada imutável |
| GET /tooth-definitions | A,C,L | Catálogo FDI validado; filtro dentition |

Provisionamento de utilizador cria PENDING_ACTIVATION; convite é entregue por canal privado a definir em D15, nunca numa lista pública. Sem canal de convite aprovado, criar apenas contas sintéticas por procedimento administrativo de teste documentado; não devolver palavras-passe em respostas de cadastro.

Desativação usa PATCH active=false, não DELETE destrutivo de cadastros. DELETE de associações inclui expectedRevision como query (não body); PUT inclui no JSON. Repetir PUT/DELETE já no estado pretendido é no-op 200/204 se não houver conflito com uma alteração posterior; histórico não se duplica. Remover associação não remove o acesso histórico à encomenda da própria clínica.

ClinicCreate: name obrigatório; email, phone, taxNumber opcionais; address opcional na criação, mas completa quando fornecida. Exemplo:

```json
{"name":"Clínica de teste","email":"geral@example.test","address":{"line1":"Rua de teste 10","postalCode":"3500-000","city":"Viseu","countryCode":"PT"}}
```

Draft de workflow, PATCH:

```json
{
  "expectedRevision": 1,
  "stages": [
    {"position":1,"name":"Receção","description":"Conferir elementos","clinicLabel":"Receção","clinicVisible":true},
    {"position":2,"name":"Produção","description":"Executar trabalho","clinicLabel":"Em produção","clinicVisible":true}
  ]
}
```

Servidor cria IDs de definição novos no draft substituído. Publicação valida posições 1..N e pelo menos uma etapa; atualiza ponteiro publicado do tipo atomicamente. Concorrência entre duas publicações do mesmo tipo deve ser bloqueada/validada para que não se perca a versão corrente.

### Encomendas, entrega e trabalhos

| Capacidade confirmada | Contrato ainda pendente |
|---|---|
| Clínica não cria encomenda diretamente; pode criar trabalho. | Caminho de criação de trabalho, origem da primeira encomenda e estados em que pode acrescentar: D19/D16. |
| Trabalho herda a clínica da encomenda. | Validação de contexto, erro e payload finais; `clinicId` não é campo editável do trabalho. |
| Administrador configura duas permissões independentes por colaborador. | Nomes, escrita, âmbito e revogação: D21. |
| Clínica não vê atualizações nem histórico interno de etapas. | Campos externos, eventos públicos e estado agregado: D08. |
| Formulário clínico inclui idade, sexo, cor do dente e odontograma. | Tipos, obrigatoriedade, localização no domínio e validação: D20/D09. |
| Indicações gerais: código/ID de paciente, próxima consulta, próxima etapa explícita e responsável opcional. | Resolver D22/D23/D24 antes de schemas finais; manter separação entre identificador clínico e nomes internos, consulta e prazo, sucessor e atribuição. |
| Indicação geral: notas e ficheiros na submissão clínica autorizada de trabalho. | Associação ao trabalho/encomenda, sequência de upload, recuperação e autorização: D25/D14/D19. |

Os caminhos da tabela seguinte são propostas técnicas. Não interpretar a coluna de perfil como aprovação do payload ou das condições de criação.

| Método/caminho | Perfil | Pedido / resposta |
|---|---|---|
| POST /orders | A; C com permissão individual | OrderCreate → Order, 201, Location; L não pode criar encomenda diretamente. Criação por C e respetivo âmbito dependem de D21. |
| GET /orders | A,L | Lista no âmbito da sessão |
| GET /orders/{id} | A,L própria | OrderDetail, projeção do perfil |
| PATCH /orders/{id} | A | Antes de aceitar: nomes/referências/instructions/priority/requestedDueDate + expectedRevision + reason |
| POST /orders/{id}/associate-clinic | A | {clinicId,expectedRevision,reason}; só SUBMITTED sem clínica no MVP |
| POST /orders/{id}/accept | A | Prazos por trabalho + entrega + expectedRevision |
| POST /orders/{id}/reschedule | A | workDueDates, reason, expectedRevision; redefine prazo agregado |
| POST /orders/{id}/reject | A | reason, expectedRevision |
| POST /orders/{id}/cancel | A | reason, expectedRevision |
| GET, PATCH /orders/{id}/delivery | A; L GET própria | Snapshot; PATCH reason/expectedRevision, só antes de DELIVERED |
| POST /orders/{id}/deliver | A | {expectedRevision,reason?}; produção concluída; D05 |
| POST /orders/{id}/works | A; C com permissão individual; L na própria encomenda (interpretação provisória) | WorkCreate + expectedRevision da encomenda; clínica herdada do pedido. Caminho e condições de criação clínica pendentes D19/D16. |
| GET /works | A,C,L | C recebe próprios/disponíveis; L resumos externos da própria clínica |
| GET /works/{id} | A,C autorizado,L própria | WorkDetail conforme perfil |
| PATCH /works/{id} | A | Dados técnicos/anatomia antes de aceitar + expectedRevision + reason |
| POST /works/{id}/cancel | A | reason, expectedRevision do trabalho |
| GET /works/{id}/executions | A,C autorizado | Lista com revision da execução e workRevision |
| POST /works/{id}/execution-commands | C; A apenas ASSIGN | Comando abaixo; expectedRevision do trabalho |

Projeções de resposta: WorkDetail interno contém IDs de tipo/versão, dados técnicos/anatomia, etapas copiadas, execução atual, contagens/progresso e revision. Para CLINIC, excluir atualizações e histórico interno das etapas, responsáveis, notas INTERNAL, motivos de pausa, nomes e estados internos de etapas. Resumos, estados agregados e comunicações externas dependem de D08; não serializar detalhes internos para ocultação no cliente. Para C, incluir apenas contexto clínico necessário no recurso autorizado, sem contactos administrativos/NIF. Aplicar a mesma restrição às versões/tipos consultados por L. GET /orders/{id} é de A/L; leitura por C exige decisão de âmbito D21.

Não há endpoint genérico para alterar status, clinicId ou execuções. Reabertura não integra v1 até D07. Reschedule exige objeto para cada trabalho não cancelado; alterações podem manter valores anteriores explicitamente. Delivery PATCH pode indicar method PICKUP/CLINIC_ADDRESS e refreshAddressFromClinic=true; nunca aceitar morada arbitrária como substituição da clínica sem D05.

### Criação administrativa de encomenda e criação de trabalho pela clínica

O exemplo seguinte é apenas de criação administrativa de encomenda. Não é um pedido que a clínica possa enviar:

O uso de `patient.name` e `materialText` neste exemplo reflete a proposta anterior e não valida G03/G02. Não reutilizar este corpo como contrato de submissão clínica; o novo corpo precisa de código/ID de paciente e próxima consulta após D22/D23.

```json
{
  "doctor": {"id":null,"name":"Médico de teste"},
  "patient": {"id":null,"name":"Paciente de teste"},
  "requestedDueDate": "2026-12-01",
  "priority": "NORMAL",
  "instructions": "Indicações recebidas",
  "works": [
    {
      "workTypeId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      "workflowVersionId":"cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "requestedDueDate":"2026-12-01",
      "priority":"NORMAL",
      "materialText":"Zircónia",
      "shade":"A2",
      "nature":"DIGITAL",
      "technicalNotes":"Conferir ajuste",
      "anatomy":{"scope":"TEETH","fdiCodes":[11,12]}
    },
    {
      "workTypeId":"dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      "workflowVersionId":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      "requestedDueDate":"2026-12-01",
      "priority":"NORMAL",
      "anatomy":{"scope":"UPPER_ARCH","fdiCodes":[]}
    }
  ]
}
```

- Administrador acrescenta clinicId (UUID ou null) e source=PHONE/EMAIL/IN_PERSON/OTHER.
- Na criação de trabalho pela clínica, a encomenda é o contexto; o trabalho herda a clínica da encomenda e não aceita `clinicId` no corpo. A hipótese de usar `/orders/{id}/works` para uma encomenda existente é provisória (D19).
- O formulário clínico inclui idade, sexo, cor do dente e odontograma. O payload, tipo, localização dos dados e obrigatoriedade de cada campo não estão fechados (D20/D09); não converter a presença visual do campo em validação ainda não aprovada.
- priority=NORMAL|URGENT é pedido de prioridade; autorização para urgência da clínica e confirmação administrativa: D03.
- nature=DIGITAL|PHYSICAL|MIXED|UNSPECIFIED; opcional default UNSPECIFIED.
- requestedDueDate do trabalho omitida herda a da encomenda.
- workflowVersionId é obrigatório para evitar mudança silenciosa do fluxo apresentado. Deve ser a versão publicada corrente do tipo ativo na transação; se mudou desde o formulário, 409 WORKFLOW_VERSION_CHANGED e pedir nova revisão.
- A data pedida não promete prazo aceite. Não copiar do protótipo a seleção fixa de dentes.
- Resposta de criação não traz documentos fictícios.

Resposta ilustrativa anterior de projeção CLINIC (a publicar apenas após revisão de D08; o exemplo não aprova progresso ou exposição de etapas):

```json
{
  "data": {
    "id":"11111111-1111-4111-8111-111111111111",
    "reference":"ORD-2026-000001",
    "clinicId":"22222222-2222-4222-8222-222222222222",
    "doctor":{"id":null,"name":"Médico de teste"},
    "patient":{"id":null,"name":"Paciente de teste"},
    "requestedDueDate":"2026-12-01",
    "acceptedDueDate":null,
    "status":"SUBMITTED",
    "progress":{"percent":0,"completedStages":0,"totalStages":4},
    "hasCancelledWorks":false,
    "delivery":{"method":"UNDEFINED","status":"PENDING","addressSnapshot":null},
    "works":[
      {"id":"33333333-3333-4333-8333-333333333333","reference":"TR-2026-000001","status":"PENDING_ACCEPTANCE","typeName":"Coroa"},
      {"id":"44444444-4444-4444-8444-444444444444","reference":"TR-2026-000002","status":"PENDING_ACCEPTANCE","typeName":"Goteira"}
    ],
    "revision":1,
    "createdAt":"2026-11-05T15:00:00Z"
  }
}
```

totalStages=4 pressupõe duas etapas por cada versão ilustrativa. Valores não são dados reais.

Aceitação:

```json
{
  "expectedRevision":1,
  "workDueDates":[
    {"workId":"33333333-3333-4333-8333-333333333333","acceptedDueDate":"2026-12-01"},
    {"workId":"44444444-4444-4444-8444-444444444444","acceptedDueDate":"2026-12-02"}
  ],
  "acceptanceReason":"Prazo da goteira ajustado com a clínica",
  "delivery":{"method":"CLINIC_ADDRESS"}
}
```

API copia endereço atual da clínica, valida todos os trabalhos, aceita a encomenda e liberta primeiras etapas na mesma transação. Nenhuma alteração parcial se faltar prazo, trabalho, morada ou autorização.

## 5. Execução transacional

POST /works/{workId}/execution-commands exige Idempotency-Key. O exemplo seguinte é anterior a G05: não identifica a próxima etapa e não serve como contrato final de COMPLETE.

```json
{
  "expectedRevision":7,
  "executionId":"55555555-5555-4555-8555-555555555555",
  "action":"COMPLETE",
  "nextAssigneeId":"66666666-6666-4666-8666-666666666666"
}
```

| action | Campos adicionais | Validação |
|---|---|---|
| CLAIM | Nenhum | AVAILABLE, sem responsável, assume utilizador da sessão |
| ASSIGN | assigneeId, reason se já atribuída | ADMIN, AVAILABLE, destinatário elegível |
| START | Nenhum | AVAILABLE, responsável da sessão |
| PAUSE | reason | IN_PROGRESS, responsável |
| RESUME | Nenhum | PAUSED, responsável |
| COMPLETE | Próxima etapa indicada explicitamente; `nextAssigneeId` opcional | IN_PROGRESS; identidade/formato da sucessora e marcador terminal dependem de D24; não exigir colaborador quando há etapa seguinte |
| FORWARD | assigneeId, reason | AVAILABLE, responsável; destinatário diferente e ativo |

Campos não aplicáveis ao comando são rejeitados. Não há actorId, timestamp ou “completeAll”. INVALID_TRANSITION não é sucesso.

Resposta comum (exemplo sintético):

```json
{
  "data": {
    "commandId":"77777777-7777-4777-8777-777777777777",
    "work":{"id":"33333333-3333-4333-8333-333333333333","status":"READY","revision":8,"progress":{"percent":50,"completedStages":1,"totalStages":2}},
    "execution":{"id":"55555555-5555-4555-8555-555555555555","status":"COMPLETED","revision":4},
    "nextExecution":{"id":"88888888-8888-4888-8888-888888888888","status":"AVAILABLE","assignedTo":"66666666-6666-4666-8666-666666666666","revision":2},
    "order":{"id":"11111111-1111-4111-8111-111111111111","status":"IN_PRODUCTION","revision":10},
    "eventId":"99999999-9999-4999-8999-999999999999"
  }
}
```

nextExecution=null se não existe. No último passo work.status=COMPLETED. O cliente usa nova work.revision no próximo comando.

G05 não autoriza escolher uma etapa arbitrária ou marcar as restantes como concluídas. No fluxo sequencial proposto, o servidor valida a indicação explícita contra a sucessora do snapshot; D24 decide se há escolha entre alternativas. G06 permite deixar a sucessora disponível sem `assignedTo`. Testar sucessor inválido, ausência de indicação e fim de fluxo sem criar execução fictícia.

Algoritmo proposto:
1. Autenticar e resolver utilizador/âmbito; validar sintaxe.
2. Abrir transação e reservar chave de idempotência; duplicado terminado devolve resultado após reautorizar.
3. Bloquear encomenda, trabalho e execuções em ordem estável. Toda mutação da encomenda/filhos segue a mesma ordem; não bloquear primeiro execução e depois encomenda.
4. Revalidar pertença, estado da encomenda, versão esperada, responsável, estado da etapa e destinatário sob bloqueio.
5. Atualizar execução/pausa/atribuição; desbloquear próxima; recalcular trabalho e encomenda; incrementar revisões afetadas.
6. Inserir evento, outbox opcional e resposta idempotente; commit.
7. Só depois enviar resposta e processar notificações. Falha causa rollback de todos os efeitos.

O bloqueio de linha com SELECT FOR UPDATE impede atualizações concorrentes incompatíveis enquanto a transação está aberta; manter transações curtas e ordem de locks consistente. Referência técnica: [PostgreSQL — Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html). A versão real no DIESTGV ainda precisa de confirmação.

Não fazer upload binário nem envio de email dentro destes locks. Deadlock/erro transitório pode repetir a transação inteira de forma limitada no servidor com a mesma chave; nunca duplicar efeitos externos.

## 6. Notas, histórico e notificações

| Método/caminho | Perfil | Pedido / resposta |
|---|---|---|
| GET, POST /orders/{id}/notes | A,L própria | {body,visibility,workId?} → Note; L só CLINIC |
| GET, POST /works/{id}/notes | A,C autorizado,L própria | Mesmo conteúdo; orderId deriva do trabalho; C só INTERNAL |
| GET /orders/{id}/events | A; L própria apenas se D08 aprovar eventos externos | Eventos autorizados, paginados; nunca eventos internos de etapas para L |
| GET /works/{id}/events | A,C autorizado; L própria apenas se D08 aprovar eventos externos | Histórico técnico para A/C; sem atualizações ou histórico interno de etapas para L |
| GET /notifications | A,C,L | Apenas destinatário autenticado; D10 |
| PUT /notifications/{id}/read | Destinatário | {} → readAt; primeira leitura preservada |
| POST /notifications/read-all | Destinatário | {throughCreatedAt}; marca apenas anteriores/iguais ao limite |

Notas imutáveis no MVP. Criação responde 201:

```json
{"data":{"id":"aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee","body":"Confirmar a cor antes da produção.","visibility":"CLINIC","createdAt":"2026-11-05T15:10:00Z","author":{"displayName":"Clínica de teste"},"revision":1}}
```

Evento interno inclui action/actor/instante/motivo. A clínica não recebe eventos de transições ou histórico interno das etapas, mesmo com um `publicSummary` derivado desses eventos. A existência e o conteúdo de comunicações externas independentes ficam pendentes em D08.

Notificação não concede acesso. Ao abrir, reautorizar recurso e poder devolver 404 se já não acessível. Rotas de notificações ficam reservadas e fora do MVP essencial enquanto D10 não aprovar persistência.

## 7. Upload e download autorizado (D08, D11, D14)

Proposta MVP: upload através da API para armazenamento privado disponibilizado no ambiente. Não depender de S3 ou de permissões ainda não confirmadas no DIESTGV.

| Método/caminho | Comportamento |
|---|---|
| POST /orders/{id}/document-uploads | A ou L própria; {workId?,fileName,mediaType,sizeBytes,sha256,visibility}; 201 sessão/documento PENDING |
| POST /works/{id}/document-uploads | A,C autorizado,L própria; mesma entrada sem workId |
| PUT /document-uploads/{id}/content | Bytes crus; autorização e sessão válida; 204 após receção completa; checksum e tamanho conferidos |
| POST /document-uploads/{id}/complete | {expectedRevision}; valida e publica; 200 documento AVAILABLE, ou 409 UPLOAD_NOT_READY |
| GET /orders/{id}/documents | Lista de metadados autorizados |
| GET /works/{id}/documents | Lista de metadados autorizados |
| GET /documents/{id} | Metadados autorizados, nunca storageKey |
| GET /documents/{id}/content | Bytes apenas AVAILABLE; reautoriza a cada pedido |
| PATCH /documents/{id} | A: {visibility,expectedRevision,reason}; audita publicação/revogação |
| DELETE /documents/{id}?expectedRevision=N | A: remoção lógica auditada; reason obrigatório em query; retenção física D12 |

G01 pede notas e ficheiros na submissão clínica autorizada de trabalho, não a criação direta de encomenda. Estes endpoints posteriores não demonstram envio integrado; D25 define associação, sequência, recuperação de upload e idempotência antes de publicar contrato final.

Pedido de sessão:

```json
{"fileName":"prescricao.pdf","mediaType":"application/pdf","sizeBytes":2048,"sha256":"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef","visibility":"CLINIC"}
```

```json
{"data":{"uploadId":"12121212-1212-4212-8212-121212121212","documentId":"13131313-1313-4313-8313-131313131313","contentPath":"/api/v1/document-uploads/12121212-1212-4212-8212-121212121212/content","expiresAt":"2026-11-05T15:30:00Z","revision":1}}
```

- Limite proposto 25 MiB por ficheiro, sessão 30 min; PDF/JPG/PNG inicialmente. STL depende da validação de conteúdo/tamanho e D14; o “100 MB” visual do protótipo não é requisito confirmado.
- Verificar extensão, tamanho e assinatura de conteúdo; não confiar só no mediaType declarado. Normalizar nome e gerar storageKey no servidor.
- Proposta inicial: rejeitar formatos não suportados, executáveis e conteúdo incompatível; mecanismo de análise/quarentena depende da infraestrutura D11/D14.
- Upload incompleto fica PENDING e inacessível; remover órfãos expirados por processo controlado.
- Repetir PUT com mesmos bytes é seguro; bytes diferentes do hash declarado são rejeitados. O PUT devolve também X-Upload-Revision com a revisão atual da sessão; complete.expectedRevision refere-se a essa sessão (não ao documento nem ao trabalho). Repetir complete usa mesma Idempotency-Key; resposta inclui a revision do documento publicado.
- Não prometer transação distribuída PostgreSQL/ficheiros: primeiro armazenar bytes privados, verificar, depois marcar AVAILABLE numa transação. Recuperação limpa órfãos e reconcilia falhas.
- C só cria INTERNAL; L só CLINIC e apenas no próprio recurso. A decide partilha. Visibilidade não pode ser elevada por nome de ficheiro.
- GET content devolve Content-Type validado, Content-Disposition: attachment com nome seguro, Cache-Control: private, no-store e X-Content-Type-Options: nosniff.
- 404 para documento inexistente ou não autorizado. Mudança de visibilidade bloqueia pedidos futuros; não revoga cópias já descarregadas.
- Visualizador STL, URLs públicas, links permanentes e uploads multipart diretos são segunda fase. Se forem usados links assinados futuramente, devem ser curtos e emitidos após autorização.

## 8. Idempotência e revisões (D13)

Escopo: (principalId, método + rota normalizada + ID de recurso, Idempotency-Key). Hash da entrada canónica inclui todos os campos, revisão esperada e contexto de clínica autorizado.

- Primeira operação: reservar chave, validar e gravar domínio+evento+resposta na mesma transação.
- Duas operações simultâneas com mesma chave: a segunda espera por intervalo limitado; concluída devolve original; ainda em curso pode devolver 409 REQUEST_IN_PROGRESS + Retry-After.
- Mesma chave, mesmo hash: mesmo status/body/Location; Idempotency-Replayed: true. Verificar sessão/acesso antes de devolver corpo guardado.
- Mesma chave, hash diferente: 409 IDEMPOTENCY_KEY_REUSED.
- Replay é avaliado antes da comparação da revisão atual: a revisão já mudou por causa do primeiro sucesso.
- Outra chave com revisão antiga: 409 REVISION_CONFLICT; nenhum evento duplicado.
- Falha de validação sem efeitos não consome definitivamente a chave; rollback permite nova tentativa. Corrigir payload depois de sucesso exige chave nova.
- Retenção proposta: 7 dias para criação de encomendas, 24 h para comandos/uploads. Após janela não existe garantia de deduplicação; cliente não repete automaticamente operações antigas e exige reconciliação manual. D13 deve validar se é necessário prazo maior.
- Não deduplicar por paciente/data/tipo: encomendas legitimamente iguais podem existir.
- Cliente guarda chave com formulário/comando pendente, reusa-a após timeout e só limpa quando conhece resultado. Logout não deve reexecutar operações pendentes de outra conta.
- Evitar fila de mutações offline no MVP. Leitura pode ser recarregada; escrita exige ligação e confirmação.

## 9. Erros

Formato único:

```json
{
  "error":{
    "code":"VALIDATION_ERROR",
    "message":"Existem campos inválidos.",
    "requestId":"req-20261105-001",
    "details":[{"field":"/works/0/requestedDueDate","code":"DATE_REQUIRED","message":"Indique a data pedida."}]
  }
}
```

| HTTP | code exemplar | Significado |
|---|---|---|
| 400 | INVALID_JSON, INVALID_CURSOR, AMBIGUOUS_AUTH | Pedido mal formado |
| 401 | UNAUTHENTICATED, SESSION_EXPIRED | Credenciais/sessão ausentes ou inválidas |
| 403 | FORBIDDEN, CSRF_INVALID | Perfil/operação ou proteção de sessão |
| 404 | RESOURCE_NOT_FOUND | Inexistente ou fora do âmbito autorizado |
| 409 | REVISION_CONFLICT, INVALID_TRANSITION, ALREADY_ASSIGNED, WORKFLOW_VERSION_CHANGED, IDEMPOTENCY_KEY_REUSED, REQUEST_IN_PROGRESS | Conflito com estado atual |
| 413 | PAYLOAD_TOO_LARGE | Limite de corpo/ficheiro |
| 415 | UNSUPPORTED_MEDIA_TYPE | Tipo de conteúdo não aceite |
| 422 | VALIDATION_ERROR, FIELD_NOT_ALLOWED, INVALID_REFERENCE, INVALID_ANATOMY | Sintaxe válida, dados inválidos |
| 429 | RATE_LIMITED | Limite, com Retry-After |
| 500 | INTERNAL_ERROR | Erro sem stack/SQL/dados sensíveis na resposta |
| 503 | TEMPORARILY_UNAVAILABLE | Dependência indisponível; retry apenas com idempotência preservada |

currentRevision pode aparecer em details de 409 apenas quando recurso já autorizado. O cliente recarrega antes de decidir nova ação, não substitui a revisão e repete cegamente.

Os códigos HTTP seguem as categorias de [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html); os códigos de aplicação e formatos acima são decisões propostas do PI4.

## 10. Publicação e testes de contrato

- API-01 deve converter este documento em OpenAPI com schemas separados por operação/projeção, required, limites, enums, exemplos e security schemes; nenhuma geração efetuada nesta tarefa.
- Testar o mesmo contrato em Web/Flutter e contra PostgreSQL real de teste: sucesso, validação, falta de sessão, acesso cruzado, concorrência, replay e rollback.
- Filtros de clínica e permissões aplicam-se no servidor em todos os endpoints, incluindo cadastros, contagens, eventos e binários.
- Prefixo v1 estável; mudança incompatível requer versão/revisão acordada. Não usar endpoints distintos “mobile-orders” e “web-orders”.
- Website institucional pode servir conteúdo estático, sem endpoint público de pacientes/encomendas.
- TLS, cookies seguros, validação de entrada e limitação de tentativas devem integrar a implementação Node/Express; referência: [Express — Production security](https://expressjs.com/en/advanced/best-practice-security.html). Não foi escolhido pacote/versão ou configurado alojamento.

## Implementação local de encomendas (2026-11-23)

Recorte montado em PI4-API, ainda local e sujeito às decisões pendentes de D01/D15. Web envia o cookie `pi4_session` (`Path=/api/v1`); Mobile envia Bearer `m_...`. Credenciais simultâneas são rejeitadas. Mutação Web exige `Origin` igual a `Host`; Mobile não usa cookie.

| Método e caminho | Perfis e regra |
|---|---|
| GET `/api/v1/orders` | ADMIN global; CLINIC apenas a própria clínica, até 20 resultados. |
| GET `/api/v1/orders/{id}` | ADMIN global; CLINIC apenas a própria clínica; recurso fora do âmbito devolve 404. |
| POST `/api/v1/orders` | ADMIN pode indicar `clinicId` ou omiti-lo; CLINIC cria na sua clínica e não pode enviar `clinicId`. Exige médico, paciente e pelo menos um trabalho com `workTypeId`. |
| GET `/api/v1/work-types` | Lista tipos ativos existentes no catálogo. |
| GET `/api/v1/clinics` | ADMIN lista clínicas; CLINIC vê apenas a própria. |

COLLABORATOR não acede a estes recursos nesta fase. O schema guarda médico/paciente como nomes livres e não tem catálogos de médicos, pacientes ou materiais. Estados e comandos de etapas não estão implementados; snapshots históricos são imutáveis. Não há paginação cursor, idempotência de criação ou associação de colaboradores a encomendas nesta implementação.

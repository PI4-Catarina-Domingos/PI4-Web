# PI4 — Modelo de domínio inicial

Atualização: 2026-11-16 · Modelo técnico proposto com feedback confirmado, sem implementação.

## Leitura e autoridade

Arquitetura confirmada pelo pedido: PI4-Web (backoffice, portal da clínica, institucional), PI4-Mobile (Flutter único, Colaborador e Clínica), PI4-API (Node.js/Express) e PI4-Database (PostgreSQL no DIESTGV). O protótipo é preservado.

Os cinco membros contribuem tecnicamente nos quatro repositórios; isto não altera os responsáveis principais nem as datas do Gantt. COL/CLI são percursos de dois perfis no mesmo PI4-Mobile.

Este modelo propõe a estrutura futura; não descreve tabelas existentes. A classificação A/B/C/G está em [BUSINESS-RULES.md](BUSINESS-RULES.md). Questões pendentes são identificadas por D01–D26 em [OPEN-DECISIONS.md](OPEN-DECISIONS.md). O contrato que usa estes conceitos está em [API-CONTRACT.md](API-CONTRACT.md).

As indicações gerais dos docentes e o estado da implementação estão em [GENERAL-GUIDANCE-AUDIT.md](GENERAL-GUIDANCE-AUDIT.md). D22–D26 tratam os conflitos novos; não alterar o significado de A03 nem aprovar tipos/obrigatoriedade de campos por inferência.

Fontes locais lidas:
- [App.tsx](../../src/App.tsx): tipos nas linhas 3–37; sementes 91–172; criação 288–330; catálogo 332–340; transições 378–390; portal 487–541; móvel 543–558; estado agregado 638–669.
- [REPORT.md](../phase3/REPORT.md), [MOBILE-AUDIT.md](../phase3/MOBILE-AUDIT.md) e [plan.json](../phase3/plan.json).
- Auditoria técnica da conversa anterior: análise estática, sem execução. Não foi encontrado um ficheiro autónomo com o relatório integral dessa conversa.
- Os relatos de estado remoto nos documentos anteriores são históricos; não foram revalidados no GitHub.

## Convenções propostas

- IDs técnicos UUID opacos; referências legíveis de encomenda/trabalho são únicas e geradas pelo servidor, não calculadas pelo número de linhas.
- Campos camelCase no contrato; nomes físicos de tabelas/colunas a decidir em DB-02.
- Entidades mutáveis: id, createdAt, updatedAt, revision inteiro positivo. Relações simples podem ter chave composta.
- Instantes em UTC (timestamptz); datas de prazo em date, sem hora, apresentadas em Europe/Lisbon. Não guardar “12 Nov 2026” nem “Agora”.
- Texto obrigatório: trim e pelo menos um carácter; limites no contrato. Nomes não são chaves nem identificadores únicos.
- Desativar referências usadas; não apagar encomendas, execuções ou histórico para resolver erros. Política de retenção: D12.
- Estados persistidos usam códigos estáveis em inglês; rótulos portugueses pertencem aos clientes.
- A clínica é um cliente do laboratório, não um tenant de laboratório. Não se presume suporte a vários laboratórios.
- Progresso e estados agregados são calculados pela API; os clientes não os escrevem.

## Identidade, clínicas e cadastros

| Entidade | Atributos principais | Relações e restrições propostas |
|---|---|---|
| Clinic | id, name, taxNumber?, email?, phone?, address {line1,line2?,postalCode,city,countryCode}, active, revision | 1 clínica → 0..N encomendas e 0..N associações de utilizador. Pode existir sem conta/aplicação. Morada completa necessária para entrega na clínica, não para registo administrativo inicial. |
| User | id, email, displayName, passwordHash?, accountStatus PENDING_ACTIVATION/ACTIVE/DISABLED, active, revision | Email normalizado único; hash nunca serializado; ACTIVE exige passwordHash e active=true, PENDING_ACTIVATION/DISABLED impedem login. Não confundir nome de médico ou paciente com identidade de autenticação. |
| Role | code ADMIN/COLLABORATOR/CLINIC, description | Perfis funcionais propostos; Mobile apresenta apenas os dois últimos. |
| UserRole | userId, roleCode | Modelo permite N:N; proposta MVP limita a um perfil ativo por utilizador (D01). Não há seleção arbitrária de perfil no login. |
| ClinicMembership | userId, clinicId, active, createdAt | 1 clínica → N utilizadores; proposta MVP exige exatamente uma associação ativa para perfil CLINIC (D01). Perfil interno não precisa desta associação. |
| CollaboratorProfile | userId, jobTitle?, productionEnabled, canCreateOrders, canCreateWorks | Duas capacidades independentes, configuradas pelo administrador por colaborador. Valores iniciais, âmbito dos recursos e revogação são D21; elegibilidade para produção não deriva do cargo. |
| AuthSession | id, userId, accessTokenHash, refreshTokenHash, familyId, expiresAt, refreshExpiresAt, revokedAt?, clientType | Tokens opacos propostos, apenas hashes persistidos; família para rotação/revogação. Não contém permissões irrevogáveis: estado do utilizador e pertença são reavaliados. |
| Doctor | id, name, email?, phone?, active | Nome não único. Cadastro facultativo para ligar encomendas introduzidas por texto livre. |
| Patient | id, name, active | Nome não único. Idade e sexo são pedidos no formulário clínico de trabalho; a localização e representação desses dados ainda exigem D20. Não inferir data de nascimento. |
| ClinicDoctor | clinicId, doctorId, active | N:N: médico pode trabalhar em várias clínicas. |
| ClinicPatient | clinicId, patientId, active | N:N proposto para autorização explícita das referências (D02); nunca inferir pertença por coincidência de nome. |
| DoctorPatient | clinicId, doctorId, patientId, active | N:N contextualizado na clínica; chaves referenciam ClinicDoctor e ClinicPatient. Opcional para criar encomenda; não implica exclusividade. |

Texto livre não cria automaticamente Doctor/Patient nem conta. Uma encomenda guarda sempre doctorName e patientName como fotografia histórica. doctorId e patientId são opcionais. Quando um ID é fornecido, a API valida acesso/pertença e grava o nome canónico atual; nome incompatível é rejeitado para evitar uma referência com identidade contraditória. Quando não há ID, o nome introduzido é obrigatório e preservado. A reconciliação posterior de texto livre é administrativa e auditada, sem substituir silenciosamente o nome histórico.

A clínica pode sugerir novos nomes nos seus pedidos, mas não pode ligar IDs de pessoas de outra clínica. D02 resolve a interpretação dos critérios de API-03: validar pertença de referências existentes não pode tornar obrigatório um cadastro prévio.

G03 pede identificar paciente por código/ID em vez de nome na entrada e apresentação. Isto conflita com a exigência anterior de `patientName` e texto livre; D22 define se o código é externo à clínica, interno ou ambos, e como preservar os dados históricos sem exposição desnecessária. O campo `name` acima descreve a proposta anterior, não o contrato revisto.

## Encomendas, entrega e trabalhos

| Entidade | Atributos principais | Relações e restrições propostas |
|---|---|---|
| Order | id, reference, clinicId?, doctorId?, doctorName, patientId?, patientName, source, priority, requestedDueDate, acceptedDueDate?, status, instructions?, createdBy, acceptedBy?, acceptedAt?, revision | 1 encomenda → 1..N trabalhos no modelo proposto. Clínica opcional na entrada administrativa; a clínica não cria encomendas diretamente. Origem/ator são registados pelo servidor. Como nasce a encomenda do primeiro trabalho clínico é D19. |
| OrderDelivery | orderId, method CLINIC_ADDRESS/PICKUP/UNDEFINED, addressSnapshot?, status PENDING/READY/DELIVERED, deliveredAt?, deliveredBy?, revision | 1:1 com encomenda. Quando method=CLINIC_ADDRESS, endereço copiado da clínica; edição da clínica não muda entrega já acordada. Sem clínica, método por definir ou levantamento (D05). |
| WorkType | id, code, name, description?, active, currentPublishedVersionId?, revision | 1 tipo → 1..N versões; pode começar sem versão publicada. Desativação não altera trabalhos existentes. |
| WorkflowVersion | id, workTypeId, number, status DRAFT/PUBLISHED, createdBy, publishedAt?, revision | UNIQUE(workTypeId,number). Publicada é imutável. Edição cria nova versão. DRAFT não pode ser usado na criação de trabalhos. |
| StageDefinition | id, workflowVersionId, position, name, description?, clinicLabel, clinicVisible | 1 versão → 1..N definições. UNIQUE(workflowVersionId,position), posições contíguas na publicação. Cada edição publicada cria novos IDs de definição; não altera os antigos. |
| Work | id, reference, orderId, workTypeId, workflowVersionId, typeNameSnapshot, requestedDueDate?, acceptedDueDate?, priority, technicalNotes?, materialText?, shade?, nature?, status, revision; idade/sexo a representar (D20) | Cada trabalho pertence a uma encomenda e herda a clínica dessa encomenda; não tem clinicId editável. Cor do dente e odontograma integram a criação clínica. `shade` é apenas uma representação proposta da cor; tipos, obrigatoriedade e localização de idade/sexo são D20/D09. Etapas copiadas mantêm histórico interno. |
| WorkStage | id, workId, sourceStageDefinitionId, position, nameSnapshot, descriptionSnapshot?, clinicLabelSnapshot, clinicVisibleSnapshot | Cópia imutável de definição publicada. 1 etapa → 1 execução no MVP. UNIQUE(workId,position), UNIQUE(workId,sourceStageDefinitionId). |
| StageExecution | id, workStageId, status, assignedTo?, assignedAt?, startedAt?, completedAt?, revision | UNIQUE(workStageId). Pausa não cria nova execução nem apaga startedAt. Um responsável ativo no máximo. Modelo de tentativas/retrabalho fica para D07. |
| StagePause | id, executionId, reason, pausedBy, pausedAt, endedBy?, endedAt?, endReason RESUMED/CANCELLED? | 1 execução → 0..N pausas; no máximo uma aberta. Motivo obrigatório; retomar fecha com RESUMED; cancelamento fecha com CANCELLED; ambos mantêm histórico. |
| DomainEvent | id, orderId, workId?, executionId?, actorId, action, occurredAt, reason?, internalPayload, publicSummary?, visibility, commandId | Append-only; evento e transição no mesmo commit. Campos hierárquicos devem pertencer à mesma encomenda. Não usar dados enviados pelo cliente para ator/hora. |

Validações de datas e aceitação estão em BUSINESS-RULES. Proposta: uma encomenda tem data pedida, e cada trabalho pode ter uma data pedida própria; a aceitação fixa explicitamente todos os prazos de produção. acceptedDueDate da encomenda é o máximo dos prazos aceites dos trabalhos. Não sobrescrever silenciosamente datas individuais (D03).

G04 exige data da próxima consulta e tipo de trabalho na submissão. O tipo já integra o modelo proposto; a próxima consulta é um conceito separado de `requestedDueDate` e `acceptedDueDate` até D23 definir localização e regras. G02 dispensa campo livre para **tipo** de material; `materialText` em Work permanece apenas como proposta anterior a rever em D18, sem impedir notas técnicas livres.

G05/G06 exigem indicação da próxima etapa ao concluir, com responsável opcional. D24 define representação do sucessor e do fim do fluxo; a API deve validar a escolha face ao snapshot de etapas. `assignedTo?` continua opcional para etapa disponível. As filas de trabalho próprio, disponível para assumir e pendente de ação administrativa precisam de estado/índices e regras de acesso definidos em D26, não apenas de filtros visuais.

A entrega na morada da clínica é requisito confirmado quando aplicável. O momento de congelar a morada, levantamento, entregas parciais e comprovação de entrega são propostas pendentes (D05). A entrega é separada da conclusão de produção.

## Notas, documentos e notificações

| Entidade | Atributos principais | Relações e restrições propostas |
|---|---|---|
| Note | id, orderId, workId?, authorId, body, visibility INTERNAL/CLINIC, createdAt, revision | 1 encomenda ou trabalho → 0..N notas. Se workId presente, pertence a orderId. MVP append-only; correção por nova nota, sem apagar autoria. D08 define partilha. |
| Document | id, orderId, workId?, originalName, mediaType, extension, sizeBytes?, sha256, storageKey, state PENDING/AVAILABLE/REJECTED/DELETED, visibility, uploadedBy, createdAt, revision | 1 encomenda/trabalho → 0..N documentos. storageKey privado; sha256 declarado deve ser conferido. AVAILABLE apenas após verificação. Binário fora da área pública, não necessário dentro do PostgreSQL. |
| UploadSession | id, documentId, expiresAt, expectedSizeBytes, expectedSha256, status PENDING/RECEIVED/COMPLETED/EXPIRED | Uma sessão por documento inicial. Permite repetir envio sem duplicar metadados. Finalização idempotente. |
| Notification | id, eventId?, kind, orderId?, workId?, title, body, createdAt | Conteúdo derivado de evento, sem replicar texto interno para destinatários externos. Escopo opcional D10. |
| NotificationRecipient | notificationId, userId, readAt? | N:N; UNIQUE(notificationId,userId). Ler por um utilizador não marca como lido para outros. |
| OutboxEvent | id, eventId, destination, state, attempts, nextAttemptAt | Se houver notificações assíncronas: gravado com a transição e processado depois. Consumidor deduplica por evento/destinatário; entrega física não é prometida “exactly once”. |
| IdempotencyRecord | principalId, operationScope, key, requestHash, responseStatus, responseBody, createdAt, expiresAt | UNIQUE(principalId,operationScope,key); gravação atómica com a operação de domínio. Retenção em D13/API-CONTRACT. |

Documentos internos não se tornam externos por estarem anexados a uma encomenda visível. Regras de autorização aplicam-se à listagem, metadados, download e upload, não apenas à interface.

## Odontograma

| Entidade | Atributos | Restrições propostas |
|---|---|---|
| ToothDefinition | fdiCode, dentition PERMANENT/PRIMARY, arch UPPER/LOWER, quadrant, position | Catálogo de valores válidos; sem ID gerado por nome. Permanente: 11–18, 21–28, 31–38, 41–48. Decídua: 51–55, 61–65, 71–75, 81–85, se incluída em D09. |
| WorkTooth | workId, fdiCode | PK(workId,fdiCode); dentes sem duplicação, FK ao catálogo. |
| WorkAnatomy | workId, scope TEETH/UPPER_ARCH/LOWER_ARCH/BOTH_ARCHES/UNSPECIFIED | 1:1. TEETH exige pelo menos um WorkTooth; restantes escopos não usam dentes específicos no MVP. D09 valida casos de prótese total/reparação. |

A seleção é armazenada no trabalho e usada por Web e Flutter; não existem seleções locais fixas independentes. Anatomia não é inferida do campo notes. Não tornar todos os dentes obrigatórios para todos os tipos sem validação clínica.

O formulário clínico inclui idade, sexo, cor do dente e odontograma. Não estão aprovados tipo de dados, enumerações, intervalos, obrigatoriedade por campo ou forma de guardar idade/sexo. A API não deve fornecer à clínica atualizações ou histórico interno das etapas; a projeção externa ainda é D08.

## Cardinalidades principais

```mermaid
erDiagram
    CLINIC ||--o{ CLINIC_MEMBERSHIP : permite
    USER ||--o{ CLINIC_MEMBERSHIP : pertence
    USER ||--o{ USER_ROLE : possui
    ROLE ||--o{ USER_ROLE : define
    CLINIC o|--o{ ORDER : associa
    DOCTOR o|--o{ ORDER : referencia
    PATIENT o|--o{ ORDER : referencia
    ORDER ||--|{ WORK : contem
    ORDER ||--|| ORDER_DELIVERY : entrega
    WORK_TYPE ||--|{ WORKFLOW_VERSION : versiona
    WORKFLOW_VERSION ||--|{ STAGE_DEFINITION : ordena
    WORKFLOW_VERSION ||--o{ WORK : origina
    WORK ||--|{ WORK_STAGE : preserva
    WORK_STAGE ||--|| STAGE_EXECUTION : executa
    STAGE_EXECUTION ||--o{ STAGE_PAUSE : pausa
    WORK ||--o{ WORK_TOOTH : intervenciona
    TOOTH_DEFINITION ||--o{ WORK_TOOTH : identifica
    ORDER ||--o{ DOCUMENT : agrega
    ORDER ||--o{ NOTE : regista
    ORDER ||--o{ DOMAIN_EVENT : audita
    NOTIFICATION ||--o{ NOTIFICATION_RECIPIENT : destina
    USER ||--o{ NOTIFICATION_RECIPIENT : recebe
```

No diagrama, versões/etapas representam o estado publicado válido; rascunhos podem estar incompletos. A relação opcional de Order a Doctor/Patient não elimina os nomes obrigatórios.

## Integridade a implementar em DB-02/API-03/API-04

- FKs e unicidade para hierarquia, referências, versões, etapas, membros, dentes e idempotência.
- FK composta (workId,orderId) em filhos com ambos os campos, ou resolução exclusiva pelo workId; nunca duas referências contraditórias.
- Exigir pelo menos um trabalho e uma etapa publicada: operação transacional com validação e, se adequado, constraint trigger diferida; CHECK simples não valida contagens noutra tabela.
- Estados e datas coerentes; completedAt exige COMPLETED; pausa aberta exige PAUSED; um máximo de uma etapa disponível/em execução/em pausa por trabalho no modelo sequencial.
- Atualização de encomenda bloqueia a mesma linha-mãe usada pelas transições: evita conclusão/adição/cancelamento concorrentes incoerentes.
- Publicações e snapshots sem UPDATE destrutivo. Restrição de exclusão de referências em uso.
- Isolamento entre clínicas depende também de autorização da API; FKs por si só não impedem leitura indevida.
- Índices iniciais candidatos: orders(clinicId,createdAt,id), works(orderId), executions(assignedTo,status), eventos(orderId,occurredAt,id), documentos(orderId,visibility,state). Confirmar com consultas reais, sem criar índices nesta tarefa.
- Não presumir extensão PostgreSQL, versão instalada, permissões DDL, armazenamento ou backups do DIESTGV: D11.

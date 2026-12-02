# PI4 — Regras de negócio e classificação

Atualização: 2026-11-16 · Feedback da reunião confirmado; contratos técnicos ainda propostos. Sem alteração do protótipo.

## Como ler

A = confirmado no pedido atual/arquitetura aprovada.
B = comportamento observado no protótipo, não confirmação do cliente.
C = proposta normativa deste documento, dependente da decisão D indicada.
G = indicação geral dos docentes, a verificar/aplicar ao PI4; não equivale a A nem prova ausência de funcionalidade.

Os critérios das 32 Issues são propostas de planeamento: REPORT.md declara que dependem de validação funcional. Não são promovidos automaticamente a A. Os IDs D estão em [OPEN-DECISIONS.md](OPEN-DECISIONS.md); dados e operações em [DOMAIN-MODEL.md](DOMAIN-MODEL.md) e [API-CONTRACT.md](API-CONTRACT.md).

## A — Requisitos confirmados

| ID | Regra | Origem |
|---|---|---|
| A01 | Quatro projetos com Web tripartido, Flutter único, API Node.js/Express partilhada e PostgreSQL no DIESTGV. | Pedido atual: arquitetura aprovada. |
| A02 | Uma encomenda pode conter vários trabalhos. | Pedido atual: modelo. |
| A03 | Médico e paciente são obrigatórios, podendo ser texto livre. | Pedido atual: modelo. |
| A04 | Clínica pode ser opcional na criação administrativa; a clínica não cria encomendas diretamente. Um trabalho herda sempre a clínica da encomenda a que pertence. | Modelo anterior e reunião de 16/11/2026. |
| A05 | Administrador pode criar encomendas para clínicas sem aplicação. Existência de clínica não exige conta digital. | Pedido atual: modelo. |
| A06 | Administrador gere tipos de trabalho e respetivas etapas. | Pedido atual: modelo. |
| A07 | Alterações de tipos não modificam retroativamente trabalhos existentes. | Pedido atual: modelo. |
| A08 | Entrega feita para a morada da clínica, quando aplicável. | Pedido atual: modelo. |
| A09 | Web e Flutter utilizam o mesmo contrato. | Pedido atual: API. |
| A10 | Preservar o protótipo durante a revisão documental; não alterar código, DDL, migrações ou recursos remotos. | Pedido atual: limites. |
| A11 | A clínica pode criar trabalhos, mas não encomendas diretamente. | Reunião de 16/11/2026. |
| A12 | O administrador configura separadamente, por colaborador, as permissões para criar encomendas e para criar trabalhos. | Reunião de 16/11/2026. |
| A13 | A clínica não vê atualizações nem histórico interno das etapas dos trabalhos. | Reunião de 16/11/2026. |
| A14 | O formulário de criação de trabalho pela clínica inclui idade, sexo, cor do dente e odontograma. | Reunião de 16/11/2026. |
| A15 | Há um único repositório móvel, PI4-Mobile, com os perfis Clínica e Colaborador. Os cinco membros contribuem tecnicamente nos quatro repositórios; os responsáveis principais do Gantt mantêm-se. | Reunião de 16/11/2026. |

## G — Indicações gerais dos docentes sob verificação

G01–G07: a clínica pode enviar ficheiros e notas ao submeter pedido autorizado; não precisa de campo livre para **tipo** de material; paciente é identificado por código/ID em vez de nome; próxima consulta e tipo de trabalho são obrigatórios; concluir etapa exige indicar a próxima; a próxima não exige colaborador atribuído; administrador e colaboradores identificam facilmente trabalho próprio, disponível e pendente de ação. A matriz de evidências e estados está em [GENERAL-GUIDANCE-AUDIT.md](GENERAL-GUIDANCE-AUDIT.md). G03 entra em tensão com A03; só D22 pode reconciliá-los. G01 mantém A11: a clínica submete **trabalho**, não encomenda diretamente. G05/G06 não autorizam saltar etapas nem concluir etapas futuras.

## B — Referências do protótipo

| ID | Observação | Ficheiro e implicação |
|---|---|---|
| B01 | Criação exige médico/paciente, tipo e prazo por trabalho; clínica opcional. | src/App.tsx:288, CreateOrder. Aproveitável, mas datas e IDs são demonstrativos. |
| B02 | Tipo ativo com etapas copiadas para o trabalho. | src/App.tsx:101,332. Referência para versões imutáveis. |
| B03 | Pausa exige justificação; retoma e conclusão dependem de estado. | src/App.tsx:378. Referência, não máquina final. |
| B04 | Conclusão pode disponibilizar a próxima etapa e encaminhá-la. | src/App.tsx:430. Falta autoridade real do responsável. |
| B05 | Progresso = etapas concluídas / total. | src/App.tsx:146. Proposta C06 mantém peso igual. |
| B06 | Portal filtra por clinicId e visibility=clinic. | src/App.tsx:514,536. Filtro visual não é autorização de servidor. |
| B07 | Relações de médicos, clínicas e pacientes não exclusivas. | src/App.tsx:152,157,473. Usar associações e IDs, não nomes como chaves. |
| B08 | Duas formas de criar trabalho exigem anatomia de modo diferente. | src/App.tsx:288,313. Regra necessita D09. |
| B09 | Há notas, documentos, notificações e recuperação de acesso simulados. | src/App.tsx:414,424,479,630. Não comprovam implementação de produção. |

### Defeitos que não constituem regras

- Login inicia autenticado e permite escolher perfil; ator das transições é sempre Ana Martins.
- Colaborador consegue chegar a job-new; o móvel recebe trabalhos de todos sem autorização por recurso.
- Finalizar trabalho marca etapas pendentes como concluídas; não deve ser o caminho normal.
- Aceitar sobrescreve todos os prazos individuais; não equivale a política aprovada.
- Retomar elimina pauseReason atual sem modelo durável de várias pausas.
- Estado agregado pode ficar incoerente; adicionar trabalho não reabre/recalcula encomenda concluída.
- Seleção de dentes, notas adicionadas e uploads não estão ligados a entidades persistentes.
- O portal demonstra atualizações, nomes/estados de etapas e histórico derivados de execuções; não representam a visibilidade clínica aprovada em A13.
- Links antigos mudam apenas page e podem abrir um ID anteriormente selecionado.
- “Entregues” existe no menu, mas não no modelo de estados.
- Dados de demonstração permitem produção antes da aceitação; isso não é autorização de negócio.

## C — Regras propostas e pontos de validação

### C01 — Criação, intervenientes e edição (D02, D03, D16)

- Na criação administrativa de encomenda, persistir atomicamente a encomenda e pelo menos um trabalho; um trabalho inválido rejeita tudo. A criação clínica de trabalho segue D19 e não autoriza POST direto de encomenda.
- Nomes livres são aceites sem criar cadastros automaticamente. IDs opcionais exigem pertença/acesso e nomes coerentes.
- Esta proposta anterior de nomes livres não resolve G03: código/ID de paciente, nome histórico e apresentação por perfil aguardam D22.
- Na criação de trabalho, a clínica não escolhe nem envia clinicId; a associação é herdada da encomenda. O administrador pode criar encomenda sem clínica ou com clínica ativa.
- A clínica cria trabalhos, não encomendas diretamente. A interpretação de que os acrescenta apenas a encomendas existentes é provisória (D19); não a usar para impor um fluxo definitivo.
- O administrador configura separadamente a capacidade de cada colaborador criar encomendas e trabalhos. A API verifica ambas por operação; alcance, valores iniciais e efeitos de revogação exigem D21.
- O formulário clínico de trabalho inclui idade, sexo, cor do dente e odontograma; sem tipos, valores, localização persistente ou obrigatoriedade definidos até D20/D09.
- Clínica só vê os seus cadastros e encomendas; sem acesso ao cadastro global de pacientes.
- Proposta MVP: após submissão, apenas administrador corrige dados, com motivo e auditoria. Clínica envia correção por nota, não substitui silenciosamente dados.
- Adicionar trabalho apenas antes da aceitação no MVP. Adição em produção/retrabalho fica bloqueada até D16.
- origin/source administrativo permite PHONE, EMAIL, IN_PERSON, OTHER. Criação de trabalho em sessão clínica pode registar CLINIC_PORTAL ou CLINIC_MOBILE como metadado de canal validado; o canal não autoriza privilégios.

### C02 — Aceitação e prazos (D03)

1. Encomenda nasce SUBMITTED; todos os trabalhos PENDING_ACCEPTANCE e etapas BLOCKED.
2. Só administrador aceita; define explicitamente acceptedDueDate de cada trabalho.
3. Prazo da encomenda = máximo dos prazos aceites. requestedDueDate preserva o pedido original e não é confundido com promessa.
4. Antes da aceitação não se pode assumir/iniciar. Ao aceitar, primeira etapa fica AVAILABLE; restantes ficam BLOCKED.
5. Datas pedidas e aceites não podem ser anteriores ao dia local da operação, salvo futura política de importação histórica.
6. Aceitar prazo posterior ao pedido exige acceptanceReason. Não há SLA automático presumido.
7. Alterar prazo aceite é operação administrativa própria com motivo; não altera execução nem datas dos outros trabalhos.
8. Repetir aceitação com outra chave após já aceite retorna 409 INVALID_TRANSITION; repetição idempotente original devolve o resultado original.

### C03 — Atribuir, assumir e executar (D04)

Proposta de workflow estritamente sequencial. Uma única etapa corrente por trabalho; sem paralelismo ou saltos no MVP.

| Comando | Estado anterior | Quem | Resultado |
|---|---|---|---|
| claim / assumir | AVAILABLE, sem responsável | Colaborador ativo e elegível | Mantém AVAILABLE, atribui ao próprio e gera evento. |
| assign / atribuir | AVAILABLE | Administrador | Atribui a colaborador ativo. Reatribuição exige motivo. |
| start / iniciar | AVAILABLE, atribuída ao próprio | Colaborador responsável | IN_PROGRESS, fixa startedAt. Assumir e iniciar são ações distintas. |
| pause / pausar | IN_PROGRESS | Responsável | PAUSED, abre pausa com motivo não vazio. |
| resume / retomar | PAUSED | Responsável | IN_PROGRESS, fecha pausa aberta; não apaga registos. |
| complete / concluir | IN_PROGRESS | Responsável | COMPLETED; próxima etapa AVAILABLE sem responsável ou atribuída explicitamente no mesmo comando. |
| complete com nextAssigneeId / concluir e encaminhar | IN_PROGRESS e existe próxima etapa | Responsável | Conclui atual e atribui próxima a colaborador elegível, atomicamente. |
| forward / encaminhar sem executar | AVAILABLE, atribuída ao próprio | Responsável | Troca responsável, mantém AVAILABLE; exige motivo. |
| cancel | Ver C08 | Administrador | Terminal; nunca marca como executado o que não foi executado. |

Proposta: administrador não executa fingindo ser colaborador. Pode atribuir e cancelar; capacidade de executar diretamente é D04. Reatribuição enquanto IN_PROGRESS/PAUSED não faz parte do MVP. A interface deve impedir, e a API rejeitar, start/complete/forward de outra pessoa. Duas operações do mesmo utilizador em dispositivos diferentes também concorrem.

Iniciar última etapa e concluí-la termina produção; não existe “concluir todas” nem payload com status arbitrário. A próxima etapa não começa automaticamente.

G05 pede que o colaborador indique a próxima etapa ao concluir; G06 dispensa atribuir-lhe já um colaborador. A identificação/validação da sucessora e a declaração do fim do fluxo continuam em D24. O avanço automático por posição descrito acima é proposta a rever, não implementação aprovada.

### C04 — Estados de etapas e trabalhos (D03, D04, D06)

Estados de execução:
- BLOCKED: anterior não concluída ou encomenda não aceite.
- AVAILABLE: pode ser atribuída/iniciada; atribuição é atributo, não estado.
- IN_PROGRESS; PAUSED; COMPLETED; CANCELLED.

Transições ordinárias: BLOCKED → AVAILABLE → IN_PROGRESS ↔ PAUSED; IN_PROGRESS → COMPLETED. CANCELLED é terminal, por comando administrativo autorizado.

Estado do trabalho, pela ordem de precedência:
1. Cancelado explicitamente → CANCELLED.
2. Encomenda rejeitada → CANCELLED com motivo ORDER_REJECTED.
3. Encomenda não aceite → PENDING_ACCEPTANCE.
4. Todas as etapas COMPLETED → COMPLETED.
5. Etapa corrente PAUSED → PAUSED.
6. Etapa corrente IN_PROGRESS → IN_PROGRESS.
7. Restante trabalho aceite com etapa AVAILABLE → READY.

Não existe mistura de estágios cancelados com continuidade no mesmo trabalho no MVP. Se cancelar o trabalho, cancelar todas as etapas ainda não concluídas, preservando conclusões e pausas anteriores.

### C05 — Estado agregado da encomenda (D03, D06)

A API recalcula dentro da transação, considerando os trabalhos não cancelados.

| Condição, por precedência | Estado |
|---|---|
| Rejeição administrativa antes da aceitação | REJECTED |
| Cancelamento administrativo da encomenda, ou nenhum trabalho não cancelado após cancelamentos | CANCELLED |
| Ainda não aceite | SUBMITTED |
| Todos os trabalhos não cancelados concluídos | COMPLETED |
| Algum trabalho não cancelado começou alguma etapa, incluindo etapas já concluídas | IN_PRODUCTION |
| Restantes trabalhos aceites sem atividade | ACCEPTED |

PAUSED não é estado da encomenda: devolvem-se pausedWorkCount/activeWorkCount. Assim, pausa de um trabalho não oculta outro em execução. O cancelamento do último trabalho exige a mesma autoridade/motivo que o cancelamento da encomenda. Encomenda com alguns trabalhos cancelados apresenta hasCancelledWorks=true.

Entrega não altera esta máquina: delivery.status é independente. Uma encomenda pode ter produção COMPLETED e entrega PENDING/READY.

### C06 — Progresso (D06, D08)

- Trabalho ativo: 100 × completedStageCount / totalStageCount, arredondado ao inteiro mais próximo; sempre devolver também contagens.
- Encomenda: 100 × soma das etapas concluídas / soma das etapas dos trabalhos não cancelados. Peso igual por etapa, não média das percentagens dos trabalhos.
- Sem trabalhos ativos após cancelamento/rejeição: progresso null, não 100.
- Trabalho cancelado preserva contagens e progresso alcançado; estado CANCELLED não equivale a conclusão.
- Nenhum peso por duração/custo no MVP.
- A clínica não recebe atualizações ou histórico interno das etapas. Percentagens, estados agregados e comunicações externas dependem da projeção ainda por validar em D08; não derivar uma vista clínica das execuções internas.
- Invariantes: avanço sem saltos; 100 só significa conclusão de todas as etapas consideradas, com aviso de trabalhos cancelados quando aplicável.

### C07 — Entrega (D05)

Entrega CLINIC_ADDRESS usa snapshot da morada da clínica, congelado na aceitação. Alterar a morada da clínica não altera encomendas aceites. Correção posterior requer administrador, motivo e histórico. Clínica sem conta recebe entrega na mesma lógica.

Sem clínica: permitir criação com UNDEFINED; aceitação requer PICKUP ou associação de clínica com morada. Entrega completa apenas após produção COMPLETED; sem entregas parciais no MVP. Quem regista entrega e exigência de comprovativo permanecem pendentes.

### C08 — Rejeição, cancelamento e reabertura (D06, D07)

- Rejeitar: administrador, apenas SUBMITTED, motivo obrigatório; trabalhos tornam-se CANCELLED/ORDER_REJECTED; histórico e documentos preservados.
- Cancelar encomenda: administrador em SUBMITTED/ACCEPTED/IN_PRODUCTION, motivo obrigatório; cancela etapas não concluídas; fecha pausa aberta com cancelamento; não altera completedAt de etapas concluídas.
- Cancelar trabalho: administrador antes da conclusão, motivo obrigatório; recalcula encomenda.
- Clínica não cancela diretamente no MVP; pode pedir por nota. Política de desistência e custos é D06.
- COMPLETED/DELIVERED não são canceláveis pelo fluxo ordinário.
- Reabertura: fora do MVP até decisão. Proposta futura cria trabalho de retrabalho ligado ao original, com nova execução, nunca limpa histórico ou reverte datas antigas.
- Não publicar endpoint de reabertura que aceite operações antes de definir efeitos em prazos, faturação, documentos e notificações.

### C09 — Visibilidade (D08, D10, D12)

| Recurso | Administrador | Colaborador | Clínica |
|---|---|---|---|
| Clínicas/utilizadores/perfis/configuração | Gestão | Só identidade própria e opções de encaminhamento autorizadas | Perfil da própria clínica, leitura |
| Cadastros médicos/pacientes | Gestão | Informação técnica necessária dentro do trabalho | Listar referências associadas à própria clínica |
| Encomendas | Criar/consultar/aceitar/corrigir | Criar apenas com permissão individual; consulta limitada ao contexto autorizado | Consultar próprias; sem criação direta |
| Trabalhos | Gestão e supervisão | Criar apenas com permissão individual; execução e consulta conforme autorização do recurso | Criar e consultar próprios, com clínica herdada da encomenda |
| Execuções | Atribuir/supervisionar | Executar apenas as próprias | Sem ações de produção |
| Notas | Internas e partilhadas; publicar | Internas técnicas do trabalho autorizado; criar INTERNAL | Ler/criar CLINIC na própria encomenda |
| Documentos | Gerir visibilidade | Upload/leitura técnica nos trabalhos autorizados, INTERNAL | Upload CLINIC e download CLINIC apenas da própria encomenda |
| Histórico | Completo | Técnico, sem dados administrativos | Sem atualizações nem histórico interno das etapas; eventual comunicação externa depende de D08 |
| Notificações | Próprias | Próprias | Próprias, com recurso reautorizado |

Não se serializam dados internos para depois os esconder no React/Flutter. download não aceita storageKey fornecido pelo cliente. Reatribuição remove acesso futuro ao trabalho segundo a política; histórico local/cache deve ser invalidado.

Médicos/pacientes não têm login autónomo proposto. O administrador mantém acesso ao backoffice; login administrativo no Mobile devolve perfil não suportado e bloqueia navegação, sem converter para colaborador (D01).

### C10 — Concorrência e duplicação (D13)

- Comandos de domínio recebem Idempotency-Key e versão esperada.
- API bloqueia a encomenda, depois trabalhos/execuções por ordem estável, revalida sessão, acesso, versão, estado e responsável.
- Efeito, versões agregadas, evento e resposta idempotente são confirmados no mesmo commit.
- Falha reverte tudo. Notificação externa só depois do commit.
- Duas pessoas assumem a mesma etapa: apenas uma obtém a atribuição; outra recebe conflito/versão desatualizada e recarrega.
- Resposta perdida: cliente repete a mesma chave e payload; não cria uma nova chave automaticamente.
- Mesma chave com payload diferente: 409 IDEMPOTENCY_KEY_REUSED.
- Isto evita duplicação técnica; não deteta duas encomendas semelhantes introduzidas intencionalmente com chaves diferentes.

## Cenários de aceitação de domínio

1. Administrador cria encomenda com nomes livres, sem clínica e com dois trabalhos; ambos persistem ou nenhum.
2. Clínica A tenta enviar clinicId de B ou doctorId exclusivo de B; pedido rejeitado, sem linhas parciais.
3. Administrador cria para clínica sem utilizadores; encomenda e entrega não dependem de login dessa clínica.
4. Publicar versão 2 não altera etapas nem nomes do trabalho criado com versão 1.
5. Iniciar antes de aceitar, completar etapa futura ou finalizar todas devolve erro e não gera conclusão fictícia.
6. Duas sessões tentam assumir; existe um responsável e um evento de atribuição.
7. Pausar duas vezes com a mesma chave produz uma pausa; retomar preserva o motivo no histórico.
8. Concluir e encaminhar valida destinatário antes de concluir; destinatário inválido reverte ambas as ações.
9. Cancelar um trabalho não marca as suas etapas pendentes como concluídas; agregados seguem C05/C06.
10. Documento INTERNAL é invisível em listagem e inacessível por ID à clínica.
11. Alteração de morada não redireciona entrega já aceite.
12. Repetir criação após perda de rede devolve o mesmo ID.
13. Logout/troca de conta limpa dados de Web/Mobile; API rejeita sessão revogada.
14. Dentes no detalhe coincidem entre criação, Web e Flutter, sem seleção fixa.
15. Um trabalho criado no contexto de uma encomenda mantém a clínica dessa encomenda; alterar clinicId no pedido é recusado.
16. Duas permissões independentes de criação por colaborador são verificadas no servidor; retirar uma não concede nem revoga automaticamente a outra.
17. A clínica não recebe nomes, transições, eventos ou histórico internos de etapas, mesmo por consulta direta de ID.

# PI4 — Decisões pendentes e aprovação

Data: 2026-11-05 · Estado: todas as decisões D abaixo estão PROPOSTAS, não aprovadas.

## Autoridade

Confirmado: arquitetura de quatro projetos; API Node.js/Express e PostgreSQL DIESTGV; Flutter único com login comum e dois perfis; encomenda com vários trabalhos; nomes de médico/paciente obrigatórios admitindo texto livre; clínica opcional na criação administrativa e determinada pela sessão na criação clínica; criação administrativa para clínicas sem aplicação; gestão administrativa de tipos/etapas; preservação retroativa dos trabalhos; entrega na morada da clínica quando aplicável; preservação do protótipo.

A existência de comportamento no React ou de critério numa Issue proposta não confirma uma política do laboratório. A especificação documental pode ser revista sem executar DDL, migrações ou código.

Os responsáveis abaixo são sugestões de interlocutores com base nos owners do plano; não se atribuem decisões a pessoas que ainda não as tomaram.

## Registo de decisões

| ID | Decisão e opções | Proposta inicial | Quem valida / momento | Impacto e Issues |
|---|---|---|---|---|
| D01 | Um ou vários perfis por utilizador? Uma ou várias clínicas por conta? Administrador usa Mobile? | MVP: um perfil e uma clínica ativa para CLINIC; Mobile só COLLABORATOR/CLINIC. Modelo permite evolução, mas seleção de contexto nunca é livre. | Equipa + cliente, antes de DB-02/API-02 | Identidade, permissões, navegação; DB-01, API-01/02, COL-01, CLI-01. |
| D02 | Texto livre e cadastro: quando criar/associar médico/paciente? Como validar pertença? | Texto livre não cria cadastro; IDs opcionais exigem associação explícita à clínica. Preservar nomes históricos; reconciliação administrativa. | Cliente + Caló/Dinis + Daniel/Dinis, antes de DB-02/API-03 | ClinicPatient e associações contextuais; DB-01/02, API-03, WEB-04, CLI-02. |
| D03 | Aceitação prévia à produção, datas pedidas/aceites, urgências e alterações de prazo? | Produção só após aceitação; data pedida obrigatória, aceites por trabalho, agregado pelo máximo; alteração com motivo; urgência da clínica é pedido sujeito a confirmação. | Cliente + equipa de domínio, antes de API-03/04 | Máquina de estados e formulários; DB-01, API-01/03/04, WEB-04/05, COL-02, CLI-02. |
| D04 | Assumir/iniciar separados? Quem vê trabalhos, executa e reatribui? | Colaborador vê disponíveis sem responsável e próprios; assume e inicia separadamente; só responsável executa; admin atribui. Encaminhamento em AVAILABLE ou na conclusão; sem reatribuir execução ativa. | Cliente + equipa de produção, antes de API-04 | Restrições e matriz de acesso; API-02/04, COL-02/03/04, WEB-05. |
| D05 | Quando congelar endereço? Levantamento, entregas parciais, comprovativo e autorização de entrega? | Snapshot na aceitação; clínica sem conta igual às restantes; sem clínica pode levantar; entrega total após produção; admin regista. | Cliente + responsáveis Web/API, antes de API-03 | OrderDelivery, morada e eventos; DB-01/02, API-03, WEB-04/05, CLI-02. |
| D06 | Cancelar/rejeitar: quem, quando, por trabalho, consequências comerciais e progresso? | Admin rejeita antes de aceitar; cancela antes de concluir, com motivo; clínica pede por nota. Progresso ponderado por etapas, exclui trabalhos cancelados; nenhum ativo → null. | Cliente, antes de API-03/04 | Estados e agregados; DB-01, API-01/03/04, WEB-05. |
| D07 | Reabrir, retrabalho e correções após conclusão? | Fora do MVP; futura criação de trabalho de retrabalho ligado ao original, sem apagar execuções. | Cliente + equipa, antes de ampliar API-04 | Eventual execução por tentativas; API-04, DB-02, COL-02. |
| D08 | Que informação técnica pode a clínica ver? Pode colaborador publicar? | Clínica vê resumo público, progresso e documentos/notas CLINIC; colaborador só cria INTERNAL. Admin controla publicação. Eventos externos sem motivos internos/atores. | Cliente + equipa, antes de API-01/03/05 | Projeções e privacidade; API-02/05, WEB-04/05, CLI-03/04. |
| D09 | Odontograma: permanente/decídua, arcadas, obrigatoriedade por tipo? | Modelo contempla dentes e arcadas; validar mínimo clínico; não exigir dentes individuais em prótese de arcada. | Cliente e responsável de domínio, antes de DB-02/API-03 | Catálogo FDI e formulários; DB-01/02, API-03, WEB-04, CLI-02. |
| D10 | Notificações persistentes entram PT3? Email/push obrigatório? | Histórico persistente no núcleo; notificações in-app opcionais; email/push posterior. | Equipa + cliente, antes de fechar API-05 | Sem Issue dedicada explícita: negociar critérios de API-05/WEB-05/COL-03/CLI-03, sem inventar Issue nesta tarefa. |
| D11 | Infraestrutura DIESTGV: PostgreSQL, permissões, rede/TLS, armazenamento privado e backups? | Confirmar versão/quotas/credenciais por canal seguro; separar role de migração e runtime; validar restauro; não presumir object storage. | Caló/Dinis + administração DIESTGV, antes de DB-03 | Bloqueia deploy e documentos; DB-03/04, API-02/05/06. |
| D12 | Retenção de dados, ficheiros, auditoria, anonimização e remoção? | Sem hard delete de negócio no MVP; política acordada antes de usar dados reais; snapshots com acesso restrito e backups incluídos na política. | Cliente + instituição/equipa, antes de dados reais | DB-02/04/05, API-05/07. Não é aconselhamento jurídico nem prazo legal presumido. |
| D13 | Janela de idempotência, conflitos e escrita offline? | 7 dias encomendas, 24 h comandos; revisão obrigatória; sem mutações offline; reconciliação manual fora da janela. | Equipa API/Mobile/Web, antes de API-01/04 | API-01/03/04, COL-02/04, CLI-02/04. |
| D14 | Ficheiros: formatos, tamanho, STL e análise de conteúdo? | 25 MiB, PDF/JPG/PNG; STL e visualização 3D posteriores salvo confirmação de essencialidade. Upload privado pela API. | Cliente + infraestrutura + equipa API, antes de API-05 | DB-03, API-05, WEB-05, COL-03, CLI-03. “100 MB” do protótipo não é requisito. |
| D15 | Sessões, expiração, convites, recuperação e transporte Web? | Tokens opacos; Web cookies+CSRF, Mobile Bearer; access 15 min/refresh 7 dias; contas administrativas controladas, sem registo público. Validar recuperação e concorrência/timeout de refresh. | Equipa técnica + cliente para gestão de contas, antes de API-02 | API-01/02, WEB-04, COL-01/02, CLI-02. |
| D16 | Adicionar/editar trabalhos depois da aceitação e alterar clínica já associada? | MVP apenas antes de aceitar; associação de clínica apenas quando ausente; exceções auditadas numa fase posterior. | Cliente, antes de API-03 | API-03/04, WEB-04, CLI-02. |
| D17 | Plataformas de entrega, capacidade e cortes de âmbito? | Um build por plataforma com ambos perfis; confirmar Android/iOS e dispositivo de aceitação; deferir extras sem retirar critérios do plano unilateralmente. | Toda a equipa, antes de COL-01/CLI-01 e revisão semanal | COL-05/CLI-05, WEB-10; mantém datas oficiais. |
| D18 | Materiais/relatórios: catálogo e funcionalidades completas ou campos simples? | Material como texto técnico inicialmente; relatórios avançados e gestão de stock fora do núcleo. | Cliente + equipa, antes de ampliar API-03/WEB-05 | REPORT.md deixa âmbito por confirmar; não concluir funcionalidades só porque há placeholder. |

## Decisões bloqueantes por gate

- Para fechar DB-01 e iniciar migrações definitivas: D01, D02, D03, D05, D06, D09 e representação de D08.
- Para publicar contrato API-01: D03, D04, D08, D13 e D15.
- Para infraestrutura e dados reais: D11 e D12.
- Para documentos: D08, D11 e D14.
- Para calendário/entrega: D10, D17 e D18; cortes exigem revisão explícita de critérios.
- D07 e exceções de D16 podem ficar fora do MVP, desde que operações sejam recusadas e não simuladas como sucesso.

## Divergências a resolver com o planeamento

1. API-03 refere pertença de médicos/pacientes. A03 permite texto livre. Proposta: validar pertença só quando há ID; não exigir conta nem cadastro prévio.
2. CLI-02 refere criação com prazo. Proposta: esse prazo é requestedDueDate, não promessa do laboratório.
3. API-04/COL-02 exigem assumir e encaminhar. O móvel atual não demonstra toda essa sequência; implementá-la na API e Flutter, não declarar cobertura pelo protótipo.
4. A entrega à clínica é requisito atual, mas não tem Issue dedicada. Integrar explicitamente nos critérios de DB-01/API-03/WEB-04 antes de executar; não modificar plan.json nesta tarefa.
5. Notificações, materiais e relatórios têm presença visual sem âmbito funcional fechado. Não adicioná-los silenciosamente ao caminho crítico.
6. API-01 exige OpenAPI: os documentos Markdown são entrada para essa Issue, não prova de que o critério OpenAPI está concluído.
7. As 32 Issues são propostas locais, sem números/estado remoto verificados nesta tarefa.

## Como registar a aprovação

Para cada D: decisão, alternativa escolhida, responsável pela validação, data, razão, documentos/Issues afetados e versão do contrato. Só mover uma proposta para A após confirmação explícita; conservar o histórico da decisão.

Revisão sugerida em duas sessões:
1. Cliente + domínio: D02–D10, D16 e D18.
2. Equipa técnica + infraestrutura: D01, D11–D15 e D17.

Este documento não solicita criação de projetos, migrações ou alterações GitHub. A aprovação funcional futura também não equivale a autorização automática para publicar ou alterar recursos remotos.

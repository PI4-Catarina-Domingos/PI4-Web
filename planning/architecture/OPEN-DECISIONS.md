# PI4 — Decisões pendentes e aprovação

Atualização: 2026-11-16 · As questões D abaixo permanecem abertas; o feedback da reunião foi promovido a A11–A15 em BUSINESS-RULES.

As sete indicações gerais dos docentes estão auditadas em [GENERAL-GUIDANCE-AUDIT.md](GENERAL-GUIDANCE-AUDIT.md). Exigem verificação no PI4; não revogam por si só decisões específicas anteriores nem aprovam novos tipos de dados ou contratos.

## Autoridade

Confirmado: quatro repositórios (PI4-Web, PI4-API, PI4-Database e PI4-Mobile); um Flutter com perfis Clínica e Colaborador; encomenda com vários trabalhos; nomes de médico/paciente obrigatórios admitindo texto livre; clínica opcional na criação administrativa e herdada da encomenda por cada trabalho; criação administrativa para clínicas sem aplicação; gestão administrativa de tipos/etapas; preservação retroativa dos trabalhos; entrega na morada da clínica quando aplicável; preservação do protótipo. A clínica não cria encomendas diretamente, mas pode criar trabalhos. O administrador configura duas permissões independentes de criação por colaborador. A clínica não vê atualizações nem histórico interno das etapas. O formulário clínico de trabalho inclui idade, sexo, cor do dente e odontograma. Todos os cinco membros contribuem tecnicamente nos quatro repositórios, sem substituir os responsáveis principais do Gantt.

A existência de comportamento no React ou de critério numa Issue proposta não confirma uma política do laboratório. A especificação documental pode ser revista sem executar DDL, migrações ou código.

Os responsáveis abaixo são sugestões de interlocutores com base nos owners do plano; não se atribuem decisões a pessoas que ainda não as tomaram.

## Registo de decisões

| ID | Decisão e opções | Proposta inicial | Quem valida / momento | Impacto e Issues |
|---|---|---|---|---|
| D01 | Um ou vários perfis por utilizador? Uma ou várias clínicas por conta? | MVP: um perfil e uma clínica ativa para CLINIC, sujeitos a validação; seleção de contexto nunca é livre. PI4-Mobile único com Clínica e Colaborador já está confirmado. | Equipa + cliente, antes de DB-02/API-02 | Identidade, permissões, navegação; DB-01, API-01/02, COL-01, CLI-01. |
| D02 | Texto livre e cadastro: quando criar/associar médico/paciente? Como validar pertença? | Texto livre não cria cadastro; IDs opcionais exigem associação explícita à clínica. Preservar nomes históricos; reconciliação administrativa. | Cliente + Caló/Dinis + Daniel/Dinis, antes de DB-02/API-03 | ClinicPatient e associações contextuais; DB-01/02, API-03, WEB-04, CLI-02. |
| D03 | Aceitação prévia à produção, datas pedidas/aceites, urgências e alterações de prazo? | Produção só após aceitação; data pedida obrigatória, aceites por trabalho, agregado pelo máximo; alteração com motivo; urgência da clínica é pedido sujeito a confirmação. | Cliente + equipa de domínio, antes de API-03/04 | Máquina de estados e formulários; DB-01, API-01/03/04, WEB-04/05, COL-02, CLI-02. |
| D04 | Assumir/iniciar separados? Quem vê trabalhos, executa e reatribui? | Colaborador vê disponíveis sem responsável e próprios; assume e inicia separadamente; só responsável executa; admin atribui. Encaminhamento em AVAILABLE ou na conclusão; sem reatribuir execução ativa. | Cliente + equipa de produção, antes de API-04 | Restrições e matriz de acesso; API-02/04, COL-02/03/04, WEB-05. |
| D05 | Quando congelar endereço? Levantamento, entregas parciais, comprovativo e autorização de entrega? | Snapshot na aceitação; clínica sem conta igual às restantes; sem clínica pode levantar; entrega total após produção; admin regista. | Cliente + responsáveis Web/API, antes de API-03 | OrderDelivery, morada e eventos; DB-01/02, API-03, WEB-04/05, CLI-02. |
| D06 | Cancelar/rejeitar: quem, quando, por trabalho, consequências comerciais e progresso? | Admin rejeita antes de aceitar; cancela antes de concluir, com motivo; clínica pede por nota. Progresso ponderado por etapas, exclui trabalhos cancelados; nenhum ativo → null. | Cliente, antes de API-03/04 | Estados e agregados; DB-01, API-01/03/04, WEB-05. |
| D07 | Reabrir, retrabalho e correções após conclusão? | Fora do MVP; futura criação de trabalho de retrabalho ligado ao original, sem apagar execuções. | Cliente + equipa, antes de ampliar API-04 | Eventual execução por tentativas; API-04, DB-02, COL-02. |
| D08 | Que estados agregados, progresso, mensagens e documentos externos podem ser vistos pela clínica? Pode colaborador publicar? | A clínica não recebe atualizações nem histórico interno das etapas (já confirmado). A projeção de informação externa ainda exige validação; não derivar publicações do histórico interno. | Cliente + equipa, antes de API-01/03/05 | Projeções e privacidade; API-02/05, WEB-04/05, CLI-03/04. |
| D09 | Odontograma: permanente/decídua, arcadas e validação por tipo de trabalho? | A presença do odontograma no formulário clínico está confirmada; representação e validação clínica permanecem abertas. | Cliente e responsável de domínio, antes de DB-02/API-03 | Catálogo FDI e formulários; DB-01/02, API-03, WEB-04, CLI-02. |
| D10 | Notificações persistentes entram PT3? Email/push obrigatório? | Histórico persistente no núcleo; notificações in-app opcionais; email/push posterior. | Equipa + cliente, antes de fechar API-05 | Sem Issue dedicada explícita: negociar critérios de API-05/WEB-05/COL-03/CLI-03, sem inventar Issue nesta tarefa. |
| D11 | Infraestrutura DIESTGV: PostgreSQL, permissões, rede/TLS, armazenamento privado e backups? | Confirmar versão/quotas/credenciais por canal seguro; separar role de migração e runtime; validar restauro; não presumir object storage. | Caló/Dinis + administração DIESTGV, antes de DB-03 | Bloqueia deploy e documentos; DB-03/04, API-02/05/06. |
| D12 | Retenção de dados, ficheiros, auditoria, anonimização e remoção? | Sem hard delete de negócio no MVP; política acordada antes de usar dados reais; snapshots com acesso restrito e backups incluídos na política. | Cliente + instituição/equipa, antes de dados reais | DB-02/04/05, API-05/07. Não é aconselhamento jurídico nem prazo legal presumido. |
| D13 | Janela de idempotência, conflitos e escrita offline? | 7 dias encomendas, 24 h comandos; revisão obrigatória; sem mutações offline; reconciliação manual fora da janela. | Equipa API/Mobile/Web, antes de API-01/04 | API-01/03/04, COL-02/04, CLI-02/04. |
| D14 | Ficheiros: formatos, tamanho, STL e análise de conteúdo? | 25 MiB, PDF/JPG/PNG; STL e visualização 3D posteriores salvo confirmação de essencialidade. Upload privado pela API. | Cliente + infraestrutura + equipa API, antes de API-05 | DB-03, API-05, WEB-05, COL-03, CLI-03. “100 MB” do protótipo não é requisito. |
| D15 | Sessões, expiração, convites, recuperação e transporte Web? | Tokens opacos; Web cookies+CSRF, Mobile Bearer; access 15 min/refresh 7 dias; contas administrativas controladas, sem registo público. Validar recuperação e concorrência/timeout de refresh. | Equipa técnica + cliente para gestão de contas, antes de API-02 | API-01/02, WEB-04, COL-01/02, CLI-02. |
| D16 | Em que estados se pode acrescentar/editar um trabalho, inclusive por clínica, e quando pode o administrador associar clínica ainda ausente? | MVP antes de aceitar é hipótese; não restringir a capacidade de criação clínica já confirmada sem validar o estado permitido. | Cliente, antes de API-03 | API-03/04, WEB-04, CLI-02. |
| D17 | Plataformas de entrega, capacidade e cortes de âmbito? | Um build por plataforma com ambos perfis; confirmar Android/iOS e dispositivo de aceitação; deferir extras sem retirar critérios do plano unilateralmente. | Toda a equipa, antes de COL-01/CLI-01 e revisão semanal | COL-05/CLI-05, WEB-10; mantém datas oficiais. |
| D18 | Materiais/relatórios: catálogo ou seleção de material, e que funcionalidades completas? | A indicação geral dispensa campo livre para **tipo** de material; a proposta anterior `materialText` deve ser revista. Notas técnicas livres não equivalem a tipo de material obrigatório. | Cliente + equipa, antes de ampliar API-03/WEB-05 | DOMAIN-MODEL/API-CONTRACT, API-03, WEB-04/05, CLI-02; relatórios/stock continuam por definir. |
| D19 | Como nasce/é escolhida a encomenda para um trabalho criado pela clínica, sobretudo o primeiro? | Acrescentar a encomenda existente é interpretação provisória, não aprovação. Avaliar encomenda criada previamente por utilizador autorizado ou criação automática sem ação direta da clínica. | Cliente + equipa de domínio, antes de DB-02/API-03 | Cardinalidade e fluxo; DB-01/02, API-01/03, WEB-04, CLI-02. |
| D20 | Qual é o significado, tipo, localização e obrigatoriedade de idade, sexo, cor do dente e odontograma? | Campos no formulário estão confirmados; não presumir data de nascimento, enumeração, intervalo, catálogo de cor nem obrigatoriedade de cada valor. | Cliente + responsável clínico, antes de DB-02/API-03 | Dados clínicos e validação; DB-01/02, API-01/03, WEB-04/05, CLI-01/02. |
| D21 | Qual o âmbito, valor inicial e efeito da revogação das duas permissões de criação por colaborador? | Duas permissões independentes configuráveis pelo administrador estão confirmadas; regra por encomenda/clínica e efeito sobre operações pendentes exigem validação. | Cliente + equipa, antes de API-02/03 | Identidade e autorização; DB-01/02, API-01/02/03, WEB-04/05, COL-01/02. |
| D22 | Código/ID de paciente substitui o nome na entrada e apresentação? É código da clínica, ID interno ou ambos? Como reconciliar A03 e preservar registos anteriores? | Indicação geral pede código/ID; A03 anterior confirmou nome livre. Definir unicidade, âmbito, resolução autorizada e minimização de exposição antes de alterar esquema/contrato. | Cliente + domínio, antes de DB-01/02 e API-01/03 | Patient/Order/Work, WEB-04, CLI-02, API-02/03. |
| D23 | O que significa data da próxima consulta, em que entidade fica, que fuso/dia e relação tem com requestedDueDate/acceptedDueDate? | Indicação geral diz que é obrigatória; não a tratar silenciosamente como prazo de produção nem inferir um do outro. | Cliente + domínio, antes de DB-02/API-03 | Order/Work, WEB-04, CLI-02 e testes. |
| D24 | “Indicar a próxima etapa” significa confirmar a sucessora publicada num fluxo sequencial ou selecionar entre alternativas? Como se declara fim de fluxo? | Tornar o próximo passo explícito no comando, sem exigir responsável; validar contra snapshot do fluxo. Não aprovar ramos/etapas arbitrárias sem decisão. | Cliente + produção + API, antes de API-01/04 | WorkStage/StageExecution, WEB-05, COL-02/03. |
| D25 | Em que momento e recurso se vinculam notas/ficheiros enviados pela clínica na submissão autorizada de trabalho? O que acontece se o upload falhar após criar o trabalho? | Capacidade geral indicada, mas associação, publicação, limites e recuperação dependem de D14/D19 e desenho transacional. Sem expor anexos internos por defeito. | Cliente + API/infraestrutura, antes de API-03/05 | Document/Note/UploadSession, WEB-04/05, CLI-02/03. |
| D26 | Que trabalhos o colaborador vê como próprios ou disponíveis, e que ações ficam na fila administrativa? Que prioridades e contagens são necessárias? | Separar atribuído a mim, disponível para assumir e pendente de aceitação/atribuição administrativa; não assumir acesso a todos os trabalhos. | Cliente + produção, antes de API-02/04 | GET /works, WEB-04/05, COL-02/03, testes de duas clínicas. |

## Decisões bloqueantes por gate

- Para fechar DB-01 e iniciar migrações definitivas: D01, D02, D03, D05, D06, D09, D19, D20, D21, D22, D23, D24, D25 e representação externa de D08.
- Para publicar contrato API-01: D03, D04, D08, D13, D15 e D19–D26.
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
8. WEB-04, CLI-02 e o contrato anterior atribuíam criação direta de encomendas à clínica; A11 revoga essa capacidade, embora o destino do trabalho ainda seja D19. DB-01/02, API-01/02/03, WEB-04/05 e CLI-01/02 precisam de critérios revistos; a permissão individual também afeta COL-01/02. Não modificar Issues remotas nem datas oficiais por esta revisão.
9. A indicação geral de código/ID de paciente entra em tensão com A03 e com `patient.name` obrigatório no ensaio API/BD; D22 exige decisão específica, não substituição silenciosa. A próxima consulta obrigatória é distinta dos prazos propostos até D23. COMPLETE sem sucessor explícito e `materialText` livre são propostas a rever em D24/D18.

## Como registar a aprovação

Para cada D: decisão, alternativa escolhida, responsável pela validação, data, razão, documentos/Issues afetados e versão do contrato. Só mover uma proposta para A após confirmação explícita; conservar o histórico da decisão.

Revisão sugerida em duas sessões:
1. Cliente + domínio: D02–D10, D16, D18–D26.
2. Equipa técnica + infraestrutura: D01, D11–D15, D17 e implementação de D21.

Este documento não solicita criação de projetos, migrações ou alterações GitHub. A aprovação funcional futura também não equivale a autorização automática para publicar ou alterar recursos remotos.

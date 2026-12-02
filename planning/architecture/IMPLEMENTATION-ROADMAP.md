# PI4 — Plano de implementação e rastreabilidade PT3

## Atualização operacional — 2026-12-01

- Consolidação administrativa: Utilizadores e Colaboradores estão ligados ao Django/Neon development; Médicos está implementado e testado em base isolada, aguardando as migrations autorizadas.
- Sprint 4 — Mobile Colaborador: perfil real, trabalhos atribuídos/disponíveis, execução de etapas, assumir/iniciar/pausar/retomar/concluir/encaminhar, histórico autorizado, notificações e documentos. Depende de API persistente de encomendas, trabalhos, atribuições e produção; não iniciar com fixtures na execução normal.
- Sprint 5 — CMS e website público: páginas/secções, serviços, portefólio, materiais, equipa, contactos, media, rascunho, pré-visualização, publicação e SEO. O site público lê exclusivamente conteúdo publicado; dados clínicos, pacientes, encomendas e ficheiros privados ficam fora deste domínio.
- Conceito visual candidato da Sprint 5: “Dental Couture / THE ART OF THE BITE / PRECISION HAS A SHAPE”. É direção criativa, não requisito funcional aprovado nem autorização para iniciar o CMS.

Esta atualização não altera datas, owners ou gates do plano histórico abaixo.

Atualização: 2026-11-16 · Rastreabilidade revista após reunião; datas, responsáveis principais e dependências oficiais preservados.

## Fontes e limites

Base: [plan.json](../phase3/plan.json), [REPORT.md](../phase3/REPORT.md), [MOBILE-AUDIT.md](../phase3/MOBILE-AUDIT.md), protótipo e auditoria técnica da conversa. As 32 Issues são IDs locais propostos, não números/estado GitHub consultados agora. Datas anteriores a 2026-11-05 não comprovam início ou conclusão.

Indicações gerais de 16/11/2026: ver [GENERAL-GUIDANCE-AUDIT.md](GENERAL-GUIDANCE-AUDIT.md). A matriz classifica implementação observada; D22–D26 e D18 impedem transformar exemplos antigos em contratos finais. `PI4-Mobile` não foi encontrado localmente nesta auditoria; o protótipo `PI4-Mobile-Clinica/mobile_colaborador` não representa o build único.

A arquitetura confirmada mantém quatro repositórios: PI4-Web, PI4-API, PI4-Database e PI4-Mobile. Os dez IDs COL/CLI identificam percursos Clínica e Colaborador no mesmo Flutter, não duas aplicações. Todos os cinco membros devem contribuir tecnicamente nos quatro repositórios; os responsáveis principais do Gantt continuam como estão. O feedback de 16/11 substitui os critérios anteriores de criação direta de encomendas pela clínica em REPORT.md/plan.json, sem alterar estes registos históricos ou datas oficiais nesta revisão.

## MVP vertical mínimo

Objetivo: demonstrar persistência e autorização entre PostgreSQL, Express, Web e Flutter, com dados sintéticos.

1. Administrador e dois utilizadores de clínicas distintas iniciam sessão real; colaborador usa o mesmo backend.
2. Admin publica um tipo com pelo menos duas etapas; existe outro tipo com fluxo diferente.
3. Após definir D19, clínica A cria no Flutter um trabalho no contexto de uma encomenda, sem escolher clínica nem criar encomenda diretamente. A hipótese de exigir encomenda pré-existente não está aprovada.
4. Trabalho e encomenda aparecem no portal Web da clínica A e no backoffice, mas não para B; a clínica não recebe atualizações ou histórico interno das etapas.
5. Admin aceita com prazos explícitos e endereço de entrega da clínica; administrativamente também consegue criar para clínica sem aplicação e sem clínica inicialmente.
6. Colaborador assume, inicia, pausa com motivo, retoma, conclui e encaminha. Um segundo colaborador não consegue assumir simultaneamente.
7. Progresso e estado agregado aparecem no backoffice e persistem após reload/reinício; projeção externa para o portal depende de D08.
8. Formulário clínico inclui idade, sexo, cor do dente e odontograma; representação e validação dependem de D20/D09. Odontograma criado coincide em Web/Flutter. Versão nova do tipo não altera trabalho existente.
9. Nota/documento interno não é exposto à clínica; um documento partilhado pode ser descarregado com autorização.
10. Logout/troca de conta e sessão expirada bloqueiam rotas e limpam dados locais.

Primeiro incremento vertical pode parar no ponto 7 para obter feedback mais cedo; isso não conclui o MVP de aceitação acima nem as Issues de documentos. O website institucional simples e conteúdos aprovados seguem numa frente independente para cumprir a entrega PT3.

## Sequência recomendada e gates

| Etapa | Trabalho | Dependências / gate de saída |
|---|---|---|
| 0. Validação | Rever os cinco documentos, fechar decisões bloqueantes e definir exemplos oficiais de estados. | DB-01/API-01; nenhuma migração baseada em comportamento defeituoso. |
| 1. BD local de teste | Traduzir modelo para migrações versionadas e sementes sintéticas; validar imutabilidade, FKs, hierarquia e atomicidade. | DB-02 após modelo validado. Não aplicar em produção antes de DB-03. |
| 2. Infraestrutura | Confirmar PostgreSQL/DIESTGV, permissões, ligação Express, armazenamento privado e restauro. | DB-03/D11. Não inventar credenciais, host, versão ou extensões. |
| 3. Contrato e sessão | OpenAPI, validação de schemas, erros, identidade e autorização por recurso; testar duas clínicas. | API-01/API-02; clientes podem preparar UI com mocks do contrato. |
| 4. Encomenda e trabalho verticais | Catálogos versionados, encomenda por ator autorizado, trabalho clínico com contexto herdado, aceitação/prazos/entrega e leitura autorizada. | API-03, WEB-04 e CLI-02; resolver D19/D20/D21 antes de fixar contrato e testes de replay. |
| 5. Produção vertical | Comandos, atribuição, pausas, encaminhamento, eventos e agregados concorrentes. | API-04, COL-02, WEB-05; um vencedor em claim e rollback de encaminhamento inválido. |
| 6. Conteúdo associado | Anatomia persistente, notas, upload privado e download; projeções por perfil. | API-05, COL-03, CLI-03, WEB-05; acesso cruzado negado. |
| 7. Integração | Contrato + migrações reais; cenários ponta a ponta, rede interrompida e restauro. | API-06, DB-04, WEB-08, COL-04, CLI-04. |
| 8. Entrega | Builds, manuais, evidências, correções bloqueantes e versão única Mobile. | DB-05, API-07, COL-05, CLI-05, WEB-09 e WEB-10. |

A ordem acima é lógica, não altera as datas nem dependências formais de plan.json. Anatomia e novos campos clínicos precisam de representação definida em D09/D20 antes de schema/contrato final; a etapa 6 completa a verificação conjunta e os anexos. Locks/idempotência precisam de desenho em DB-02, mesmo quando comandos só chegam em API-04.

O desenvolvimento de UI com fixtures e os conteúdos institucionais podem avançar em paralelo pela equipa; esta tarefa não delegou trabalho nem criou projetos.

## Preservação do PI4-Web

- Antes de refatorar, capturar referência visual dos ecrãs e registar defeitos existentes. Documentação PT2 tem 17 vistas, mas não cobre todo o produto.
- Separar dados demonstrativos e camada de API sem retirar componentes/ecrãs; manter modo de demonstração claramente identificado e isolado.
- Substituir uma fonte de dados por percurso, evitando misturar parte real e parte inicial estática no mesmo ecrã.
- Corrigir links para usar IDs e selecionar entidades; não preservar o defeito de abrir o registo anterior.
- Testes visuais nas larguras existentes, além de testes de comportamento de criação/execução/consulta.
- Remover seletor arbitrário de perfil apenas do percurso de produção; preservar protótipo como referência.
- Portal permanece no Web mesmo com interface Clínica Flutter. Institucional é público e separado das rotas autenticadas.
- No portal, retirar exposição de atualizações/histórico interno das etapas e rever indicadores e notificações pela projeção D08. Criar trabalho no contexto da encomenda, com clínica herdada; formulário clínico mostra os quatro campos confirmados.
- Versões de API e migrações evoluem com compatibilidade; rollback de interface não desfaz nem apaga transações já confirmadas.
- Sem migração automática dos dados fictícios para produção.

## Correspondência integral com as 32 Issues

Colunas ID/título/datas/owners/dependências reproduzem o plano local; a última coluna é proposta de ligação à especificação, não alteração dos critérios.

| ID | Repositório | Título no plano | Intervalo oficial | Responsáveis | Dependências oficiais | Aplicação desta especificação |
|---|---|---|---|---|---|---|
| WEB-01 | PI4-Web | Inventariar e validar conteúdos e nomenclatura | 2026-10-26 → 2026-11-08 | Ana / Caló | — | Nomenclatura de DOMAIN-MODEL; distinguir encomenda/trabalho/etapa e pedido/prazo aceite. |
| WEB-02 | PI4-Web | Preparar conteúdos finais e recursos institucionais | 2026-11-09 → 2026-11-15 | Ana / Caló | WEB-01 | Conteúdos institucionais; validar contactos/morada sem os confundir com snapshots de entrega. |
| DB-01 | PI4-Database | Validar modelo relacional do domínio | 2026-10-26 → 2026-11-06 | Caló / Dinis | — | Rever herança de clínica, capacidades independentes e localização de idade/sexo/cor/anatomia; resolver D19–D21 sem supor criação clínica direta de encomendas. |
| DB-02 | PI4-Database | Implementar migrações e dados sintéticos | 2026-11-07 → 2026-11-12 | Caló / Dinis | DB-01 | Após validação do modelo: integridade da associação trabalho→encomenda/clínica, permissões por colaborador e dados clínicos; versões, snapshots e idempotência. |
| DB-03 | PI4-Database | Validar instalação PostgreSQL no DIESTGV | 2026-11-13 → 2026-11-15 | Caló / Dinis | DB-02 | D11: versão, rede, TLS, migração/runtime, armazenamento e restauro no DIESTGV. |
| API-01 | PI4-API | Definir contrato da API e erros | 2026-11-07 → 2026-11-12 | Daniel / Dinis | DB-01 | OpenAPI após D19/D20/D21: clínica só cria trabalhos, permissões independentes, projeção sem histórico interno; schemas e erros ainda propostos. |
| API-02 | PI4-API | Implementar sessões e autorização do domínio | 2026-11-16 → 2026-11-22 | Daniel / Dinis | API-01, DB-03 | Sessão real, D01/D15, permissões independentes por colaborador, revogação e testes de isolamento de recursos. |
| API-03 | PI4-API | Implementar cadastros, encomendas e tipos de trabalho | 2026-11-23 → 2026-11-29 | Daniel / Dinis | API-02 | Criar encomenda por ator autorizado e trabalho clínico com clínica herdada; validar D19/D20/D21, catálogo, atomicidade, prazos e entrega. |
| API-04 | PI4-API | Implementar execução de etapas e histórico | 2026-11-30 → 2026-12-05 | Daniel / Dinis | API-03 | Comandos CLAIM/START/PAUSE/RESUME/COMPLETE/FORWARD, locks e agregados; C03–C06/C10. |
| API-05 | PI4-API | Implementar documentos e validar contrato completo | 2026-12-06 → 2026-12-10 | Daniel / Dinis | API-04 | Documentos privados, notas e projeções; testes de ausência de atualizações/histórico interno de etapas na clínica, além de D08/D10/D14. |
| WEB-03 | PI4-Web | Preparar estrutura web e camada de dados | 2026-11-02 → 2026-11-15 | Daniel / Silva | — | Preservar protótipo, separar dados/componentes, estados de loading/erro/vazio; fixtures isoladas. |
| WEB-04 | PI4-Web | Ligar backoffice e portal web da clínica à API | 2026-11-30 → 2026-12-06 | Daniel / Silva | WEB-03, API-03 | Backoffice: contexto fixo ao criar trabalho e configuração das duas permissões; portal: criar trabalho, sem criação direta de encomenda; formulário clínico com os quatro campos. |
| WEB-05 | PI4-Web | Integrar execução, documentos e validar backoffice | 2026-12-11 → 2026-12-20 | Daniel / Silva | WEB-04, API-05 | Execução e documentos; retirar atualizações/histórico interno de etapas do portal, validar projeção D08 e odontograma persistente. |
| COL-01 | PI4-Mobile | Preparar aplicação Flutter única, autenticação comum e navegação por perfil | 2026-11-02 → 2026-11-15 | Todos | — | Flutter único com Clínica e Colaborador; navegação por sessão e permissões individuais, sem selecionar perfil livremente. |
| COL-02 | PI4-Mobile | Integrar sessão comum e operações do colaborador | 2026-12-06 → 2026-12-13 | Todos | COL-01, API-04 | Integrar comandos e verificar permissões independentes de criação quando o colaborador usa essa função; C03/C10. |
| COL-03 | PI4-Mobile | Validar perfil colaborador e documentos na aplicação única | 2026-12-14 → 2026-12-20 | Todos | COL-02, API-05 | Dispositivo: assumir/encaminhar, documentos autorizados e bloqueio após expiração. |
| CLI-01 | PI4-Mobile | Preparar módulo clínica na aplicação Flutter única | 2026-11-02 → 2026-11-15 | Todos | — | Mesmo Flutter: preparar criação de trabalho com idade, sexo, cor e odontograma; não criar segunda aplicação nem formulário de encomenda clínica. |
| CLI-02 | PI4-Mobile | Integrar criação e consulta de encomendas pela clínica | 2026-11-30 → 2026-12-10 | Todos | CLI-01, COL-01, API-03 | Critério anterior de criação direta de encomendas fica ultrapassado: criar trabalho com clínica herdada; consulta autorizada, replay e D19/D20. |
| CLI-03 | PI4-Mobile | Integrar documentos e validar perfil clínica | 2026-12-11 → 2026-12-20 | Todos | CLI-02, API-05 | Documentos clínicos e troca de conta sem cache cruzada; mesma aplicação de COL. |
| WEB-06 | PI4-Web | Construir webpage institucional responsiva | 2026-11-16 → 2026-12-06 | Todos | WEB-02 | Website institucional público separado de áreas autenticadas; sem dependência de dados clínicos. |
| WEB-07 | PI4-Web | Validar acessibilidade e publicação institucional | 2026-12-07 → 2026-12-20 | Todos | WEB-06 | Acessibilidade, contactos, responsive e instruções de publicação; nenhum deploy nesta tarefa. |
| API-06 | PI4-API | Validar integração API e base de dados | 2026-12-15 → 2026-12-20 | Todos | API-05, DB-03 | Contratos contra BD real; dois utilizadores concorrentes; replay e rollback. |
| DB-04 | PI4-Database | Verificar integridade e restauro na integração | 2026-12-15 → 2026-12-20 | Todos | DB-03, API-05 | Integridade, índices justificados, backup/restauro e reconciliação de metadados de ficheiros. |
| WEB-08 | PI4-Web | Executar cenário integrado de backoffice | 2026-12-21 → 2026-12-27 | Todos | WEB-05, WEB-07, API-06, DB-04 | Cenário completo: criação, aceitação, produção e consulta; mesmos dados após reload. |
| COL-04 | PI4-Mobile | Validar sincronização do colaborador com API e web | 2026-12-21 → 2026-12-27 | Todos | COL-03, API-06, DB-04 | Concorrência/rede/sessão; alteração móvel visível em Web/portal conforme projeção. |
| CLI-04 | PI4-Mobile | Validar encomenda da clínica entre móvel, portal web e laboratório | 2026-12-21 → 2026-12-27 | Todos | CLI-03, API-06, DB-04 | Trabalho criado pela clínica aparece no portal e backoffice na encomenda autorizada; duas clínicas, histórico interno e documento interno inacessíveis. |
| DB-05 | PI4-Database | Fechar pacote de entrega da base de dados | 2026-12-28 → 2026-12-30 | Todos | DB-04, WEB-08, COL-04, CLI-04 | Pacote de migrações/diagrama/restauro sem segredos; dados exclusivamente sintéticos. |
| API-07 | PI4-API | Fechar entrega e documentação da API | 2026-12-28 → 2026-12-30 | Todos | API-06, WEB-08, COL-04, CLI-04 | OpenAPI final, erros, configuração e regressão; não confundir este Markdown com entrega final. |
| COL-05 | PI4-Mobile | Preparar build único de entrega móvel | 2026-12-28 → 2026-12-30 | Todos | COL-04 | Um artefacto por plataforma; os dois perfis na mesma versão candidata. |
| CLI-05 | PI4-Mobile | Fechar documentação e aceitação clínica do build único | 2026-12-28 → 2026-12-30 | Todos | CLI-04 | Manual e aceitação clínica da mesma versão de COL-05, sem dependência circular nova. |
| WEB-09 | PI4-Web | Preparar pacote final web | 2026-12-28 → 2026-12-30 | Todos | WEB-08 | Build/manuais/evidências das três áreas Web; protótipo preservado como referência. |
| WEB-10 | PI4-Web | Consolidar entrega PT3 e submissão Moodle | 2026-12-31 → 2027-01-03 | Todos | DB-05, API-07, COL-05, CLI-05, WEB-09 | Consolidar quatro repositórios, relatório e comprovativo; responsável por submissão a confirmar. |

Contagem conferida: 10 WEB + 7 API + 5 DB + 5 COL + 5 CLI = 32. Todos COL/CLI têm repo PI4-Mobile. Mantêm-se IDs, responsáveis, datas e dependências.

### Atividades do Gantt afetadas pelo feedback

| Atividade oficial | Revisão dos critérios, sem alterar intervalo ou responsáveis principais |
|---|---|
| 3.2 — Base de dados | DB-01/02: herança da clínica, duas permissões independentes, idade/sexo/cor/anatomia após D19–D21. |
| 3.3 — API | API-01/02/03/05: contrato de criação de trabalho clínico, autorização individual e projeção sem histórico interno de etapas. |
| 3.4 — Web | WEB-04/05: criação contextual de trabalho, gestão de permissões e portal sem histórico interno. |
| 3.5 — App móvel | COL-01/02 e CLI-01/02/03: um único PI4-Mobile com dois perfis, criação clínica de trabalho e formulário com quatro campos; CLI-03 revê a projeção clínica. |
| 3.7 — Integração | API-06, DB-04, WEB-08, COL-04 e CLI-04: testar herança, permissões e isolamento dos eventos internos entre Web, API, base de dados e Mobile. |
| 3.8 — Entrega | DB-05, API-07, WEB-09/10 e COL-05/CLI-05: atualizar evidências e manual do build móvel único para os dois perfis. |

Participação técnica transversal dos cinco membros nos quatro repositórios é requisito de colaboração. A coluna «Responsáveis» da tabela e o Gantt continuam a indicar os responsáveis principais; participação não transfere ownership nem altera calendário.

### Aplicação das sete indicações gerais às Issues existentes

| Indicação | Issues e atividade afetadas | Verificação/critério a acrescentar após decisão |
|---|---|---|
| G01 — notas e ficheiros na submissão clínica | API-03/05, WEB-04/05, CLI-02/03, DB-02; 3.2–3.5 | Associar ao trabalho autorizado e testar upload falhado/repetido, isolamento e privacidade (D25/D14/D19). |
| G02 — material sem campo livre próprio | WEB-04, CLI-02, API-01/03; 3.3–3.5 | Rever `materialText` e formulários; não eliminar notas técnicas livres por engano (D18). |
| G03 — paciente por código/ID | DB-01/02, API-01/02/03, WEB-04, CLI-02; 3.2–3.5 | Resolver A03 versus código, âmbito de unicidade e apresentação mínima; testar duas clínicas (D22/D02). |
| G04 — próxima consulta e tipo obrigatórios | DB-01/02, API-01/03, WEB-04, CLI-01/02; 3.2–3.5 | Validar ambos, mantendo consulta distinta de prazo pedido/aceite (D23/D03). |
| G05/G06 — próxima etapa explícita, responsável opcional | DB-01/02, API-01/04, WEB-05, COL-02/03; 3.2/3.3/3.4/3.5 | Comando rejeita sucessor inválido/omitido e aceita sucessor sem atribuição; terminar fluxo sem concluir etapas por salto (D24). |
| G07 — filas de execução/acompanhamento | API-02/04, WEB-04/05, COL-01/02/03, API-06, WEB-08, COL-04; 3.3–3.5 e 3.7 | Separar atribuído a mim, disponível para assumir e pendente de ação administrativa, com contagens autorizadas e testes de acesso (D26/D04). |

Ordem sugerida: decisões D22–D26 → schema/contrato e testes sintéticos → criação clínica com dados/notas/ficheiros → conclusão e filas → integração React/Flutter e testes de privacidade/replay. Isto não muda intervalos, dependências nem responsáveis oficiais.

## Calendário oficial e urgências

- DB-01 tem término oficial em 2026-11-06; o modelo ainda precisa das validações documentadas. Esta revisão não redefine a data.
- Base de dados/DIESTGV: até 2026-11-15.
- API: até 2026-12-10.
- Web/Mobile/institucional: até 2026-12-20.
- Integração: 2026-12-15 a 2026-12-27.
- Pacotes: 2026-12-28 a 2026-12-30.
- Consolidação: 2026-12-31 a 2027-01-03; meta interna de demonstração/checklist até 2027-01-02.
- Entrega Moodle: 2027-01-03 às 23:55 Europe/Lisbon. Responsável pela submissão/comprovativo por confirmar.

Recomenda-se antecipar ensaios de contrato/concorrência enquanto cada incremento é desenvolvido, sem esperar por 15/12. Isto complementa o plano; não declara Issues antecipadamente concluídas.

## Dependências técnicas a confirmar

- Versões suportadas de Node/Express/PostgreSQL e política de atualização; não reutilizar automaticamente dependências do scaffold Figma como backend.
- Acesso ao DIESTGV, firewall/TLS, roles distintos de migração/runtime, limites de ligações e pool de conexões.
- Armazenamento privado, quotas e estratégia de backup conjunto de metadados/binários.
- Segredos por ambiente, sem valores no código/documentação; provisionamento de contas de demonstração sintéticas.
- Contrato OpenAPI e validação de entrada/saída; fixtures alinhadas, não esquemas independentes Web/Mobile.
- Ambiente de integração e CI com base de teste; nenhuma alteração dessas configurações foi executada aqui.
- Dispositivo/plataforma móvel alvo e distribuição de teste; build único por plataforma.
- Layout Web existente: CSS extenso com sobreposições, sem testes automatizados de aplicação identificados no package.json.
- Infraestrutura de envio de email apenas se recuperação/convites forem incluídos; não fingir envio.

## Riscos e mitigação

| Risco | Mitigação proposta |
|---|---|
| Confundir protótipo com regras aprovadas | Classificação A/B/C, decisões D e testes de domínio. |
| Prazo DB-01 muito próximo sem política fechada | Sessão curta de validação das decisões bloqueantes; registar desvios em vez de impor regras. |
| Bloqueio de infraestrutura DIESTGV | Confirmar D11 cedo; testes em BD isolada não substituem validação no servidor. |
| Mistura de dados reais/fictícios no Web | Adaptador de dados por ambiente/percurso e fixtures identificadas. |
| Duas fontes de regra em Web/Flutter | API autoritativa e mesmos contratos; UI apenas valida para usabilidade. |
| Concorrência, rede e reenvio | Transação, locks, revisão e idempotência; ensaios com duas sessões. |
| Exposição entre clínicas | Projeções no servidor e testes de todos os recursos, incluindo ficheiros e contagens. |
| Ficheiros órfãos ou backup incompleto | Sessões de upload, estados, limpeza e teste de restauro com binários. |
| Crescimento de âmbito | Decidir cortes com equipa/cliente; manter critérios essenciais e rastreabilidade. |
| Integração perto do período festivo | Incrementos verticais cedo; congelar contrato antes da fase de consolidação. |

## Funcionalidades candidatas a segunda fase

- Visualização STL/3D, uploads grandes e carregamento multipart direto.
- Notificações push/email e notificações persistentes se D10 não as tornar obrigatórias.
- Escrita offline, resolução automática de conflitos e sincronização em tempo real; MVP recarrega após comando/navegação.
- Relatórios avançados, stock e catálogo de materiais completo.
- Reabertura/retrabalho, workflows paralelos/condicionais, pesos por duração e alterações de trabalhos em produção.
- Entregas parciais, comprovativos complexos, múltiplas moradas e integrações de transporte.
- Contas multi-clínica/multi-perfil e reconciliação automática de cadastros.

Não adiar autenticação, isolamento, persistência, idempotência, integridade, snapshot de fluxo, comandos mínimos e limpeza de sessão. Documentos básicos estão em API-05/COL-03/CLI-03 e website em WEB-06/07; adiá-los exige alteração de âmbito aprovada, mesmo que sejam P1 no plano. Prioridade P1 não significa dispensável.

## Critérios de pronto para integração/entrega

- Migrações reproduzíveis numa base vazia e restauro testado.
- Testes de contrato com PostgreSQL real de teste; rollback comprovado com falha no segundo trabalho.
- Acesso cruzado negado em GET/PATCH/comandos/uploads/downloads, com IDs conhecidos de outra clínica.
- Duas requisições claim concorrentes → um responsável/evento; replay → mesma resposta; mesma chave/payload diferente → conflito.
- Nova versão de tipo não altera snapshot antigo; nenhuma etapa é concluída por salto.
- Mesmo pedido criado no Flutter aparece no Web e portal após recarregar.
- Erros preservam formulário e chave pendente; cliente não simula sucesso quando servidor falha.
- Dados sintéticos, manuais e evidências identificam a mesma versão candidata; ambos os perfis no mesmo build.
- Ecrãs anteriores preservados ou alterações intencionais documentadas; defeitos herdados não são baseline de negócio.
- Documentação final/API OpenAPI corresponde ao código efetivamente entregue, não apenas ao desenho inicial.

## Lacunas de planeamento a tratar sem alterar as 32 Issues agora

Entrega e notas não têm Issues autónomas; propõe-se explicitar a cobertura em API-03/API-05 e Web, sem inventar IDs. Notificações persistentes, materiais e relatórios dependem de D10/D18. O desenho de segurança/idempotência é transversal a DB-02/API-01/02/03/04; não deve ficar só para testes de integração.

Os cinco documentos são insumos de DB-01/API-01, não fecho automático dessas Issues. Nenhum estado remoto foi modificado.

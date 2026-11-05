# PI4 — proposta da Fase 3 — Produção

Preparado em 04/11/2026. Proposta para aprovação; nenhuma alteração no GitHub executada. Datas de início anteriores a hoje são a referência oficial, não prova de trabalho concluído. Todas as Issues começam em Todo e sem assignee.

## Evidência e limites

O repositório local contém React 19, Vite 8 e Tailwind 4. src/App.tsx concentra modelos de clínicas, médicos, pacientes, encomendas, trabalhos, tipos, etapas, histórico e documentos, interfaces de backoffice/portal e simulação móvel. Usa estado React e dados de demonstração; login e recuperação são simulados. Não foi encontrada integração fetch nem persistência local. Os ecrãs não provam implementação de produção. Não foram inspecionados fontes dos outros quatro repositórios; PostgreSQL, Node/Express e Flutter são indicações da auditoria, a confirmar com a equipa. Materiais, relatórios, notificações persistentes, criação de pedidos na app clínica e portal web adicional precisam de confirmação de âmbito; não são assumidos como compromissos novos.

A auditoria PI4-audit-20261104-123646.json confirma zero Issues e zero Milestones nos cinco repositórios àquela data, mas hasQueryFailures=true: falharam project.metadata, project.fields, project.items e organization.members. A consulta local adicional fornecida pelo utilizador confirma 19 campos e totalCount=0. Não se associam nomes da equipa a contas da auditoria ou a nomes fictícios do protótipo.

## Milestones e cronograma oficial

Uma Milestone por atividade e repositório participante: 8 atividades, 17 Milestones locais aos repositórios. Início na descrição; vencimento no último dia às 23:55 Europe/Lisbon. Todos os vencimentos ocorrem no horário de inverno (UTC). A entrega Moodle é 03/01/2027 às 23:55. Não criar uma Milestone global fictícia nem campos duplicados.

| Atividade | Milestone | Responsáveis oficiais | Início | Fim | Repositórios |
|---|---|---|---|---|---|
| 3.1 | PT3 3.1 — Criação dos conteúdos | Ana / Caló | 2026-10-26 | 2026-11-15 | PI4-Web |
| 3.2 | PT3 3.2 — Implementação da base de dados (servidor DIESTGV) | Caló / Dinis | 2026-10-26 | 2026-11-15 | PI4-Database |
| 3.3 | PT3 3.3 — Desenvolvimento da API (backend) | Daniel / Dinis | 2026-10-26 | 2026-12-10 | PI4-API |
| 3.4 | PT3 3.4 — Desenvolvimento do backoffice (web) | Daniel / Silva | 2026-11-02 | 2026-12-20 | PI4-Web |
| 3.5 | PT3 3.5 — Desenvolvimento da app móvel | Todos | 2026-11-02 | 2026-12-20 | PI4-Mobile-Clinica, PI4-Mobile-Colaborador |
| 3.6 | PT3 3.6 — Desenvolvimento da webpage institucional | Todos | 2026-11-16 | 2026-12-20 | PI4-Web |
| 3.7 | PT3 3.7 — Integração dos módulos | Todos | 2026-12-15 | 2026-12-27 | PI4-API, PI4-Database, PI4-Mobile-Clinica, PI4-Mobile-Colaborador, PI4-Web |
| 3.8 | PT3 3.8 — Ajustes e preparação da entrega | Todos | 2026-12-28 | 2027-01-03 | PI4-API, PI4-Database, PI4-Mobile-Clinica, PI4-Mobile-Colaborador, PI4-Web |

## Issues propostas

P0 = bloqueia o percurso essencial ou a entrega; P1 = necessário à entrega após a base funcional. Não são opções presumidas do campo Priority. Dependências são término–início e ligam as Issues pelos IDs abaixo; arranque de UI com fixtures permite trabalho paralelo antes da API. A integração inicia em 15/12 com API/BD e integra os clientes após 20/12. Critérios de aceitação são propostas técnicas inferidas do protótipo, sujeitas a validação funcional.

### PI4-Web

| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |
|---|---|---|---|---|---|---|
| WEB-01 | 3.1 | Inventariar e validar conteúdos e nomenclatura | P1 | 2026-10-26 | 2026-11-08 |  |
| WEB-02 | 3.1 | Preparar conteúdos finais e recursos institucionais | P1 | 2026-11-09 | 2026-11-15 | WEB-01 |
| WEB-03 | 3.4 | Preparar estrutura web e camada de dados | P0 | 2026-11-02 | 2026-11-15 |  |
| WEB-04 | 3.4 | Ligar backoffice à API de sessões e encomendas | P0 | 2026-11-30 | 2026-12-06 | WEB-03, API-03 |
| WEB-05 | 3.4 | Integrar execução, documentos e validar backoffice | P0 | 2026-12-11 | 2026-12-20 | WEB-04, API-05 |
| WEB-06 | 3.6 | Construir webpage institucional responsiva | P1 | 2026-11-16 | 2026-12-06 | WEB-02 |
| WEB-07 | 3.6 | Validar acessibilidade e publicação institucional | P1 | 2026-12-07 | 2026-12-20 | WEB-06 |
| WEB-08 | 3.7 | Executar cenário integrado de backoffice | P0 | 2026-12-21 | 2026-12-27 | WEB-05, WEB-07, API-06, DB-04 |
| WEB-09 | 3.8 | Preparar pacote final web | P0 | 2026-12-28 | 2026-12-30 | WEB-08 |
| WEB-10 | 3.8 | Consolidar entrega PT3 e submissão Moodle | P0 | 2026-12-31 | 2027-01-03 | DB-05, API-07, COL-05, CLI-05, WEB-09 |

**WEB-01** — Inventário de páginas, textos e imagens revisto por Ana / Caló; Termos encomenda, trabalho, etapa e clínica uniformizados; Origem e autorização de uso das imagens registadas.

**WEB-02** — Textos e imagens finais versionados; Contactos e serviços validados com o laboratório; Textos alternativos e formatos de imagem preparados.

**WEB-03** — Componentes e camada de acesso separados do protótipo; Estados de loading, vazio e erro definidos; Build de produção reproduzível e fixtures identificadas como teste.

**WEB-04** — Login e logout usam sessão real; Cadastros e encomendas persistem após recarregar; Erros de autorização e validação apresentados sem perder dados do formulário.

**WEB-05** — Fluxo completo de etapas e histórico usa API; Documentos respeitam visibilidade; Testes dos percursos principais e revisão de teclado e ecrãs pequenos concluídos.

**WEB-06** — Conteúdos aprovados publicados na implementação; Serviços e contactos acessíveis em telemóvel e desktop; Página pública separada da navegação autenticada.

**WEB-07** — Teclado, contraste, títulos e textos alternativos revistos; Ligações e contactos verificados; Build e instruções de publicação documentados sem alterar alojamento nesta preparação.

**WEB-08** — Encomenda com vários trabalhos percorre todas as etapas; Dados coincidem após recarregar e noutros clientes; Evidências e defeitos de integração registados.

**WEB-09** — Defeitos bloqueantes resolvidos; Build limpo e percursos principais verificados; Manual e evidências do backoffice e webpage preparados.

**WEB-10** — Pacotes dos cinco repositórios e relatório verificados; Demonstração e checklist final concluídas até 02/01 como meta interna; Submissão Moodle até 03/01/2027 às 23:55 Europe/Lisbon e comprovativo guardado pelo responsável a confirmar.


### PI4-API

| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |
|---|---|---|---|---|---|---|
| API-01 | 3.3 | Definir contrato da API e erros | P0 | 2026-11-07 | 2026-11-12 | DB-01 |
| API-02 | 3.3 | Implementar sessões e autorização do domínio | P0 | 2026-11-16 | 2026-11-22 | API-01, DB-03 |
| API-03 | 3.3 | Implementar cadastros, encomendas e tipos de trabalho | P0 | 2026-11-23 | 2026-11-29 | API-02 |
| API-04 | 3.3 | Implementar execução de etapas e histórico | P0 | 2026-11-30 | 2026-12-05 | API-03 |
| API-05 | 3.3 | Implementar documentos e validar contrato completo | P1 | 2026-12-06 | 2026-12-10 | API-04 |
| API-06 | 3.7 | Validar integração API e base de dados | P0 | 2026-12-15 | 2026-12-20 | API-05, DB-03 |
| API-07 | 3.8 | Fechar entrega e documentação da API | P0 | 2026-12-28 | 2026-12-30 | API-06, WEB-08, COL-04, CLI-04 |

**API-01** — Contrato OpenAPI cobre entidades e fluxos do protótipo; Paginação, validação, estados e erros definidos; Exemplos permitem desenvolvimento dos clientes com mocks.

**API-02** — Sessão real substitui seleção de perfil demonstrativa; Testes validam isolamento entre clínicas e restrições de colaboradores; Médicos não recebem acesso autónomo sem decisão de âmbito.

**API-03** — CRUD validado e persistente; Encomenda aceita com prazo e múltiplos trabalhos; Tipo já utilizado preserva histórico das etapas.

**API-04** — Iniciar, pausar com motivo, retomar e concluir respeitam transições; Concorrência não duplica transições; Histórico regista ator e instante e atualiza estado agregado da encomenda.

**API-05** — Upload e download validam formato e acesso; Documentos internos não são expostos à clínica; Testes de contrato e guia de execução passam com base de teste.

**API-06** — Ambiente de integração reproduzível; Testes de contrato executados sobre migrações reais; Persistência e concorrência verificadas com dados sintéticos.

**API-07** — Defeitos bloqueantes resolvidos e regressão passa; Contrato e guia de execução atualizados; Versão de entrega identificada com dependências e variáveis documentadas sem valores secretos.


### PI4-Database

| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |
|---|---|---|---|---|---|---|
| DB-01 | 3.2 | Validar modelo relacional do domínio | P0 | 2026-10-26 | 2026-11-06 |  |
| DB-02 | 3.2 | Implementar migrações e dados sintéticos | P0 | 2026-11-07 | 2026-11-12 | DB-01 |
| DB-03 | 3.2 | Validar instalação PostgreSQL no DIESTGV | P0 | 2026-11-13 | 2026-11-15 | DB-02 |
| DB-04 | 3.7 | Verificar integridade e restauro na integração | P0 | 2026-12-15 | 2026-12-20 | DB-03, API-05 |
| DB-05 | 3.8 | Fechar pacote de entrega da base de dados | P0 | 2026-12-28 | 2026-12-30 | DB-04, WEB-08, COL-04, CLI-04 |

**DB-01** — Modelo cobre clínicas, médicos, pacientes, encomendas, trabalhos, tipos, etapas, execuções e documentos; Relações e estados revistos com API; Regras de histórico e visibilidade documentadas.

**DB-02** — Migrações executáveis numa base vazia; Chaves e restrições impedem referências inválidas; Dados de teste sintéticos cobrem vários trabalhos por encomenda.

**DB-03** — Migrações verificadas no servidor disponibilizado; Conectividade da API comprovada sem segredos no repositório; Procedimento de backup e restauro testado e documentado.

**DB-04** — Ciclo completo mantém integridade referencial; Consultas principais avaliadas e índices justificados; Backup restaurado em base de teste com contagens verificadas.

**DB-05** — Defeitos bloqueantes de dados resolvidos; Migrações, diagrama e restauro documentados; Pacote testado sem dados pessoais reais nem credenciais.


### PI4-Mobile-Colaborador

| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |
|---|---|---|---|---|---|---|
| COL-01 | 3.5 | Preparar aplicação Flutter e navegação do colaborador | P0 | 2026-11-02 | 2026-11-15 |  |
| COL-02 | 3.5 | Integrar sessão, trabalhos e execução de etapas | P0 | 2026-12-06 | 2026-12-13 | COL-01, API-04 |
| COL-03 | 3.5 | Validar app colaborador em dispositivo | P1 | 2026-12-14 | 2026-12-20 | COL-02, API-05 |
| COL-04 | 3.7 | Validar sincronização colaborador e backoffice | P0 | 2026-12-21 | 2026-12-27 | COL-03, API-06, DB-04 |
| COL-05 | 3.8 | Preparar build final do colaborador | P0 | 2026-12-28 | 2026-12-30 | COL-04 |

**COL-01** — Build reproduzível no alvo a confirmar; Lista, detalhe e execução refletem o protótipo; Estados de carregamento, vazio e falha disponíveis com fixtures.

**COL-02** — Lista e detalhe obtêm dados reais; Pausa exige motivo e conclusão atualiza histórico; Falha de rede não comunica sucesso nem duplica operação.

**COL-03** — Percurso iniciar, pausar, retomar e concluir testado; Sessão expirada e acesso negado tratados; Artefacto instalável e instruções de teste disponíveis.

**COL-04** — Ação móvel reflete-se no backoffice; Conflito entre dois operadores tratado; Rede interrompida e sessão expirada cobertas no cenário integrado.

**COL-05** — Defeitos bloqueantes resolvidos; Build final instalado e testado; Manual e evidências anexáveis à entrega preparados.


### PI4-Mobile-Clinica

| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |
|---|---|---|---|---|---|---|
| CLI-01 | 3.5 | Preparar aplicação Flutter para clínicas | P0 | 2026-11-02 | 2026-11-15 |  |
| CLI-02 | 3.5 | Integrar sessão e consulta de encomendas da clínica | P0 | 2026-11-30 | 2026-12-10 | CLI-01, API-03 |
| CLI-03 | 3.5 | Integrar documentos e validar app clínica | P1 | 2026-12-11 | 2026-12-20 | CLI-02, API-05 |
| CLI-04 | 3.7 | Validar percurso integrado da clínica | P0 | 2026-12-21 | 2026-12-27 | CLI-03, API-06, DB-04 |
| CLI-05 | 3.8 | Preparar build final da clínica | P0 | 2026-12-28 | 2026-12-30 | CLI-04 |

**CLI-01** — Navegação cobre encomendas, trabalhos e documentos da clínica; Estados vazio e erro definidos; Build reproduzível no alvo a confirmar.

**CLI-02** — Sessão associa utilizador à clínica; Lista e detalhe exibem apenas os seus pedidos; Testes de acesso cruzado entre clínicas falham como esperado.

**CLI-03** — Só documentos destinados à clínica ficam acessíveis; Erros de rede e sessão tratáveis; Build instalável e percurso principal verificados em dispositivo.

**CLI-04** — Atualização do laboratório visível à clínica correta; Documentos internos continuam inacessíveis; Cenário com duas clínicas e evidências registado.

**CLI-05** — Defeitos bloqueantes resolvidos; Build final instalado e testado; Manual e evidências anexáveis à entrega preparados.

## Campos do Project

| Campos existentes | Tratamento proposto |
|---|---|
| Title, Repository, Milestone | Derivados das Issues; Milestone atribuída pela API de Issues |
| Assignees | Vazio; usernames não confirmados |
| Status | Todo em itens novos; opção confirmada f75ad846; nunca repor estado de itens existentes |
| Start date, Target date | Datas propostas por Issue; confirmar tipo DATE por consulta antes de executar |
| Priority | Opções desconhecidas: não escrever. P0/P1 ficam no corpo da Issue até mapeamento confirmado |
| Size | XS/S/M/L/XL confirmados, mas sem estimativa da equipa: não preencher |
| Estimate, Iteration | Não preencher sem unidade, estimativas e ciclos confirmados |
| Labels | Preservar; não criar etiquetas só para repetir atividade ou prioridade |
| Linked pull requests, Reviewers, Parent issue, Sub-issues progress, Created, Updated, Closed | Preservar campos nativos e valores automáticos; não fabricar hierarquias |

Atividade e responsáveis oficiais constam da Milestone e do corpo. Dependências ficam no corpo como links, sem criar campo Dependencies ou relações nativas de bloqueio nesta proposta. Nenhum campo/opção é criado, renomeado ou removido. O script volta a consultar IDs, tipos e opções reais; não reutiliza IDs presumidos.

## Decisões pendentes e riscos de calendário

- Aprovar decomposição, prioridades e datas internas; confirmar progresso real desde 26/10 e capacidade da equipa antes de assumir que a meta de 15/11 é viável.
- Confirmar opções de Priority e eventual mapeamento P0/P1. Sem isso o script deixa Priority intacto; confirmar estimativas e ciclos antes de preencher Size/Estimate/Iteration.
- Confirmar usernames de Ana, Caló, Dinis, Daniel e Silva, divisão de Todos e responsável pela submissão Moodle. Este script nunca atribui utilizadores, mesmo após confirmação; a atribuição será uma ação separada aprovada.
- Validar âmbito com o laboratório: modelo de documentos, estados/transições, necessidade de notificações, relatórios, materiais, portal web e criação de encomendas no móvel. As interfaces PT2 são evidência de intenção, não requisitos aprovados completos.
- Confirmar acesso já disponibilizado ao DIESTGV, tecnologia real dos outros repositórios, plataformas móveis de entrega e alojamento da webpage. As Issues de implementação futura não autorizam alterações atuais de autenticação, permissões ou segurança.
- Confirmar que conteúdos e webpage ficam em PI4-Web; dependências API/BD são o caminho crítico. Existe pouca margem entre 20/12 e 27/12; reservar disponibilidade da equipa no período festivo.

## Execução, validação e referências

Consultar README.md nesta pasta para comandos, garantias, limitações e testes. plan.json é a fonte dos títulos, datas, corpos e dependências. O gerador local scripts/New-PI4Phase3Plan.ps1 permite reproduzir este relatório e o plano; não o executar depois de editar manualmente o JSON sem reconciliar essas alterações.

Referências técnicas verificadas: [Milestones REST](https://docs.github.com/en/rest/issues/milestones), [Issues REST](https://docs.github.com/en/rest/issues/issues), [Projects GraphQL](https://docs.github.com/en/graphql/reference/projects). A ajuda local do GitHub CLI 2.103.3 foi consultada. Nenhum endpoint de escrita foi executado contra GitHub nesta preparação.
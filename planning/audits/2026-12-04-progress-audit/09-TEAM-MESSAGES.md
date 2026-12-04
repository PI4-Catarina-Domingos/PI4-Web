# Mensagens prontas a enviar

As percentagens abaixo são estimativas do avanço das tarefas atribuídas no roadmap, incluindo trabalho partilhado. Não são uma avaliação individual nem uma medida de esforço.

## Ana Costa

Olá Ana! Fizemos o ponto de situação de 04/12. O teu workstream atribuído está estimado em **26,0% (21 tarefas)**, muito influenciado pelas 19 tarefas partilhadas de Mobile, integração e entrega que ainda estão no início.

Está confirmado o teu trabalho em encomendas no Node/Web, no perfil de clínica em Django, nos conteúdos/ativos Atelier e no protótipo Mobile da clínica. A parte de conteúdos está bastante avançada, mas ainda precisa de validação da cliente; o protótipo clínica ainda não está integrado na app principal e as encomendas Node não estão no backend Django que o Web usa.

Prioridades oficiais: fechar WEB-01/02 com a Caló; continuar a participação nas tarefas partilhadas. Até 06/12 precisamos de validar nomenclatura/conteúdos e as decisões de encomenda/trabalho. Até 10/12 a API corrente tem de suportar o fluxo; até 20/12 o percurso clínica e o website devem estar integrados/validados.

Para considerarmos a tua parte concluída: conteúdos aprovados e rastreáveis; pedido/encomenda coerente com o contrato; protótipo clínica integrado sem fixtures no percurso normal; testes de isolamento e evidência partilhada. A integração Flutter ainda não te é atribuída individualmente — convém a equipa decidir executor e revisor.

Bloqueios: backend oficial, migrations e decisões D19–D26. Se tiveres Figma, atas ou trabalho ainda não partilhado, envia a referência para entrar no progresso sem o subestimar.

## Ana Caló

Olá Caló! No ponto de 04/12, o teu workstream atribuído está estimado em **28,5% (24 tarefas)**. O valor inclui as tarefas partilhadas ainda pouco avançadas, por isso não mede a quantidade nem a qualidade do trabalho já feito.

Está confirmado o teu trabalho na migration/queries de clínicas e no módulo/testes de clínicas da API Node. O domínio existe parcialmente, mas temos dois bloqueios importantes: `003_doctors.sql` e `003_clinics_profile.sql` usam o mesmo ordinal, e ainda não há validação do PostgreSQL/DIESTGV com backup/restauro.

Prioridades oficiais: WEB-01/02 com a Ana Costa e DB-01/02/03 com o Dinis. Sugestão para a equipa aprovar: sessão DB/API com vocês, Daniel e os owners de domínio para fechar o modelo e a sequência de migrations. Até 06/12 precisamos da decisão do 003; até 08/12 de uma instalação limpa e do target final validado; até 20/12 dos conteúdos/site revistos.

Critérios de conclusão: modelo sem decisões em aberto; migrations clean-install e upgrade testadas; clínicas disponíveis no backend corrente; permissões, isolamento, índices e restauro comprovados; conteúdo/identidade validados. O Node cria `clinicsRouter` mas não o monta no servidor real — é preciso corrigir e testar ou decidir formalmente que esse percurso fica legado.

## Daniel Pereira

Olá Daniel! O teu workstream atribuído está estimado em **26,7% (27 tarefas)** a 04/12. Inclui API-01..05, WEB-03..05 e 19 tarefas partilhadas, portanto o valor baixo reflete sobretudo integração/entrega futuras, não falta de base técnica.

Está confirmada a fundação Django, auth Web/Mobile, users/collaborators/doctors, hardening, API operacional de leitura, Web administrativo, Mobile colaborador real, trabalho de BD/ABD e planeamento. O ponto crítico agora é transformar essa base num vertical persistente: encomenda/trabalho, etapas e CLAIM/START/PAUSE/RESUME/COMPLETE/FORWARD.

Prioridades oficiais com o Dinis: API-04 até 05/12 e API completa até 10/12; com o João, Web até 20/12. Sugestão a confirmar pela equipa: coordenar o primeiro E2E e emparelhar com os owners de pedidos, clínicas e trabalhos, sem absorver a autoria deles.

Consideramos a API concluída quando o contrato estiver único, migrations instaláveis, duas clínicas isoladas, claim concorrente tiver um vencedor, pausas/encaminhamentos forem atómicos, notas/documentos respeitarem visibilidade e Web/Mobile passarem o mesmo cenário após restart. Bloqueios: D19–D26, ordinais 003/005, destino final e integração dos branches de domínio.

## Dinis Alves

Olá Dinis! O teu workstream atribuído está estimado em **27,5% (27 tarefas)** a 04/12. Inclui DB-01..03, API-01..05 e 19 tarefas partilhadas; é progresso das tarefas, não avaliação do teu esforço.

No Git está confirmada a tua contribuição no protótipo Web amplo (`df677d1`). Não encontrei evidência recente partilhada de pacientes, BD ou API, por isso esse trabalho fica **POR CONFIRMAR**, não a 0%. Se tens commits locais, documentação, Figma ou testes, partilha a referência para atualizar o registo.

As prioridades oficiais são fechar BD com a Caló e API com o Daniel. Até 06/12 precisamos do modelo de paciente/odontograma e decisões D19–D26; até 08/12 de migrations instaláveis; até 10/12 de um fluxo API persistente. O domínio pacientes precisa de decidir se existe entidade própria, como se representa odontograma e como se garante isolamento.

Critérios de conclusão: contrato e modelo documentados; migrations/testes partilhados; paciente/odontograma persistentes, validados e isolados; endpoints no backend corrente; cenário E2E e evidência de autoria. Qualquer redistribuição só deve acontecer depois de confirmares o que já existe e de a equipa acordar uma fatia concreta.

## João Silva

Olá João! O teu workstream atribuído está estimado em **23,6% (22 tarefas)** a 04/12. Inclui WEB-03..05 e 19 tarefas partilhadas, ainda muito dependentes da API.

Está confirmado o teu trabalho nas rotas API de tipos/trabalhos e nas páginas Web correspondentes. O código está em branches remotas, mas ainda não está funcionalmente ligado ao Django nem ao percurso principal do `App`, por isso conta como implementação parcial e não como módulo entregue.

Prioridades oficiais com o Daniel: integrar a camada Web até 20/12. Sugestão a confirmar: rever já as branches, mapear os contratos para Django e escolher o menor vertical tipo → etapas → trabalho → detalhe. Até 08/12 convém ter o contrato alinhado; até 16/12 páginas reais sem fixtures; até 20/12 QA responsivo e integração.

Critérios de conclusão: branch revista e integrada; dados persistentes; estados loading/erro/vazio; autorização por role; criação/listagem/detalhe de tipos e trabalhos; testes de API/Web e cenário E2E. Dependências: modelo de etapas, backend oficial e workflow API. Se houver trabalho adicional fora das branches, partilha a evidência para o incluir.

## Mensagem geral para o grupo

Pessoal, concluímos a auditoria de 04/12. A prontidão global estimada é **31,3%** sobre 32 tarefas oficiais únicas: implementação 33,8%, integração 23,0%, validação 35,3% e disponibilidade partilhada 33,8%. Não é nota; é um indicador de entrega que dá peso a código, integração, testes e disponibilidade.

Estado: Web/Backoffice/site 37,2%; BD 35,7%; API 33,6%; Mobile colaborador 31,2%; Mobile clínica 12,0%. Temos bases reais fortes em auth, users, collaborators, testes e modelo relacional. O que bloqueia o projeto é a fragmentação: Django é a API corrente, mas pedidos/clínicas/tipos também estão no Node/branches; o Web tem muitos placeholders; Mobile colaborador não recebe produção real; Mobile clínica ainda é protótipo.

P0 desta semana:

1. fechar D19–D26 e o glossário;
2. decidir as colisões 003 e 005;
3. assumir uma API corrente e mapear o que é portado do Node;
4. fechar um vertical persistente com claim/start/pause/resume/complete/forward;
5. integrar Backoffice e Mobile nesse vertical;
6. validar DIESTGV, privilégios, backup/restauro;
7. rever o site `feature/public-website` e confirmar identidade/conteúdo.

Datas: API 10/12; Web/Mobile/site 20/12; integração 27/12; produção/Moodle 03/01; validação 10/01. O prazo API está em risco crítico e condiciona todos os seguintes.

Proposta de organização, para aprovarmos em conjunto: executor + revisor em cada tarefa “Todos”; sessão DB/API imediata; primeiro E2E antes de expandir UI; revisão cruzada de segurança. Precisamos ainda de decidir backend oficial, modelo paciente/odontograma, próxima etapa/atribuição, visibilidade de notas/documentos, CMS e identidade oficial. Quem tiver Figma, atas, commits locais ou testes não encontrados deve partilhar os links para atualizarmos a evidência sem perder trabalho.


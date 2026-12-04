# Progresso da equipa

## Como ler as percentagens individuais

O plano oficial local tem 32 tarefas. Dezanove são atribuídas a “Todos”; as restantes mantêm os owners originais. A percentagem individual é a média do score atual das tarefas que constam na atribuição dessa pessoa. Mede o avanço do seu **workstream atribuído**, não esforço, qualidade, volume de commits, autoria exclusiva nem classificação académica. Dependências externas mantêm o progresso técnico já atingido e aparecem como bloqueio separado.

Existe uma segunda distribuição no Excel por domínio — JPS trabalhos/tipos, AFC pedidos, ACC clínicas, DFP colaboradores/médicos, DMA pacientes — que atravessa Mobile/API/Backoffice/DB. O roadmap posterior distribui por fase — Caló/Dinis DB; Daniel/Dinis API; Daniel/João Web; restantes frentes partilhadas. As duas camadas foram preservadas; a equipa deve confirmar como se combinam.

## Síntese

| Elemento | Tarefas oficiais | Progresso do workstream | Principal evidência confirmada | Principal bloqueio |
|---|---:|---:|---|---|
| Ana Costa | 21 | 26,0% | encomendas; perfil clínica; conteúdo/marca; protótipo Mobile clínica | API corrente e integração do protótipo |
| Ana Caló | 24 | 28,5% | schema/queries de clínicas; módulo Node clínicas | migrations 003 e destino DB final |
| Daniel Pereira | 27 | 26,7% | auth/admin Django/Web; BD/ABD; Mobile real; planeamento | workflow persistente e integração E2E |
| Dinis Alves | 27 | 27,5% | protótipo Web amplo | contribuição recente DB/API/pacientes por confirmar |
| João Silva | 22 | 23,6% | trabalhos/tipos API e Web em branches | integração no Django e percurso principal |

## Ana Filipa Lemos da Costa

Responsabilidade oficial: WEB-01/02 com Ana Caló; todas as tarefas COL/CLI/site/integração/fecho. No Excel: pedidos através das quatro camadas.

- Concluído/confirmado: implementação Node de encomendas com testes; alterações Web de pedidos; migration de works opcionais/order status; API Django de perfil clínica; ativos/manual de identidade; protótipo Mobile clínica e respetivos testes.
- Em desenvolvimento: conteúdos e identidade em validação; percurso clínica continua em protótipo; pedidos existem no Node mas não no backend Django usado pelo Web.
- Falta: validar conteúdo final; alinhar pedido/encomenda com decisões D19-D21; integrar o percurso CLINIC na app única; participar nos cenários E2E e evidências finais.
- Dependências: definição da API corrente, modelo/migrations coerentes e decisões da cliente.
- Evidência: commits `e6b288b`, `49de61d`/`fb26e7b`, `d977854`/`9c823a0`, `7cb1db3`, `cd1b6b0`/`35630eb`.

## Ana Catarina Barros Caló

Responsabilidade oficial: WEB-01/02; DB-01/02/03 com Dinis; todas as tarefas partilhadas. No Excel: clientes/clínicas através das quatro camadas.

- Concluído/confirmado: migration de perfil de clínicas e queries de relatórios; router/service/validation/testes Node de clínicas.
- Em desenvolvimento: domínio de clínicas está parcialmente presente em BD, Node e Django (este último integrado por commit de Ana Costa).
- Falta: ajudar a fechar modelo, sequência de migrations e instalação limpa; validar destino DIESTGV/restauro; integrar clínica no backend corrente e apoiar conteúdo/website.
- Dependências: decisão sobre colisão 003, backend oficial e validação da cliente.
- Evidência: commits `4e90e86`, `cb80c0e`, `2ea9d4d`, `be8c353`.

## Daniel Filipe Simões Pereira

Responsabilidade oficial: API-01..05 com Dinis; WEB-03..05 com João; todas as tarefas partilhadas. No Excel: colaboradores/médicos através das quatro camadas.

- Concluído/confirmado: fundação Django, auth Web/Mobile, users/collaborators/doctors, hardening, API operacional de leitura, Web autenticado e páginas admin, Mobile colaborador real, migrations/segurança e proposta ABD, documentação/planeamento.
- Em desenvolvimento: API-04, integração operacional e consolidação técnica.
- Falta: fechar contrato com Dinis; implementar o fluxo vertical persistente e comandos; alinhar Web/Mobile; preparar E2E, restauro e documentação final.
- Dependências: decisões D19-D26, migrations 003/005, participação dos owners de domínio e aprovação do ambiente final.
- Evidência: séries de commits `4196b9f`, `8c93eb7`, `6ec3f12`, `851c35e`, `d60b541`, `334877e`.

## Dinis Manuel Alface Alves

Responsabilidade oficial: DB-01/02/03 com Ana Caló; API-01..05 com Daniel; todas as tarefas partilhadas. No Excel: pacientes através das quatro camadas.

- Concluído/confirmado: contribuição num protótipo Web amplo (`df677d1`), que inclui UI/fixtures depois isoladas do percurso de produção.
- Em desenvolvimento: **POR CONFIRMAR** fora do Git.
- Falta segundo o plano: decisão/modelo de pacientes, participação verificável no modelo/migrations e contrato/API, testes de isolamento e integração. Não se presume que esteja por iniciar se houver trabalho ainda não partilhado.
- Dependências: acesso ao trabalho local, contrato do paciente/odontograma e coordenação com Ana Caló/Daniel.
- Evidência: commit `df677d1`; sem issues/PRs/relatório individual recente encontrado.

## João Pedro Teixeira da Silva

Responsabilidade oficial: WEB-03..05 com Daniel; todas as tarefas partilhadas. No Excel: trabalhos/tipos através das quatro camadas.

- Concluído/confirmado: rotas de tipos/trabalhos no branch API e páginas/cliente API no branch Web.
- Em desenvolvimento: integração destas peças no produto corrente.
- Falta: reconciliar contratos com Django, persistir e testar tipos/trabalhos, ligar páginas ao `App` corrente e participar na validação responsiva/E2E.
- Dependências: backend oficial, modelo de etapas e revisão das branches.
- Evidência: commits `907dc86` e `42fb355`; código remoto disponível mas não integrado funcionalmente.

## Redistribuição sugerida — requer acordo

Estas sugestões não alteram owners:

1. Criar uma sessão curta DB/API com Ana Caló, Dinis e Daniel para fechar D19-D26 e migrations 003/005; João e Ana Costa validam respetivamente trabalhos/tipos e encomendas.
2. Fazer João emparelhar com Daniel na integração das páginas/rotas de trabalhos no Django, reaproveitando o trabalho existente.
3. Fazer Ana Costa demonstrar o protótipo clínica à equipa e escolher em conjunto quem o integra na app única; não assumir unilateralmente que a integração lhe pertence.
4. Pedir a Dinis que publique ou identifique evidência atual do trabalho em pacientes/DB/API antes de redistribuir; se não existir, definir uma fatia pequena e testável do fluxo paciente/odontograma.
5. Usar revisores cruzados: owner de domínio implementa, segundo elemento valida isolamento/testes, evitando que “Todos” signifique sem responsável operacional.

## Lacunas de evidência

- Figma, conteúdos e reuniões não têm histórico de autoria suficiente: **POR CONFIRMAR**.
- Não existem issues/PRs/milestones para demonstrar review/aceitação.
- Commits de merge indicam integração, não autoria integral.
- O relatório Word encontrado não pertence a este PI4, pelo que não fornece divisão de trabalho atual.


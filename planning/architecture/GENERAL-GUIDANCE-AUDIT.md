# PI4 — Auditoria das indicações gerais dos docentes

Data: 2026-11-16. Estas indicações foram dadas a todos os grupos. São requisitos a verificar/aplicar no PI4, não prova de que uma funcionalidade esteja em falta nem aprovação de um contrato específico. Mantêm-se A11–A15 da reunião com o cliente. Auditoria estática; não foram executados testes, migrações nem alterações de implementação.

## Âmbito verificado

- `PI4-Web/src/App.tsx`: protótipo React com estado local, componentes administrativos, portal clínico e simulação móvel.
- `PI4-API/src/orders/{validation,service,router}.ts` e `src/app.ts`: ensaio de criação/consulta; as rotas de encomendas permanecem bloqueadas no servidor normal.
- `PI4-Database/migrations/001_order_capture.sql`: esquema local mínimo de encomenda/trabalho/etapas, sem sessões, documentos ou execução.
- Não existe checkout local `D:\GitHub\PI4-Mobile`. `D:\GitHub\PI4-Mobile-Clinica/mobile_colaborador` é um protótipo anterior apenas do colaborador, com dados locais e sem API; não demonstra a aplicação Flutter única planeada.

## Matriz de requisitos

Os estados referem-se ao percurso completo pretendido. “Parcial” reconhece apenas a parte observada, não uma funcionalidade pronta a utilizar.

| # | Indicação | Estado | Evidência e limite |
|---|---|---|---|
| 1 | Clínica envia ficheiros e notas ao submeter pedido autorizado | PARCIALMENTE IMPLEMENTADO | `App.tsx:288–308` representa notas e anexos na criação administrativa; `App.tsx:414–426` simula notas/upload no detalhe. `ClientPortal` (`App.tsx:536–540`) só consulta; não tem submissão. `API-CONTRACT.md`, secções 6–7, propõe notas e upload, mas o router real da API só tem criação/consulta de encomendas em harness. Falta definir associação dos ficheiros ao trabalho clínico, upload seguro e falhas parciais (D19/D14/D25). |
| 2 | Campo livre para tipo de material não é necessário | PARCIALMENTE IMPLEMENTADO | `CreateJob` usa lista de material (`App.tsx:322`), mas `CreateOrder` aceita informação técnica livre com “material” no placeholder (`App.tsx:308`), e `DOMAIN-MODEL.md`/`API-CONTRACT.md` ainda propõem `materialText`. A API real não recebe material. “Não necessário” não proíbe notas livres nem determina se deve existir catálogo de materiais (D18). |
| 3 | Paciente identificado por código/ID, em vez do nome | NÃO IMPLEMENTADO | `CreateOrder` exige nome (`App.tsx:294–305`); `validation.ts` exige `patient.name`; `001_order_capture.sql:23` guarda `patient_name` obrigatório. O protótipo Flutter anterior também usa `patient` string em `work.dart:46–59`. A03 anteriormente confirmou nome livre; D02/D22 precisam reconciliar o novo critério e eventual nome histórico sem o expor ao cliente. |
| 4 | Próxima consulta e tipo de trabalho obrigatórios | PARCIALMENTE IMPLEMENTADO | `CreateJob` valida tipo (`App.tsx:316–323`); `validation.ts` exige `workTypeId` e `001_order_capture.sql:30` tem FK. Existem campos de prazo, não um campo definido como data da próxima consulta. `API-CONTRACT.md` usa `requestedDueDate`/`acceptedDueDate`, conceitos diferentes (D03/D23). |
| 5 | Ao concluir etapa, indicar qual será a próxima | PARCIALMENTE IMPLEMENTADO | `ActionModal` (`App.tsx:430–437`) pede uma opção de seguimento, mas `transitionWork` (`App.tsx:384–387`) avança para `currentIndex+1`; não recebe ID de etapa seguinte e até oferece “Finalizar trabalho” que marca etapas pendentes concluídas. O Flutter anterior avança para `index+1` em `work.dart:109–121`. `API-CONTRACT.md`, secção 5, propõe COMPLETE sem ID da próxima etapa. Sem API de execução real (D04/D24). |
| 6 | Não é obrigatório atribuir já a próxima etapa | PARCIALMENTE IMPLEMENTADO | `transitionWork` deixa a etapa seguinte “Por atribuir” em `App.tsx:387`; o Flutter anterior faz o mesmo em `work.dart:118–121`; `API-CONTRACT.md` propõe `nextAssigneeId` opcional. Não há execução persistida nem autorização real na API/BD. Validar em conjunto com a indicação 5 (D24). |
| 7 | Colaboradores e administrador identificam trabalho próprio, disponível e a acompanhar | PARCIALMENTE IMPLEMENTADO | `Jobs` filtra por estado (`App.tsx:369–375`), `Dashboard` mostra trabalhos ativos (`App.tsx:227–271`) e `MobileHome` conta atribuídos/disponíveis (`App.tsx:551`). O Flutter anterior tem `HomePage`/`WorksPage` em `workspace.dart:270,447`, com dados locais. A API real não lista trabalhos por responsável e a BD não tem atribuições/execuções. Falta distinguir “atribuído a mim”, “disponível para assumir” e “pendente de ação administrativa” sem expor trabalhos de outras clínicas (D04/D26). |

## Tarefas de desenvolvimento a planear

| Camada | Trabalho concreto após decisões |
|---|---|
| Backoffice React | Substituir identificação visual do paciente por código autorizado; pedir próxima consulta e tipo no fluxo apropriado; preservar notas livres sem campo livre específico de tipo de material; tornar explícita a próxima etapa na conclusão; separar filas atribuídas/disponíveis/administrativas e permissões individuais. |
| Portal da clínica | Acrescentar notas e ficheiros à submissão autorizada de **trabalho**, herdando a clínica da encomenda; indicar código de paciente e próxima consulta conforme D22/D23; manter ocultos eventos internos de etapas. A existência prévia da encomenda continua provisória (D19). |
| API Express/TypeScript | Autenticar e autorizar criação de trabalho e uploads/notas; validar código de paciente no âmbito da clínica, tipo ativo e data de consulta; definir comando COMPLETE com próxima etapa explícita e destinatário opcional; projetar listas por ator/estado e impedir acesso cruzado. O adapter experimental não deve ser tratado como endpoint disponível. |
| PostgreSQL | Após validar modelo, adicionar ligação segura ao identificador de paciente, data de consulta, notas/documentos privados, execução/transição e atribuição opcional; migrações novas e testes de integridade, sem editar `001_order_capture.sql` já aplicada. Não foi executada migração nesta auditoria. |
| PI4-Mobile | Quando existir o checkout único, integrar formulário clínico de trabalho e submissão de notas/ficheiros; percurso do colaborador com próxima etapa explícita, atribuição opcional e filas por responsabilidade. O protótipo `PI4-Mobile-Clinica` é apenas referência histórica. |
| Contratos, permissões e testes | Rever D02/D03/D04/D18/D19 antes do OpenAPI; testar identificação por código sem fuga de nomes, obrigatoriedade da data/tipo, uploads/notas autorizados, próximo passo válido sem responsável, fim de fluxo, filas por perfil e duas clínicas. Ensaiar replay/rollback de submissão com anexos. |

## Ordem recomendada

1. Fechar D22–D26 e as interações com D02/D03/D04/D18/D19; fixar exemplos de pedido e de conclusão.
2. Rever modelo/contrato e projeções por perfil; preparar migrações e testes de API/BD com dados sintéticos.
3. Implementar criação clínica autorizada de trabalho, identificador de paciente, consulta, notas e ficheiros.
4. Implementar conclusão de etapa com próxima etapa explícita e responsável opcional; consultas de filas por ator.
5. Integrar React e o PI4-Mobile único; testar os percursos completos, privacidade e repetição após falhas.

Datas, owners e dependências oficiais de `plan.json` não foram alterados. O mapeamento de Issues/atividades fica em `IMPLEMENTATION-ROADMAP.md`.

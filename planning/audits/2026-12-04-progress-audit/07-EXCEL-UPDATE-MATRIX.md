# Matriz de atualização do Excel

## Ficheiro auditado

`C:\Users\dp906\Downloads\PI4_ControloProgressoProjecto_design_melhorado.xlsx` — modificado em 26/11/2026 15:35; considerado o mais atual. A cópia Desktop `PI4_ControloProgressoProjecto_v1.xlsx` é dois minutos anterior e tem os mesmos valores/fórmulas essenciais, com menos melhoria visual.

O original foi aberto em modo read-only e **não foi modificado**. A extensão `@oai/artifact-tool` não estava instalada no ambiente; a inspeção foi feita por Excel COM/OOXML, também somente de leitura, e a renderização visual foi verificada em PDF temporário.

## Estrutura observada

| Folha | Intervalo usado | Estruturas |
|---|---|---|
| `Tracking Projecto` | A1:I68 | 0 tabelas, 0 gráficos, 99 shapes, 1 regra de formatação condicional, 0 validações de dados, 0 merges |
| `Notas de Atualização` | A1:B34 | 0 tabelas, 0 gráficos, 0 formatação condicional, 0 validações |

Existem três nomes definidos e uma fórmula global relevante em `Notas de Atualização!B5`. A folha não contém dashboard nem Gantt calculado; as barras são shapes/formatação. Não existe coluna própria de dependências ou bloqueio.

## Metodologia existente

`B5` só apresenta o progresso quando as 44 tarefas-folha têm percentagem. Em 26/11 dizia: “A confirmar — 12 de 44 tarefas sem percentagem”. A nota define média simples não ponderada e reconhece que é um proxy. A auditoria mantém essa metodologia como leitura histórica e propõe um registo de 32 tarefas deduplicadas para a gestão operacional.

Depois de aplicar as 44 percentagens propostas, a média simples será **53,5%** (`2354,3/4400`). Médias por pacote: PT1 100,0%; PT2 72,3%; PT3 41,6%; PT4 17,5%; PT5 12,5%. O valor de 53,5% deve ser rotulado “proxy histórico Excel”; a prontidão operacional deduplicada permanece 31,3%.

## Matriz integral

A matriz com as **44 linhas exatas** usadas pelo cálculo — folha, número de linha, ID, tarefa, owner atual/confirmado, percentagem anterior/nova, estado, prazo, dependências, evidência e justificação — está em [excel-updates.csv](excel-updates.csv).

Resumo das alterações materiais propostas:

| Linha/ID | Atual | Proposto | Motivo |
|---|---:|---:|---|
| 17–19 / T2.5* | 100% | 75% / 75% / 50% | modelo alterado, migrations divergentes e owner conflitante |
| 21 / T2.7 | 0% | 10% | planeamento existe; sem usabilidade formal |
| 22 / T2.8 privacidade | 50% | 10% | documento encontrado é template genérico |
| 23 / T2.8 reunião | 100% | 75% | notas existem; aprovação integral não comprovada |
| 26 / T3.1 conteúdos | 0% | 75% | ativos, manual e conteúdo efetivamente presentes |
| 27 / T3.2 BD servidor | 75% | 50% | Neon parcial, local divergente, sem DIESTGV/restauro |
| 28 / T3.3 solução | 10% | 31,3% | resultado auditado das 32 tarefas |
| 36–52 / camadas | vários vazios | 10–75% | preencher só com evidência concreta por domínio |
| 53 / T3.4 integração | 10% | 23,0% | eixo de integração auditado |
| 56 / T4.1 testes | 0% | 25% | suites técnicas passam; E2E/usabilidade não |
| 57 / T4.2 conformidade | 0% | 10% | auditoria iniciada; aceitação não |
| 60 / T5.1 documentação | 0% | 25% | documentação técnica existe; relatório final não |

## Inconsistências a preservar até confirmação

- `T2.8` está duplicado nas linhas 22 e 23 com tarefas diferentes.
- `MP2.1` aparece nas linhas 11 e 24 para marcos diferentes.
- `3.3.3..5` na linha 46 tem pontuação duplicada.
- T1.5 não tem datas no ficheiro; não inventar histórico.
- PT5 e vários marcos não têm owner.
- As responsabilidades por domínio da folha não coincidem integralmente com os owners por fase do roadmap.

Corrigir IDs apenas com mapeamento histórico explícito, nunca por substituição silenciosa.

## Tarefas novas a adicionar

Adicionar sem duplicar as linhas existentes, de preferência numa tabela de backlog ligada ao tracking:

1. GOV-01 fechar D19–D26 e glossário;
2. DB-MIG-003 resolver ordinal 003;
3. DB-MIG-005 decidir promoção/ordinal 005;
4. DB-ENV validar DIESTGV, role runtime, backup/restauro;
5. API-CURRENT definir backend corrente e matriz de endpoints;
6. API-PROD comandos e concorrência de produção;
7. NODE-CLINICS montar router ou declarar legado;
8. E2E-01 primeiro fluxo vertical com duas clínicas/dois colaboradores;
9. MOBILE-ROLE integrar CLINIC na app única;
10. WEB-PUBLIC integrar/validar/publicar o site;
11. PRIVACY adaptar política específica;
12. DOC-PI4 criar relatório técnico PI4 e evidências individuais.

Os 25 itens detalhados estão em [remaining-work.csv](remaining-work.csv).

## Recomendação de estrutura, sem alterar o original nesta execução

- Manter as duas folhas e o histórico.
- Converter o intervalo de tarefas numa tabela apenas se não quebrar shapes/fórmulas.
- Acrescentar colunas: implementação, integração, validação, disponibilidade, bloqueado, dependências, evidência, data de verificação.
- Preservar “Percentagem Execução Actual” para o score ponderado aprovado ou manter ambos os valores com nomes inequívocos.
- Criar dashboard e Gantt a partir de IDs únicos, excluindo cabeçalhos e marcos do denominador de tarefas.
- Destacar POR CONFIRMAR e BLOQUEADO independentemente da percentagem.
- Validar todas as fórmulas/names após a atualização e renderizar cada página antes de guardar.


# Metodologia de progresso

## 1. Metodologia existente no Excel

O Excel atual documenta uma **média simples não ponderada de 44 tarefas-folha**. A fórmula só devolve resultado quando todas as 44 percentagens estão preenchidas; à data do ficheiro, 12 estão em branco. O próprio Excel chama ao resultado um proxy e não progresso ponderado por esforço.

Esta auditoria não altera retroativamente essa regra. [excel-updates.csv](excel-updates.csv) propõe valores sustentados para as 44 linhas, permitindo à equipa recalcular o proxy histórico, mas o valor global desta auditoria usa um registo deduplicado porque:

- a folha mistura fases, tarefas-pai e decomposição por camada;
- os IDs `T2.8` e `MP2.1` estão duplicados e `3.3.3..5` é inválido;
- não existem pesos de esforço;
- o roadmap posterior tem 32 tarefas únicas, owners, dependências e datas mais operacionais.

Com os 44 valores propostos, o indicador Excel fica em **53,5%**: `2354,3 pontos / (44×100)`. Por pacote: PT1 100,0% (5 tarefas), PT2 72,3% (11), PT3 41,6% (24), PT4 17,5% (2) e PT5 12,5% (2). Este cálculo deve continuar identificado como “proxy histórico Excel”; não deve ser confundido com os 31,3% de prontidão deduplicada.

## 2. Escala

Foi usada a escala pedida: 0 não iniciado; 10 requisitos analisados; 25 estrutura/conceção; 50 implementação parcial; 75 implementação principal com integração/validação pendente; 90 integrado com validação final pendente; 100 aceitação comprovada. Valores intermédios resultam apenas da fórmula ponderada, não de uma falsa precisão de avaliação manual.

Uma tarefa bloqueada conserva o avanço técnico e tem uma coluna `blocked` independente. Uma tarefa não verificada fica “POR CONFIRMAR” ou recebe o valor mínimo suportado pela evidência — nunca zero automático.

## 3. Registo global deduplicado

Denominador: 32 tarefas de `IMPLEMENTATION-ROADMAP.md`, uma linha por ID em [progress-tasks.csv](progress-tasks.csv). Todas têm igual peso porque o plano não publica pesos de esforço.

Por tarefa:

`score = 0,50 × implementação + 0,25 × integração + 0,15 × validação + 0,10 × disponibilidade partilhada`

Global:

`média(score das 32 tarefas) = 31,3%`

Eixos, calculados antes da ponderação:

- implementação: `1080 / (32×100) = 33,8%`;
- integração: `735 / 3200 = 23,0%`;
- validação: `1130 / 3200 = 35,3%`;
- disponibilidade: `1080 / 3200 = 33,8%`;
- global: `0,50×33,8 + 0,25×23,0 + 0,15×35,3 + 0,10×33,8 = 31,3%` (diferenças de 0,1 podem resultar do arredondamento apresentado).

Os pesos 50/25/15/10 são uma **metodologia de auditoria proposta**: privilegia produto implementado, mas impede que código isolado conte como entrega. Devem ser aprovados antes de substituir o proxy do Excel.

## 4. Fases

| Fase auditada | IDs | Tarefas | Cálculo | Resultado |
|---|---|---:|---|---:|
| Fundações/conteúdo/BD/Web base | WEB-01/02, DB-01/02/03, WEB-03 | 6 | média dos scores | 58,5% |
| API core | API-01..05 | 5 | média | 40,4% |
| Canais até 20/12 | WEB-04..07, COL-01..03, CLI-01..03 | 10 | média | 28,6% |
| Integração | API-06, DB-04, WEB-08, COL-04, CLI-04 | 5 | média | 12,9% |
| Fecho/entrega | DB-05, API-07, COL-05, CLI-05, WEB-09/10 | 6 | média | 16,2% |

## 5. Famílias e módulos diagnósticos

Famílias oficiais são médias por prefixo: WEB 37,2% (10), DB 35,7% (5), API 33,6% (7), COL 31,2% (5), CLI 12,0% (5). Estas cinco famílias formam o denominador global.

`progress-modules.csv` também contém diagnósticos de Django, Node, Portal, Design, CMS e gestão académica. Estes sobrepõem tarefas oficiais e servem para comunicação; **não são somados nem promediados de novo**.

## 6. Responsáveis

Os scores individuais são a média das tarefas oficialmente atribuídas:

- Ana Costa: `(WEB-01 + WEB-02 + 19 partilhadas) / 21 = 26,0%`;
- Ana Caló: `(WEB-01/02 + DB-01/02/03 + 19 partilhadas) / 24 = 28,5%`;
- Daniel: `(API-01..05 + WEB-03..05 + 19 partilhadas) / 27 = 26,7%`;
- Dinis: `(DB-01..03 + API-01..05 + 19 partilhadas) / 27 = 27,5%`;
- João: `(WEB-03..05 + 19 partilhadas) / 22 = 23,6%`.

Tarefas partilhadas entram em todos os workstreams porque assim está no plano; isto explica a proximidade dos valores. Não se dividiu crédito nem se inferiu esforço.

## 7. Requisitos concluídos

O checklist funcional tem 40 capacidades únicas: 3 concluídas, 22 parciais e 15 ausentes. Percentagem estrita concluída: `3/40 = 7,5%`. O checklist não funcional tem 12 controlos: 2 concluídos, 9 parciais e 1 ausente; `2/12 = 16,7%`.

Estes rácios são propositadamente estritos: não dão crédito parcial no numerador. A prontidão global de 31,3% é a medida que incorpora progresso intermédio.

## 8. Limitações

- Não há pesos de esforço aprovados nem horas fiáveis.
- Não há issues/PRs/milestones nem critérios de aceitação formalizados por tarefa.
- Alguns artefactos (Figma, atas, trabalho local não partilhado) podem existir fora das localizações encontradas.
- Testes automáticos não substituem validação no ambiente final, usabilidade, acessibilidade, restauro ou aprovação da cliente.
- A leitura Neon foi estrutural e sem dados clínicos; não foram efetuadas escritas.


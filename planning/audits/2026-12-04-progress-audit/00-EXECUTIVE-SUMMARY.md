# PI4 — resumo executivo da auditoria integral

Data de referência: **04/12/2026** (Europe/Lisbon). Âmbito: Aesthetics Design Lab / PI4, cinco repositórios partilhados, documentação académica, Excel de controlo, ambientes PostgreSQL locais e Neon development. A auditoria foi exclusivamente de leitura; não alterou código funcional, Excel, Word, migrations, Neon, privilégios ou Git remoto.

## Resultado principal

O projeto apresenta **31,3% de prontidão global estimada**. O denominador são as **32 tarefas únicas do roadmap oficial local**; cada tarefa tem igual peso e o seu score combina implementação (50%), integração (25%), validação (15%) e disponibilidade partilhada (10%). Esta é uma estimativa de entrega, não uma nota académica.

Para preservar a metodologia do Excel, a matriz proposta também permite calcular o seu indicador histórico: **53,5% = 2354,3/4400**, média simples das 44 tarefas-folha. É um proxy dominado por PT1/PT2 e pela decomposição repetida de PT3, não uma medida de prontidão para entrega. Por isso, os dois valores são apresentados em paralelo e nenhum substituiu a fórmula original.

| Eixo | Resultado | Denominador |
|---|---:|---|
| Implementação | 33,8% | média das 32 tarefas |
| Integração | 23,0% | média das 32 tarefas |
| Validação | 35,3% | média das 32 tarefas |
| Disponibilidade partilhada | 33,8% | média das 32 tarefas |
| **Prontidão global ponderada** | **31,3%** | `0,50×33,8 + 0,25×23,0 + 0,15×35,3 + 0,10×33,8` |

Por fase do roadmap: fundações 58,5% (6 tarefas), API core 40,4% (5), aplicações/canais 28,6% (10), integração 12,9% (5) e fecho/entrega 16,2% (6).

## Estado por família oficial

| Família | Prontidão | Situação observada |
|---|---:|---|
| Web, conteúdo, backoffice e website | 37,2% | Login e três cadastros administrativos reais; restantes áreas são placeholders/protótipos; site público está fora de `main`. |
| Base de dados | 35,7% | Núcleo relacional existe e tem bons testes; migrations divergem entre local/Neon e existem colisões 003 e 005. |
| API obrigatória | 33,6% | Django é o backend corrente do Web e Mobile; autenticação/admin estão fortes, produção persistente está incompleta. Node é legado/referência e tem rotas úteis, mas não é o backend ativo. |
| Mobile colaborador | 31,2% | Autenticação/perfil reais e app testada; filas e comandos reais estão bloqueados pela API operacional. |
| Mobile clínica | 12,0% | Existe protótipo separado; não está ligado à entrada principal nem a um fluxo persistente. |

Os scores diagnósticos mais granulares, que **não voltam a entrar no cálculo global**, estão em [progress-modules.csv](progress-modules.csv).

## Funcionalidades efetivamente concluídas

Com critério estrito de aceitação — requisito, implementação, interface quando aplicável, integração, persistência, segurança, testes, disponibilidade partilhada e validação — estão concluídas **3 de 40 capacidades funcionais únicas (7,5%)**:

1. autenticação e sessão Web administrativa;
2. gestão administrativa de utilizadores;
3. gestão administrativa de colaboradores.

Há 22 capacidades parciais e 15 ausentes/bloqueadas. Entre as parciais: autenticação Mobile colaborador, médicos, clínicas, pedidos Node, tipos/trabalhos em branches, modelo relacional, site institucional e protótipos Web/Mobile. A enumeração está em [01-FUNCTIONAL-STATUS.md](01-FUNCTIONAL-STATUS.md).

Nos 12 controlos não funcionais derivados dos requisitos e arquitetura, 2 estão completos (CSRF/cookies Web e password hashing/compatibilidade), 9 parciais e 1 ausente: **16,7% concluídos em sentido estrito**.

## Bloqueios P0

- Fechar D19–D26: semântica de encomenda/trabalho/etapa, criação clínica, anatomia/odontograma, próxima etapa, notas e ficheiros.
- Resolver por decisão explícita a colisão de migrations `003_doctors.sql` / `003_clinics_profile.sql` e a colisão 005 entre migration e proposta ABD.
- Fixar Django como API corrente e decidir o estatuto do Node; hoje o Web aponta para Django.
- Implementar no backend corrente encomendas, trabalhos, etapas e comandos CLAIM/START/PAUSE/RESUME/COMPLETE/FORWARD.
- Construir um primeiro fluxo vertical persistente e partilhado antes de multiplicar UI.
- Confirmar PostgreSQL/DIESTGV, privilégios, backup e restauro; Neon development não substitui essa evidência.

## Prazos e risco

As datas confirmadas documentalmente são: API 10/12/2026; Backoffice, Mobile e website 20/12/2026; integração 27/12/2026; produção/Moodle 03/01/2027; validação 10/01/2027. À data de referência, API-04 termina em 05/12 e continua sem comandos persistentes; o prazo API de 10/12 está em **risco crítico**. Os prazos de 20/12 e o percurso de integração de 15–27/12 dependem diretamente desse desbloqueio.

## Progresso por responsável

Percentagens das tarefas oficialmente atribuídas no roadmap de 32 tarefas, incluindo as 19 tarefas partilhadas. Não medem esforço, qualidade, autoria ou classificação.

| Elemento | Tarefas atribuídas | Progresso médio do workstream |
|---|---:|---:|
| Ana Costa | 21 | 26,0% |
| Ana Caló | 24 | 28,5% |
| Daniel Pereira | 27 | 26,7% |
| Dinis Alves | 27 | 27,5% |
| João Silva | 22 | 23,6% |

Os valores são próximos porque todos partilham as 19 tarefas de Mobile, website, integração e fecho ainda pouco avançadas. Não devem ser usados para comparar mérito individual.

## Excel encontrado

Ficheiro de referência: `C:\Users\dp906\Downloads\PI4_ControloProgressoProjecto_design_melhorado.xlsx`, modificado em 26/11/2026 15:35. Tem duas folhas, 44 tarefas-folha, uma fórmula global que só calcula quando todas têm percentagem, nenhum gráfico/tabela/dashboard/Gantt real e 12 tarefas sem medição. O original não foi modificado. A matriz proposta, linha a linha e com números de linha inspecionados, está em [excel-updates.csv](excel-updates.csv) e [07-EXCEL-UPDATE-MATRIX.md](07-EXCEL-UPDATE-MATRIX.md).

## Conclusão operacional

O projeto já tem uma base técnica real e testada, sobretudo em autenticação, administração e estrutura relacional. O risco não é ausência total de trabalho; é a fragmentação entre dois backends, branches ainda não integradas, ambientes de BD divergentes e muita interface ainda demonstrativa. O caminho crítico é: decisões de domínio → migrations coerentes → API vertical persistente → integração Web/Mobile → E2E/segurança/restauro → pacote e documentação final.


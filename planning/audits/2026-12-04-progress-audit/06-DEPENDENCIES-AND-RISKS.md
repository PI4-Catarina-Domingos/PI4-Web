# Dependências, riscos e decisões

## Mapa de dependências crítico

`D19–D26 → modelo/migrations → contrato Django → workflow persistente → Web/Mobile → E2E/segurança/restauro → entrega/defesa`

Website/conteúdo pode avançar em paralelo, mas a publicação depende de validação da cliente, QA e decisão de alojamento. Documentação deve avançar continuamente, mas a versão final depende do produto realmente entregue.

## Riscos

| ID | Risco | Prob. | Impacto | Evidência | Mitigação / decisão |
|---|---|---|---|---|---|
| R1 | API de 10/12 sem workflow persistente | Alta | Crítico | API-04 a 21,2%; Django production read-only | concentrar no primeiro vertical e adiar extras |
| R2 | Migrations não instaláveis por ordinal 003 | Alta | Crítico | dois `003_*.sql`; migrator rejeita duplicado | decisão de sequência e teste clean/upgrade |
| R3 | Colisão 005 promovida sem consenso | Média | Alto | `005_order_status.sql` vs proposta audit | manter isolado até decisão formal |
| R4 | Duas APIs divergentes | Alta | Crítico | Web usa Django; pedidos/clínicas fortes no Node | matriz endpoint→backend e port do necessário |
| R5 | Node clinics aparenta existir mas não é montado | Alta | Alto | `clinicsRouter` omitido em `createApp` | corrigir/testar ou declarar Node legado |
| R6 | Protótipos confundidos com produção | Alta | Alto | placeholders Web; demo Mobile; pacientes fixtures | rotular fontes e exigir persistência/E2E |
| R7 | Neon e local divergentes | Alta | Alto | Neon 12 tabelas/40 FK triggers; local 14/48 | inventário de target e promoção controlada |
| R8 | DIESTGV/restauro sem prova | Alta | Crítico | só Neon development confirmado | teste autorizado de instalação e restauro |
| R9 | Mobile clínica não integrado | Alta | Alto | entrypoint colaborador rejeita CLINIC | integrar role routing antes de adicionar features |
| R10 | Site público fora de main e sem deploy | Alta | Médio/Alto | feature branch, sem URL | review, build, QA, merge e alojamento |
| R11 | Identidade/conteúdo não aprovados | Média | Médio | Atelier vs logo Catarina; notas incompletas | decisão cliente registada |
| R12 | Relatório académico PI4 em falta | Alta | Alto | DOCX encontrado é PI1 | iniciar documento atual e revisão contínua |
| R13 | Ausência de issues/PRs/reviews | Alta | Médio | GitHub vazio | criar processo mínimo de revisão/rastreio |
| R14 | “Todos” sem executor operacional | Alta | Alto | 19/32 tarefas partilhadas | executor + revisor por sprint, sem mudar ownership |
| R15 | Privacidade não pronta | Alta | Alto | template genérico com placeholders | adaptar, validar e ligar a retenção/visibilidade |

## Decisões necessárias

1. Quem pode criar a encomenda e como a clínica cria trabalho no seu contexto?
2. Onde vivem paciente, idade, sexo, cor e odontograma; qual a representação e validação?
3. Como se escolhe a próxima etapa/colaborador e quais transições são válidas?
4. Que notas/documentos são internos ou partilhados e onde são armazenados?
5. Django é formalmente a única API corrente? Que código Node deve ser portado, mantido ou arquivado?
6. Como renumerar/promover 003 e 005 preservando upgrades existentes?
7. Qual o target final de BD, role de runtime, backup e restauro?
8. O CMS é obrigatório para esta entrega ou o site é estático? Qual o workflow mínimo?
9. Qual identidade é oficial: Atelier, Aesthetics Design Lab ou logo Catarina Domingues?
10. Quem executa e quem revê cada tarefa partilhada nas próximas duas semanas?

## Desvios ao plano

- WEB-01/02, DB-01/02/03, API-01/02/03 e WEB-03/04 passaram as datas originais sem aceitação completa.
- API-04 termina em 05/12 e está bloqueada; API-05 começa em 06/12 dependendo dela.
- O plano assumia integração a partir de 15/12, mas ainda não existe um vertical obrigatório completo.
- Trabalho de website foi antecipado em branch, mas CMS/deploy ficaram por iniciar.
- Auth/admin e testes técnicos estão mais avançados do que o Excel de 26/11 indicava.
- O Excel por domínio e o roadmap por fase não coincidem integralmente; precisa de clarificação sem reatribuição retroativa.

## Prazos documentados

| Marco | Data | Estado em 04/12 |
|---|---|---|
| API | 10/12/2026 | risco crítico |
| Backoffice | 20/12/2026 | risco alto |
| Mobile | 20/12/2026 | risco alto |
| Website institucional | 20/12/2026 | risco médio/alto |
| Integração | 27/12/2026 | risco crítico por dependência |
| Produção / Moodle | 03/01/2027 | risco alto |
| Validação | 10/01/2027 | ainda possível se o vertical fechar cedo |


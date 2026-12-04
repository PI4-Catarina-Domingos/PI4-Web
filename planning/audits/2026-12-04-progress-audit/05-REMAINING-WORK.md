# Trabalho restante

O backlog canónico, com 25 itens sem duplicação, owners oficiais, coordenação sugerida, bloqueios, datas, aceitação e evidência, está em [remaining-work.csv](remaining-work.csv). Sugestões de coordenação precisam de acordo da equipa e não mudam responsabilidade oficial.

## Caminho crítico

1. **Até 06/12 — decisões e coerência:** fechar D19–D26, backend corrente e colisão 003.
2. **Até 08/12 — dados e contrato:** migrations instaláveis, destino final validado, contrato encomenda/trabalho/tipos no Django.
3. **Até 10/12 — API vertical:** encomenda/trabalho persistentes, claim/start/pause/resume/complete/forward, autorização e testes concorrentes.
4. **Até 16/12 — canais:** Backoffice e Mobile colaborador ligados ao fluxo real; percurso clínica integrado na app única.
5. **Até 20/12 — requisitos de canal:** portal, odontograma, notas/documentos, website revisto/publicável.
6. **15–27/12 — integração:** duas clínicas, dois colaboradores, falhas de rede, segurança, restauro e QA responsivo.
7. **28/12–03/01 — entrega:** builds reproduzíveis, manuais, relatório PI4, evidências e pacote Moodle.
8. **04–10/01 — validação/defesa:** usabilidade, conformidade, correções bloqueantes e ensaio da demonstração.

## P0 — desbloquear primeiro

- RW-001 decisões D19–D26;
- RW-002/RW-003 migrations 003/005;
- RW-004 ambiente DIESTGV, backup e restauro;
- RW-005 uma API corrente e contrato único;
- RW-006/RW-007 persistência e workflow de produção;
- RW-009 montar clínicas no Node ou descontinuar formalmente esse percurso;
- RW-010 Backoffice real;
- RW-013 Mobile colaborador real;
- RW-015 percurso Mobile clínica na app única;
- RW-020 primeiro E2E vertical;
- RW-021 matriz de segurança;
- RW-024 pacote final reproduzível.

## Trabalho individual e partilhado

### Oficialmente individual/dupla

- Ana Costa + Ana Caló: WEB-01/02.
- Ana Caló + Dinis: DB-01/02/03.
- Daniel + Dinis: API-01..05.
- Daniel + João: WEB-03..05.

### Oficialmente partilhado

COL-01..05, CLI-01..05, WEB-06..10, API-06/07 e DB-04/05. Para evitar ownership difuso, cada item deve ter um executor e um revisor registados sem remover a responsabilidade conjunta.

## Critério mínimo de entrega

Não basta “a página abre”. O incremento mínimo deve provar, com dados sintéticos:

- login de admin, clínica e colaborador;
- isolamento de duas clínicas;
- tipo com etapas versionadas;
- encomenda/trabalho persistentes;
- aceitação/prazo e estado agregado;
- claim concorrente com um vencedor;
- start/pause com motivo/resume/complete/forward;
- reload/restart sem perder estado;
- dados internos não expostos à clínica;
- logout/expiração bloqueiam e limpam sessão;
- instalação limpa, backup/restauro e build reproduzível.

O odontograma e anexos continuam requisitos obrigatórios; funcionalidades extra não os substituem.


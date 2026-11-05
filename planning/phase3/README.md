# Preparação PT3 — instruções de revisão

Estado: preparado para revisão, **sem execução de alterações no GitHub**. O plano contém 32 Issues (Web 10, API 7, Database 5, Mobile 10), 8 atividades e 14 Milestones por repositório. Consultar [REPORT.md](REPORT.md) para datas, responsáveis oficiais, dependências, critérios e decisões pendentes.

## Ficheiros

- `plan.json`: proposta estruturada consumida pelo script.
- `field-map.json`: nomes de campos existentes e opção Todo confirmada; Priority intencionalmente sem mapeamento.
- `dry-run.txt`: pré-visualização offline integral, gerada sem chamadas ao GitHub.
- `../../scripts/Configure-PI4Phase3.ps1`: configuração idempotente; por omissão só apresenta proposta offline.
- `../../scripts/Test-PI4Phase3.ps1`: testes locais com transporte GitHub substituído por simulação em memória.
- `../../scripts/New-PI4Phase3Plan.ps1`: gerador dos dados e relatório; não acede ao GitHub. Alterar o gerador ao rever o plano, ou não voltar a executá-lo após editar manualmente `plan.json`.

## Apenas leitura e DryRun

No PowerShell local, a partir de `D:\GitHub\PI4-Web`:

```powershell
# Não exige autenticação, CLI ou rede; mostra toda a proposta.
.\scripts\Configure-PI4Phase3.ps1 -DryRun

# Consulta o estado atual, lista IDs/tipos/opções/ciclos e calcula alterações; não escreve.
.\scripts\Configure-PI4Phase3.ps1 -DryRun -LiveRead
```

`-LiveRead` faz consultas paginadas de Issues (incluindo fechadas), Milestones (incluindo fechadas), campos e itens do Project. A consulta de campos inclui as opções de Priority e os ciclos de Iteration. Não invoca `gh auth`, não lê tokens e não altera permissões, visibilidade ou segurança. Se o acesso falhar, termina; não interpreta falhas como listas vazias. O inventário completo dos campos é impresso antes da validação do mapeamento.

Para obter só o inventário detalhado, sem executar o configurador:

```powershell
$query = @'
query($endCursor:String) {
  organization(login:"PI4-Catarina-Domingos") {
    projectV2(number:1) {
      fields(first:100,after:$endCursor) {
        nodes {
          ... on ProjectV2Field { id name dataType }
          ... on ProjectV2SingleSelectField { id name dataType options { id name } }
          ... on ProjectV2IterationField {
            id name dataType
            configuration {
              iterations { id title startDate duration }
              completedIterations { id title startDate duration }
            }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}
'@
& 'C:\Program Files\GitHub CLI\gh.exe' api --hostname github.com graphql --paginate --slurp -f "query=$query"
```

Não foram presumidas opções de Priority. Depois de confirmar os nomes exatos, pode propor-se a alteração de `priority: null` para `{"name":"Priority","options":{"P0":"<opção confirmada>","P1":"<opção confirmada>"}}`. Esta alteração deve ser revista antes de aplicar; os placeholders não são opções válidas. O script confirma os nomes e resolve IDs atuais. Size XS/S/M/L/XL e Status Todo/In progress/Done foram confirmados pelo utilizador, mas apenas Todo é necessário ao plano inicial. Não se criam campos nem opções caso faltem.

## Após aprovação explícita — não executado nesta preparação

```powershell
.\scripts\Configure-PI4Phase3.ps1 -Apply -LiveRead
```

Sem `-Apply` não há escritas. `-Apply -DryRun` é rejeitado. `-Apply` sem `-LiveRead` é rejeitado. O parâmetro `-Apply` é a salvaguarda operacional, não substitui a aprovação do utilizador nesta conversa.

A primeira fase consulta todo o estado e verifica identidades, tipos, opções e datas antes de criar recursos. Cria as Milestones necessárias, cria Issues com marcadores estáveis, resolve links de dependências, adiciona itens ao Project e preenche campos vazios. Os corpos incluem atividade, responsáveis oficiais, prioridade proposta, datas, dependências e critérios. Não há assignees, labels novos, alteração de código ou relações nativas de bloqueio. Milestone é atribuída na Issue; Repository e Title derivam dela, conforme a [API de Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects).

O script preserva títulos alterados, notas humanas, critérios marcados, Issues fechadas e campos já preenchidos. Não repõe Status em Todo quando já existe um valor, nem em Issues fechadas. Start date e Target date existentes são preservados, mesmo que divirjam do plano: a execução inicial configura o plano, mas a reexecução não impõe um novo calendário sobre trabalho em curso. Milestone com vencimento divergente provoca paragem para revisão. Uma Milestone existente fechada é reutilizada sem ser reaberta.

## Idempotência e recuperação

- Identidade de Issue: marcador `<!-- pi4-pt3:WEB-01 -->` (e fecho correspondente) no corpo, procurando em todos os estados. Mesmo título sem marcador causa conflito e paragem; nunca é adotado silenciosamente.
- Identidade de Milestone: marcador `<!-- pi4-pt3-milestone:PI4-Web/3.1 -->` na descrição ou título exato da proposta. Marcadores permitem reconhecer títulos alterados. Preservar os marcadores ao editar recursos.
- Itens: comparar o ID da Issue no Project; não adicionar novamente. Duplicados e itens arquivados provocam paragem para revisão.
- Campos: consultar campos atuais e preencher apenas valores vazios. Nunca criar ou duplicar campos. Com `priority: null`, o campo Priority fica intacto; a prioridade proposta continua no texto.
- Falha parcial: não há rollback destrutivo nem repetição automática de um POST. Executar novamente primeiro com `-DryRun -LiveRead`; o estado remoto identifica os recursos já criados. Depois da revisão, a mesma aplicação retoma o que falta.
- Executar **uma instância de cada vez**, sem outro processo a criar os mesmos recursos. A API não oferece aqui transação global ou unicidade para os marcadores; execução concorrente ou remoção dos marcadores e alteração simultânea de títulos não tem garantia de deduplicação. O script deteta colisões visíveis na consulta inicial, mas não bloqueia outros computadores.
- Alterar `plan.json` não atualiza automaticamente títulos, critérios ou campos já preenchidos. Rever essas alterações separadamente; este script configura e retoma a proposta, sem sobrescrever a evolução das Issues.

Se uma chamada falhar, alguns recursos anteriores podem ter sido criados. O script interrompe sem expor stderr bruto, tokens ou cabeçalhos; não tenta reparar autenticação. Ficheiros temporários para payload JSON são removidos no final de cada chamada. Não alterar a política de execução do PowerShell para correr este trabalho: usar um ambiente local em que scripts já estejam permitidos segundo a configuração existente.

## Verificação histórica da versão anterior

Testes locais em PowerShell com a função de transporte real removida por AST antes de correr o configurador:

1. Parsing dos scripts e validação de datas dentro das oito atividades, dependências existentes e ordem temporal sem ciclos.
2. DryRun offline: zero chamadas. DryRun com leitura simulada: zero mutações.
3. Interrupção simulada a meio da criação, seguida de retoma: exatamente 32 Issues, 17 Milestones e 32 itens.
4. Segunda aplicação simulada: zero escritas, sem duplicações; mantém títulos editados, critérios marcados, notas humanas, Issues fechadas e Status Done.
5. Priority desconhecida permanece vazia; falhas de leitura e colisões de identidade interrompem antes de escrever.

Estes testes não provam permissões efetivas nem substituem o DryRun com leitura no PowerShell local. A auditoria original e os dados adicionais do utilizador são as fontes do estado GitHub; não foi efetuado teste de escrita real. A política de execução deste ambiente impediu invocar diretamente `.ps1`; a geração e os testes locais foram avaliados como blocos PowerShell em memória, sem modificar a política de execução ou autenticação. O código da aplicação permaneceu intacto.

## Revisão da arquitetura em 05/11/2026

Consultar MOBILE-AUDIT.md. O destino móvel único é PI4-Mobile; COL/CLI são IDs estáveis das dez Issues. Os repositórios antigos são rejeitados como destinos e consultados apenas para detetar Issues PT3 que exijam reconciliação. O destino deve existir antes de uma futura execução aprovada; o script nunca o cria. Não executar Apply nesta revisão. A aprovação da arquitetura não autoriza migração nem alterações remotas.

Nesta revisão foram executados apenas parsing, comparação com o plano anterior e DryRun offline (incluindo repetição e rejeição de destinos antigos). A suite de simulação foi atualizada para 14 Milestones, mas não foi executada porque invoca Apply mesmo com transporte em memória. Os resultados de simulação acima descrevem a versão anterior, com 17 Milestones; não constituem uma nova execução.

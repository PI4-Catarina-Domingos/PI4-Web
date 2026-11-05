# Generates local planning artifacts only. No GitHub calls.
$ErrorActionPreference = 'Stop'
$root = if ($PSScriptRoot) { Split-Path $PSScriptRoot -Parent } else { (Get-Location).Path }
$out = Join-Path $root 'planning/phase3'
[void][IO.Directory]::CreateDirectory($out)
$activities = @'
3.1|Criação dos conteúdos|Ana / Caló|2026-10-26|2026-11-15
3.2|Implementação da base de dados (servidor DIESTGV)|Caló / Dinis|2026-10-26|2026-11-15
3.3|Desenvolvimento da API (backend)|Daniel / Dinis|2026-10-26|2026-12-10
3.4|Desenvolvimento do backoffice (web)|Daniel / Silva|2026-11-02|2026-12-20
3.5|Desenvolvimento da app móvel|Todos|2026-11-02|2026-12-20
3.6|Desenvolvimento da webpage institucional|Todos|2026-11-16|2026-12-20
3.7|Integração dos módulos|Todos|2026-12-15|2026-12-27
3.8|Ajustes e preparação da entrega|Todos|2026-12-28|2027-01-03
'@ | ConvertFrom-Csv -Delimiter '|' -Header code,title,owners,start,end
$rows = @'
WEB-01|PI4-Web|3.1|P1|2026-10-26|2026-11-08||Inventariar e validar conteúdos e nomenclatura|Inventário de páginas, textos e imagens revisto por Ana / Caló; Termos encomenda, trabalho, etapa e clínica uniformizados; Origem e autorização de uso das imagens registadas
WEB-02|PI4-Web|3.1|P1|2026-11-09|2026-11-15|WEB-01|Preparar conteúdos finais e recursos institucionais|Textos e imagens finais versionados; Contactos e serviços validados com o laboratório; Textos alternativos e formatos de imagem preparados
DB-01|PI4-Database|3.2|P0|2026-10-26|2026-11-06||Validar modelo relacional do domínio|Modelo cobre utilizadores, perfis, associação utilizador-clínica, colaboradores, clínicas, médicos, pacientes, encomendas, trabalhos, tipos, etapas, execuções e documentos; Relações e estados revistos com API; Regras de histórico e visibilidade documentadas
DB-02|PI4-Database|3.2|P0|2026-11-07|2026-11-12|DB-01|Implementar migrações e dados sintéticos|Migrações executáveis numa base vazia; Chaves e restrições impedem referências inválidas e associação de encomendas, trabalhos e documentos a outra clínica; Criação transacional de encomenda e trabalhos e chave de idempotência suportadas; Dados de teste sintéticos cobrem vários trabalhos por encomenda
DB-03|PI4-Database|3.2|P0|2026-11-13|2026-11-15|DB-02|Validar instalação PostgreSQL no DIESTGV|Migrações verificadas no servidor disponibilizado; Conectividade da API comprovada sem segredos no repositório; Procedimento de backup e restauro testado e documentado
API-01|PI4-API|3.3|P0|2026-11-07|2026-11-12|DB-01|Definir contrato da API e erros|Contrato OpenAPI cobre login comum, sessão, perfil autenticado, permissões e criação de encomendas pelos clientes móvel e portal web; Matriz de autorização por operação e recurso definida; Paginação, validação, estados e erros definidos; Exemplos permitem desenvolvimento dos clientes com mocks
API-02|PI4-API|3.3|P0|2026-11-16|2026-11-22|API-01,DB-03|Implementar sessões e autorização do domínio|Sessão real comum à app única e web substitui seleção de perfil demonstrativa; Perfil e clínica derivam da identidade autenticada e nunca de parâmetros confiados ao cliente; Expiração, revogação, logout e respostas 401/403 definidos; Testes validam isolamento entre clínicas e restrições de colaboradores; Médicos não recebem acesso autónomo sem decisão de âmbito
API-03|PI4-API|3.3|P0|2026-11-23|2026-11-29|API-02|Implementar cadastros, encomendas e tipos de trabalho|CRUD validado e persistente; Clínica pode criar encomenda com prazo e múltiplos trabalhos numa transação; Backend deriva clínica da sessão, valida pertença de pacientes e médicos e impede duplicação por repetição; Tipo já utilizado preserva histórico das etapas
API-04|PI4-API|3.3|P0|2026-11-30|2026-12-05|API-03|Implementar execução de etapas e histórico|Assumir, iniciar, pausar com motivo, retomar, concluir e encaminhar respeitam transições e permissões por recurso; Concorrência não duplica transições; Histórico regista ator e instante e atualiza estado agregado da encomenda
API-05|PI4-API|3.3|P1|2026-12-06|2026-12-10|API-04|Implementar documentos e validar contrato completo|Upload e download validam formato e acesso; Documentos internos não são expostos à clínica; Testes de contrato e guia de execução passam com base de teste
WEB-03|PI4-Web|3.4|P0|2026-11-02|2026-11-15||Preparar estrutura web e camada de dados|Componentes e camada de acesso separados do protótipo; Estados de loading, vazio e erro definidos; Build de produção reproduzível e fixtures identificadas como teste
WEB-04|PI4-Web|3.4|P0|2026-11-30|2026-12-06|WEB-03,API-03|Ligar backoffice e portal web da clínica à API|Login e logout usam sessão real; Cadastros e encomendas persistem após recarregar; Portal web da clínica permite criar e consultar encomendas, trabalhos e estados da própria clínica; Erros de autorização e validação apresentados sem perder dados do formulário
WEB-05|PI4-Web|3.4|P0|2026-12-11|2026-12-20|WEB-04,API-05|Integrar execução, documentos e validar backoffice|Fluxo completo de etapas e histórico usa API; Backoffice e portal web da clínica consultam documentos e histórico autorizados; Testes dos percursos principais e revisão de teclado e ecrãs pequenos concluídos
COL-01|PI4-Mobile|3.5|P0|2026-11-02|2026-11-15||Preparar aplicação Flutter única, autenticação comum e navegação por perfil|Um projeto Flutter e login comum com mocks até API-02; Perfil do backend determina navegação sem seletor arbitrário; Logout limpa sessão e dados e perfil desconhecido bloqueia acesso
COL-02|PI4-Mobile|3.5|P0|2026-12-06|2026-12-13|COL-01,API-04|Integrar sessão comum e operações do colaborador|Login real e perfil obtidos da API; Consultar trabalhos, assumir, iniciar, pausar com motivo, retomar, concluir e encaminhar etapas; Histórico e falhas de rede tratados sem duplicar operações
COL-03|PI4-Mobile|3.5|P1|2026-12-14|2026-12-20|COL-02,API-05|Validar perfil colaborador e documentos na aplicação única|Fluxo completo incluindo assumir e encaminhar testado em dispositivo; Histórico e documentos autorizados via API-05; Sessão expirada e rotas indevidas bloqueadas
CLI-01|PI4-Mobile|3.5|P0|2026-11-02|2026-11-15||Preparar módulo clínica na aplicação Flutter única|Módulo clínica com criação e consulta de encomendas, trabalhos, estados e documentos com fixtures; Shell e contrato comuns coordenados em paralelo com COL-01; Não existe segundo projeto Flutter
CLI-02|PI4-Mobile|3.5|P0|2026-11-30|2026-12-10|CLI-01,COL-01,API-03|Integrar criação e consulta de encomendas pela clínica|Sessão comum associa utilizador à clínica no backend; Criar encomenda com prazo e múltiplos trabalhos e consultar estados via API-03; Erros preservam formulário e repetição não duplica encomenda; Testes negam criação e consulta por outra clínica
CLI-03|PI4-Mobile|3.5|P1|2026-12-11|2026-12-20|CLI-02,API-05|Integrar documentos e validar perfil clínica|Só documentos autorizados ficam acessíveis; Criação e consulta verificadas em dispositivo no mesmo build; Troca de conta limpa dados e impede acesso às rotas do outro perfil
WEB-06|PI4-Web|3.6|P1|2026-11-16|2026-12-06|WEB-02|Construir webpage institucional responsiva|Conteúdos aprovados publicados na implementação; Serviços e contactos acessíveis em telemóvel e desktop; Página pública separada da navegação autenticada
WEB-07|PI4-Web|3.6|P1|2026-12-07|2026-12-20|WEB-06|Validar acessibilidade e publicação institucional|Teclado, contraste, títulos e textos alternativos revistos; Ligações e contactos verificados; Build e instruções de publicação documentados sem alterar alojamento nesta preparação
API-06|PI4-API|3.7|P0|2026-12-15|2026-12-20|API-05,DB-03|Validar integração API e base de dados|Ambiente de integração reproduzível; Testes de contrato executados sobre migrações reais; Persistência e concorrência verificadas com dados sintéticos
DB-04|PI4-Database|3.7|P0|2026-12-15|2026-12-20|DB-03,API-05|Verificar integridade e restauro na integração|Ciclo completo mantém integridade referencial; Consultas principais avaliadas e índices justificados; Backup restaurado em base de teste com contagens verificadas
WEB-08|PI4-Web|3.7|P0|2026-12-21|2026-12-27|WEB-05,WEB-07,API-06,DB-04|Executar cenário integrado de backoffice|Encomenda com vários trabalhos percorre todas as etapas; Dados coincidem após recarregar e noutros clientes; Evidências e defeitos de integração registados
COL-04|PI4-Mobile|3.7|P0|2026-12-21|2026-12-27|COL-03,API-06,DB-04|Validar sincronização do colaborador com API e web|Ações móveis refletem-se no backoffice e portal web conforme permissões; Concorrência, rede interrompida e sessão expirada cobertas; Backend rejeita operações indevidas dos dois perfis
CLI-04|PI4-Mobile|3.7|P0|2026-12-21|2026-12-27|CLI-03,API-06,DB-04|Validar encomenda da clínica entre móvel, portal web e laboratório|Encomenda móvel aparece no portal web da mesma clínica e no backoffice; Progresso do colaborador atualiza estados autorizados; Duas clínicas comprovam isolamento e documentos internos inacessíveis
DB-05|PI4-Database|3.8|P0|2026-12-28|2026-12-30|DB-04,WEB-08,COL-04,CLI-04|Fechar pacote de entrega da base de dados|Defeitos bloqueantes de dados resolvidos; Migrações, diagrama e restauro documentados; Pacote testado sem dados pessoais reais nem credenciais
API-07|PI4-API|3.8|P0|2026-12-28|2026-12-30|API-06,WEB-08,COL-04,CLI-04|Fechar entrega e documentação da API|Defeitos bloqueantes resolvidos e regressão passa; Contrato e guia de execução atualizados; Versão de entrega identificada com dependências e variáveis documentadas sem valores secretos
COL-05|PI4-Mobile|3.8|P0|2026-12-28|2026-12-30|COL-04|Preparar build único de entrega móvel|Defeitos bloqueantes resolvidos; Um artefacto por plataforma contém ambos os perfis; Mesma versão instalada e testada com ambos os perfis em coordenação com CLI-05
CLI-05|PI4-Mobile|3.8|P0|2026-12-28|2026-12-30|CLI-04|Fechar documentação e aceitação clínica do build único|Manual cobre criar e consultar encomendas e documentos; Evidências referem a mesma versão candidata coordenada com COL-05; Sem aplicação ou pacote separado para a clínica
WEB-09|PI4-Web|3.8|P0|2026-12-28|2026-12-30|WEB-08|Preparar pacote final web|Defeitos bloqueantes resolvidos; Build limpo e percursos principais verificados; Manual e evidências do backoffice, portal web da clínica e webpage preparados
WEB-10|PI4-Web|3.8|P0|2026-12-31|2027-01-03|DB-05,API-07,COL-05,CLI-05,WEB-09|Consolidar entrega PT3 e submissão Moodle|Pacotes dos quatro repositórios e relatório verificados; Demonstração e checklist final concluídas até 02/01 como meta interna; Submissão Moodle até 03/01/2027 às 23:55 Europe/Lisbon e comprovativo guardado pelo responsável a confirmar
'@ | ConvertFrom-Csv -Delimiter '|' -Header id,repo,activity,priority,start,target,dependencies,title,acceptance
$issues = @($rows | ForEach-Object {
    $a = $activities | Where-Object code -eq $_.activity
    [ordered]@{id=$_.id;repo=$_.repo;activity=$_.activity;priority=$_.priority;start=$_.start;target=$_.target;owners=$a.owners;dependencies=@($_.dependencies -split ',' | Where-Object {$_});title=$_.title;acceptance=@($_.acceptance -split '; ')}
})
$plan = [ordered]@{schemaVersion=1;organization='PI4-Catarina-Domingos';projectNumber=1;deadline='2027-01-03T23:55:00Z';activities=@($activities);issues=$issues}
$utf8 = New-Object Text.UTF8Encoding($true)
[IO.File]::WriteAllText((Join-Path $out 'plan.json'), ($plan | ConvertTo-Json -Depth 12), $utf8)
$lines = New-Object 'Collections.Generic.List[string]'
$lines.Add('# PI4 — proposta da Fase 3 — Produção')
$lines.Add('')
$lines.Add('Preparado em 05/11/2026. Proposta para aprovação; nenhuma alteração no GitHub executada. Datas de início anteriores a hoje são a referência oficial, não prova de trabalho concluído. Todas as Issues começam em Todo e sem assignee.')
$lines.Add('')
$lines.Add('## Evidência e limites')
$lines.Add('')
$lines.Add('O repositório local contém React 19, Vite 8 e Tailwind 4. src/App.tsx concentra modelos de clínicas, médicos, pacientes, encomendas, trabalhos, tipos, etapas, histórico e documentos, interfaces de backoffice/portal e simulação móvel. Usa estado React e dados de demonstração; login e recuperação são simulados. Não foi encontrada integração fetch nem persistência local. Os ecrãs não provam implementação de produção. A auditoria móvel de 05/11/2026 está documentada em MOBILE-AUDIT.md. API e Database estão vazios: não existe implementação para validar. Flutter único, criação de encomendas pela clínica e portal web da clínica são âmbito explícito aprovado; materiais, relatórios e notificações persistentes continuam por confirmar.')
$lines.Add('')
$lines.Add('A auditoria PI4-audit-20261104-123646.json confirma zero Issues e zero Milestones nos cinco repositórios originais àquela data, mas hasQueryFailures=true: falharam project.metadata, project.fields, project.items e organization.members. A consulta local adicional fornecida pelo utilizador confirma 19 campos e totalCount=0. Não se associam nomes da equipa a contas da auditoria ou a nomes fictícios do protótipo.')
$lines.Add('')
$lines.Add('## Arquitetura e consolidação')
$lines.Add('')
$lines.Add('Quatro repositórios: PI4-Web (backoffice, portal web da clínica e webpage institucional), PI4-API (autenticação e autorização centralizadas), PI4-Database (integridade e migrações) e PI4-Mobile (uma aplicação Flutter, login comum, interfaces COLABORADOR e CLÍNICA determinadas pela sessão). Não permitir mudança arbitrária de perfil. Guards de navegação não substituem autorização do backend.')
$lines.Add('')
$lines.Add('As 10 Issues móveis conservam IDs COL-01..05 e CLI-01..05 para rastreabilidade, agora todas em PI4-Mobile. Os prefixos identificam percursos de trabalho, não aplicações separadas. COL-01 define a base comum; CLI-01 prepara ecrãs em paralelo com fixtures; CLI-02 integra após ambas. COL-05 e CLI-05 coordenam build e aceitação da mesma versão. Mantêm-se as oito atividades, responsáveis, datas e 32 Issues; Milestones passam de 17 para 14.')
$lines.Add('')
$lines.Add('Estratégia, evidências, limites e riscos: [MOBILE-AUDIT.md](MOBILE-AUDIT.md). Nenhuma migração executada. Criação do destino e publicação futura exigem aprovação separada; o configurador não cria repositórios e rejeita destinos móveis antigos.')
$lines.Add('')
$lines.Add('## Milestones e cronograma oficial')
$lines.Add('')
$lines.Add('Uma Milestone por atividade e repositório participante: 8 atividades, 14 Milestones locais aos repositórios. Início na descrição; vencimento no último dia às 23:55 Europe/Lisbon. Todos os vencimentos ocorrem no horário de inverno (UTC). A entrega Moodle é 03/01/2027 às 23:55. Não criar uma Milestone global fictícia nem campos duplicados.')
$lines.Add('')
$lines.Add('| Atividade | Milestone | Responsáveis oficiais | Início | Fim | Repositórios |')
$lines.Add('|---|---|---|---|---|---|')
foreach ($a in $activities) {
    $repos = @($issues | Where-Object activity -eq $a.code | ForEach-Object repo | Sort-Object -Unique) -join ', '
    $lines.Add("| $($a.code) | PT3 $($a.code) — $($a.title) | $($a.owners) | $($a.start) | $($a.end) | $repos |")
}
$lines.Add('')
$lines.Add('## Issues propostas')
$lines.Add('')
$lines.Add('P0 = bloqueia o percurso essencial ou a entrega; P1 = necessário à entrega após a base funcional. Não são opções presumidas do campo Priority. Dependências são término–início e ligam as Issues pelos IDs abaixo; arranque de UI com fixtures permite trabalho paralelo antes da API. A integração inicia em 15/12 com API/BD e integra os clientes após 20/12. Critérios de aceitação são propostas técnicas inferidas do protótipo, sujeitas a validação funcional.')
foreach ($repo in @('PI4-Web','PI4-API','PI4-Database','PI4-Mobile')) {
    $lines.Add(''); $lines.Add("### $repo"); $lines.Add('')
    $lines.Add('| ID | Atividade | Issue | Prioridade | Início | Fim | Depende de |')
    $lines.Add('|---|---|---|---|---|---|---|')
    foreach ($i in @($issues | Where-Object repo -eq $repo)) { $lines.Add("| $($i.id) | $($i.activity) | $($i.title) | $($i.priority) | $($i.start) | $($i.target) | $($i.dependencies -join ', ') |") }
    $lines.Add('')
    foreach ($i in @($issues | Where-Object repo -eq $repo)) { $lines.Add("**$($i.id)** — $($i.acceptance -join '; ')."); $lines.Add('') }
}
$lines.Add('## Campos do Project')
$lines.Add('')
$lines.Add('| Campos existentes | Tratamento proposto |')
$lines.Add('|---|---|')
$lines.Add('| Title, Repository, Milestone | Derivados das Issues; Milestone atribuída pela API de Issues |')
$lines.Add('| Assignees | Vazio; usernames não confirmados |')
$lines.Add('| Status | Todo em itens novos; opção confirmada f75ad846; nunca repor estado de itens existentes |')
$lines.Add('| Start date, Target date | Datas propostas por Issue; confirmar tipo DATE por consulta antes de executar |')
$lines.Add('| Priority | Opções desconhecidas: não escrever. P0/P1 ficam no corpo da Issue até mapeamento confirmado |')
$lines.Add('| Size | XS/S/M/L/XL confirmados, mas sem estimativa da equipa: não preencher |')
$lines.Add('| Estimate, Iteration | Não preencher sem unidade, estimativas e ciclos confirmados |')
$lines.Add('| Labels | Preservar; não criar etiquetas só para repetir atividade ou prioridade |')
$lines.Add('| Linked pull requests, Reviewers, Parent issue, Sub-issues progress, Created, Updated, Closed | Preservar campos nativos e valores automáticos; não fabricar hierarquias |')
$lines.Add('')
$lines.Add('Atividade e responsáveis oficiais constam da Milestone e do corpo. Dependências ficam no corpo como links, sem criar campo Dependencies ou relações nativas de bloqueio nesta proposta. Nenhum campo/opção é criado, renomeado ou removido. O script volta a consultar IDs, tipos e opções reais; não reutiliza IDs presumidos.')
$lines.Add('')
$lines.Add('## Decisões pendentes e riscos de calendário')
$lines.Add('')
$lines.Add('- Aprovar decomposição, prioridades e datas internas; confirmar progresso real desde 26/10 e capacidade da equipa antes de assumir que a meta de 15/11 é viável.')
$lines.Add('- Confirmar opções de Priority e eventual mapeamento P0/P1. Sem isso o script deixa Priority intacto; confirmar estimativas e ciclos antes de preencher Size/Estimate/Iteration.')
$lines.Add('- Confirmar usernames de Ana, Caló, Dinis, Daniel e Silva, divisão de Todos e responsável pela submissão Moodle. Este script nunca atribui utilizadores, mesmo após confirmação; a atribuição será uma ação separada aprovada.')
$lines.Add('- Validar âmbito com o laboratório: modelo de documentos, estados/transições, necessidade de notificações, relatórios e materiais. As interfaces PT2 são evidência de intenção, não requisitos aprovados completos.')
$lines.Add('- Confirmar acesso já disponibilizado ao DIESTGV, tecnologia real dos outros repositórios, plataformas móveis de entrega e alojamento da webpage. As Issues de implementação futura não autorizam alterações atuais de autenticação, permissões ou segurança.')
$lines.Add('- Confirmar que conteúdos e webpage ficam em PI4-Web; dependências API/BD são o caminho crítico. Existe pouca margem entre 20/12 e 27/12; reservar disponibilidade da equipa no período festivo.')
$lines.Add('')
$lines.Add('## Execução, validação e referências')
$lines.Add('')
$lines.Add('Consultar README.md nesta pasta para comandos, garantias, limitações e testes. plan.json é a fonte dos títulos, datas, corpos e dependências. O gerador local scripts/New-PI4Phase3Plan.ps1 permite reproduzir este relatório e o plano; não o executar depois de editar manualmente o JSON sem reconciliar essas alterações.')
$lines.Add('')
$lines.Add('Referências técnicas verificadas: [Milestones REST](https://docs.github.com/en/rest/issues/milestones), [Issues REST](https://docs.github.com/en/rest/issues/issues), [Projects GraphQL](https://docs.github.com/en/graphql/reference/projects). A ajuda local do GitHub CLI 2.103.3 foi consultada. Nenhum endpoint de escrita foi executado contra GitHub nesta preparação.')
[IO.File]::WriteAllText((Join-Path $out 'REPORT.md'), ($lines -join "`r`n"), $utf8)
Write-Host "Prepared $($issues.Count) issues in $out"

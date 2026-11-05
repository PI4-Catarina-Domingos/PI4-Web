# Auditoria móvel e proposta de consolidação — 05/11/2026

## Evidência apenas em leitura

O conector GitHub devolveu 404; a CLI existente conseguiu consultar a organização por GET, sem alterar autenticação. Não se interpretou o erro do conector como ausência de código.

| Repositório | size | branches / tags | commits | contents |
|---|---|---|---|---|
| PI4-Mobile-Colaborador | 0 | [] / [] | 409: Git Repository is empty | 404: This repository is empty |
| PI4-Mobile-Clinica | 0 | [] / [] | 409: Git Repository is empty | 404: This repository is empty |
| PI4-API | 0 | [] / [] | 409: Git Repository is empty | 404: This repository is empty |
| PI4-Database | 0 | [] / [] | 409: Git Repository is empty | 404: This repository is empty |

Consultas: `GET repos/PI4-Catarina-Domingos/{repo}`, e listas paginadas `/branches`, `/tags`, `/commits`, `/contents`. Ambos os móveis estão não arquivados; `default_branch=main` é metadado, não uma branch existente. Último pushed_at: colaborador 2026-11-04T11:46:21Z; clínica 2026-11-04T11:46:57Z. Não há ficheiros, implementação Flutter ou histórico alcançável para comparar. Não se pode confirmar trabalho não publicado noutros computadores ou commits apagados/inacessíveis.

A cópia local `D:/GitHub/PI4-Mobile-Clinica` contém apenas `.git`, sem ficheiros versionados nem commits em qualquer ref local; HEAD aponta para main ainda sem commit, origin/main ausente. A leitura Git usou uma exceção de diretório apenas no processo, sem escrever configuração. Não foi localizada cópia do colaborador na raiz D:/GitHub. PI4-Mobile devolveu 404 pela CLI: destino não disponível para esta conta, não criado nesta tarefa.

## Arquitetura aprovada e desenho proposto

- PI4-Mobile: um projeto Flutter, ponto de entrada, sessão e cliente HTTP comuns. Módulos funcionais colaborador e clínica partilham modelos, componentes e tratamento de erros; uma versão de aplicação por plataforma.
- Sessão obtida na API: identidade, perfil e associação à clínica. Navegação deriva dessa sessão; não há seletor de perfil. Expiração/revogação bloqueiam rotas; logout ou troca de conta limpam dados em memória/cache. Perfil desconhecido falha fechado.
- COLABORADOR: consultar trabalhos, assumir, iniciar, pausar, retomar, concluir, encaminhar etapas, histórico e documentos autorizados.
- CLÍNICA: criar e consultar encomendas e trabalhos, acompanhar estados e documentos autorizados.
- PI4-API autentica e autoriza cada operação e cada recurso, incluindo acesso direto por ID e download. Ocultar um botão não concede segurança. A clínica de uma encomenda deriva da sessão; parâmetros de cliente não podem conceder acesso a outra clínica.
- PI4-Database suporta utilizadores/perfis/associações, integridade da encomenda e trabalhos, histórico, documentos e criação transacional/idempotente. São requisitos futuros: os repositórios API/BD não contêm implementação auditável.
- PI4-Web mantém explicitamente backoffice, portal web autenticado da clínica (incluindo criar encomendas) e webpage institucional. Web e móvel usam o mesmo contrato e regras da API.

## Consolidação proposta, não executada

1. Antes de qualquer migração, repetir inventário remoto de refs, commits e ficheiros e confirmar trabalho local não publicado com a equipa. Registar SHAs e proprietários dos contributos; não incluir segredos nos artefactos.
2. Se as origens continuarem vazias, não há histórico a importar. Após aprovação específica, disponibilizar PI4-Mobile e iniciar uma única base Flutter. Manter os dois repositórios antigos intactos; não arquivar, eliminar nem renomear.
3. Se surgirem commits, preparar cópias de trabalho isoladas e bundles de todas as refs das duas origens, verificar os bundles e guardar inventário de SHAs. Não modificar os checkouts de origem. Preservar branches/tags sob namespaces distintos (origem-colaborador e origem-clinica) para evitar colisões.
4. Escolher a base apenas depois de comparar código e dependências. Se houver ancestral comum, fazer integração normal; com histórias independentes, propor merge com os dois pais, sem squash, preservando os commits originais. Resolver conflitos numa branch de integração e registar decisões por ficheiro. Não usar cópia de ficheiros ou cherry-pick como única preservação de histórico.
5. Validar alcançabilidade dos SHAs preservados, diferenças de código, testes Flutter, builds e os dois perfis. Rever identificadores Android/iOS, assets, licenças, dependências e configurações de publicação sem mudar credenciais. Apresentar diff e inventário para aprovação antes de qualquer push ou criação remota.
6. Publicar apenas refs explicitamente revistas, nunca mirror/force sobre destino existente. Conservar bundles e origens como recuperação; em falha interromper, sem rollback destrutivo. O configurador PT3 não executa migração nem cria repositórios.

## Riscos e condições de aprovação futura

O estado vazio pode mudar após esta auditoria. Trabalho local não publicado exige recolha antes de decidir que nada há a preservar. Um 404 no destino não prova inexistência universal. A ausência de backend implementado torna autenticação, isolamento e criação de encomendas o caminho crítico; mocks não comprovam segurança. Definir contrato primeiro, testar acessos cruzados, manipulação de perfil/IDs, expiração, repetição de pedidos e concorrência.

As datas oficiais mantêm-se, apesar do âmbito agora explícito. A equipa deve confirmar capacidade, plataformas alvo e progresso real; a integração no período festivo tem pouca margem. COL-01 e CLI-01 trabalham em paralelo com contrato comum; COL-05 e CLI-05 fecham a mesma versão, sem dependência circular.

Os IDs COL/CLI permanecem estáveis no plano. Antes de uma futura aplicação, verificar se foram entretanto criadas Issues nas origens; nesse caso interromper e propor reconciliação manual aprovada, sem duplicar nem transferir automaticamente. A idempotência por marcador é por repositório, não entre repositórios.

Nesta revisão só se alteraram artefactos locais de planeamento. Não houve Apply, criação de Issues, migração, alterações de permissões/credenciais ou mudanças remotas.

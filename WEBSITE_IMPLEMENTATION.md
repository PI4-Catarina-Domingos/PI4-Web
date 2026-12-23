# Website e direção de movimento

## Publicar no ambiente local

Em `PI4-Web`, executar `npm ci` e `npm run dev`. O Vite usa a porta 8443 por omissão e encaminha `/api` para Django local. Para ensaios, confirmar que **o Django aponta para PostgreSQL isolado com dados sintéticos** e a migration 015 (`015_site_revisions.sql`, após `014_patient_details_odontogram.sql`). Um endereço local no browser, por si só, não identifica a base usada pela API.

1. Abrir `/admin` com uma conta administrativa e selecionar **Website**. O formulário começa com uma versão mínima quando ainda não existe uma revisão.
2. Em **Identidade e SEO**, preencher o nome, o título e a descrição. O PNG aprovado mantém-se até se fornecer outro logótipo. A troca de logótipo requer validação visual.
3. Adicionar as secções e os elementos pela ordem de leitura. Manter **Início** em primeiro lugar para a composição com a coroa. Usar **Subir** e **Descer** para alterar a ordem. Uma secção oculta continua no rascunho e no histórico. O visitante não recebe o seu conteúdo nem os ficheiros usados apenas nessa secção.
4. Adicionar apenas media institucionais autorizados e sem identificadores, documentos clínicos ou metadados pessoais. Dar uma descrição acessível a cada ficheiro. Antes de carregar vídeos, incluir legendas quando houver discurso e disponibilizar uma transcrição no texto. Para ligações usar HTTPS, `tel:` sem espaços ou `mailto:` simples.
5. Usar **Pré-visualizar** para conferir o rascunho no mesmo componente da página pública. A pré-visualização usa endpoints administrativos para os ficheiros e impede sair do editor pelos links do website. Fechar com Escape ou **Fechar**.
6. Escolher **Guardar rascunho** antes de mudar de área. As alterações em edição ficam na memória do separador. A publicação exige uma revisão guardada. Se outra pessoa tiver alterado o conteúdo, copiar o texto pendente para um local de trabalho autorizado antes de **Recarregar**, que substitui a edição local pela última revisão.
7. Confirmar a publicação apenas no ambiente autorizado. Verificar a página inicial em `/` ou `/website`. Para corrigir uma publicação, consultar uma revisão no histórico, restaurá-la como rascunho, verificar e publicar de novo. O restauro mantém o histórico.
8. Sem publicação, a página mostra a identidade base, a ilustração e os acessos. Em caso de falha do serviço, permite repetir a leitura. A publicação inicial de serviços, contactos, horários, pessoas e trabalhos depende dos conteúdos aprovados pelo laboratório. Não há formulário público de mensagens sem requisitos de tratamento confirmados.

## Contrato usado pelo React

| Operação | Endpoint relativo | Dados |
| --- | --- | --- |
| Ler o conteúdo público | `GET /api/v1/public/site` | `data` contém a última publicação visível ou `null`. O pedido não envia credenciais. |
| Ler o editor | `GET /api/v1/admin/site` | `data` com `version`, `publishedVersion`, `history` e `content`. |
| Gravar | `POST /api/v1/admin/site` | `version` atual e `action`. Para `save` juntar `content`. Para `restore` juntar `sourceVersion`. `publish` publica a versão guardada. Um conflito devolve HTTP 409. |
| Consultar uma revisão | `GET /api/v1/admin/site/revisions/{version}` | Documento de conteúdo, incluindo secções ocultas. |
| Carregar media | `POST /api/v1/admin/site/media` | FormData com um campo `file`. Máximo de 4 MiB por ficheiro. JPEG, PNG, WebP, MP4 ou GLB. |
| Pré-visualizar media | `GET /api/v1/admin/site/media/{uuid}` | Requer sessão administrativa. |
| Ler media publicados | `GET /api/v1/public/media/{uuid}` | Apenas ficheiros referenciados na publicação visível. |

Os tipos de conteúdo e os limites de edição ficam em [content.ts](src/website/content.ts). A API valida novamente o documento. O site trata os campos como texto simples. O controlo de sessão e CSRF passa pelo cliente administrativo comum. Os ficheiros GLB ficam disponíveis por transferência explícita. Não há um modelo dentário 3D aprovado no repositório. A coroa de [SculpturalTooth.tsx](src/website/SculpturalTooth.tsx) é uma ilustração SVG.

## SEO e validação

Por omissão, o build inclui `noindex, nofollow` e `robots.txt` com bloqueio total. Também em Vercel Preview. Manter estes ambientes com controlo de acesso no fornecedor. As diretivas para motores de pesquisa são públicas.

Quando houver autorização de publicação e domínio confirmado, definir **apenas no build público** `PI4_PUBLIC_INDEX=true` e `PI4_SITE_ORIGIN` com a origem HTTPS em minúsculas, sem barra final, caminho ou parâmetros. O Vite gera o URL canónico, Open Graph, `robots.txt` e `sitemap.xml` com a página raiz. A configuração base do título, favicon, imagem e descrição vem de [site.json](.figma/make/site.json). O React atualiza os metadados com a última publicação. Robôs sem JavaScript leem os valores do build. Para alterar a prévia estática de partilha também é necessário atualizar esse ficheiro e refazer o build. A rota desconhecida usa a página 404 existente.

As verificações locais usam Node 24 e as dependências do projeto.

```powershell
node test/website.mjs
node test/website-seo.mjs
node src/website/brand/generate.mjs
```

O primeiro teste usa uma API simulada em memória para navegar pelo editor e pelo website. O segundo testa a configuração de indexação em três builds em memória com origem sintética. O último compara as três provas com a geometria e o lettering do original de Ana Costa. Ver [manual de marca](public/brand/MANUAL.md).

## MOTION-01 · Storyboard proposto

**DENTAL COUTURE — THE ART OF THE BITE.** Uma linha de desenho abre a coroa. A mesma linha orienta o olhar entre uma encomenda, o trabalho no laboratório e a consulta na clínica. A escala e os reflexos do conceito *Renaissance World Tour* inspiram a luz e o ritmo. A direção usa imagem própria, sem incorporar filmagens do espetáculo, marcas de terceiros ou música protegida.

Proposta de montagem de 60 segundos para rever após a estabilização das interfaces. Capturar o percurso com uma única encomenda sintética e contas de teste separadas. A indicação **Demonstração com dados sintéticos** acompanha os planos de operação. Gravar o editor e a publicação apenas no ambiente isolado.

| Tempo | Plano real a captar | Movimento e passagem |
| --- | --- | --- |
| 00–05 s | Página inicial em negro. Pormenor da coroa, traço de registo e etiqueta Dental Couture. | Abrir sobre a linha já animada no SVG. Deslocar o cursor ligeiramente para revelar o volume. |
| 05–10 s | Alternar **Ver malha CAD** e **Ver cerâmica**. Manter visível a indicação de estudo ilustrativo. | Passar da grelha cromada para a porcelana. Corte na linha horizontal da página. |
| 10–17 s | Backoffice, **Website**. Mostrar a ordem das secções, guardar um rascunho de ensaio e abrir a pré-visualização. | Unir o perfil da coroa à mesma forma no site. Mostrar a identificação do rascunho. |
| 17–24 s | **Pedidos**, ação **Nova encomenda** e detalhe da encomenda de teste após criação. | Corte direto entre campos já preenchidos e a referência gerada. Evitar credenciais, nomes reais e janelas do sistema. |
| 24–32 s | **Trabalhos** no Backoffice e fila do flavor Android **colaborador** com o trabalho elegível. | Alinhar a referência entre desktop e telemóvel. Cortar no gesto de assumir e iniciar a etapa. |
| 32–39 s | App Colaborador, pausa, retoma e conclusão da etapa de ensaio. | Reter cada mudança de estado até ser legível. Preservar a ordem e as confirmações reais do servidor. |
| 39–46 s | Portal `/clinic` e flavor Android **clinica**. Abrir a mesma encomenda da clínica de teste. | Mudar de enquadramento pela referência comum. Mostrar apenas o estado disponibilizado à clínica. |
| 46–53 s | **Relatórios** no Backoffice. Aplicar um filtro que inclua os dados de ensaio. | Corte do período selecionado para o resultado. Conservar a autoria do módulo na ficha técnica. |
| 53–60 s | Regresso à página inicial. Usar o PNG aprovado e fechar com **PRECISION HAS A SHAPE.** | Fazer a linha desaparecer em 12 fotogramas e sustentar a assinatura durante dois segundos. |

### Captação e montagem

- Capturar o desktop a 1920 × 1080 ou superior e Android à resolução nativa. Proposta de sequência a 30 fps. Preservar as proporções dos ecrãs e deixar dois segundos antes e depois de cada gesto para a montagem.
- Usar preto `#090909`, porcelana `#F4F0E7`, chrome `#C5CBD1` e champanhe `#BBA17C`. Manrope para títulos, IBM Plex Mono para tempos e referências, Georgia para o acento editorial quando a licença de utilização o permitir. Não alterar o lettering do logótipo.
- Usar cortes diretos nas ações, transições de 8 a 12 fotogramas entre superfícies e revelações de texto de 18 a 24 fotogramas. Evitar movimentos de câmara durante a leitura. Para uma versão com movimento reduzido, captar com a preferência de sistema ativa e usar cortes simples.
- O SVG e o PNG institucional já estão disponíveis. As três variantes vetoriais são provas. Reservar a eventual substituição por um modelo 3D real ou fotografia para materiais com autoria e autorização confirmadas. O odontograma em avaliação fica fora da demonstração clínica.
- Criar uma faixa original de som ou usar gravações com licença documentada. Manter uma versão sem música e preparar legendas para qualquer locução. Registar autoria das interfaces, SVG e som nos créditos. Rever todos os fotogramas para ocultar tokens, contactos, notificações pessoais, endereços técnicos e informação identificável.
- A montagem final e a exportação aguardam a estabilização e a validação visual das interfaces.

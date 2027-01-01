# Dental Couture · The Art of the Bite

A entrada normal lê apenas a revisão publicada de /api/v1/public/site. A rota /website?estudo=couture mostra uma amostra editorial identificada e independente. Não consulta a API, não lê rascunhos e não representa informação aprovada.

## Edição

Em Website no Backoffice, usar **Completar capítulos Dental Couture** para acrescentar ao rascunho os tipos em falta, sem substituir textos existentes. As secções ocultas permanecem intactas. Rever duplicações antes de as reativar. Ordenar Início em primeiro lugar para a capa. O primeiro elemento de Início com uma ligação válida na primeira posição define o botão da capa. Os elementos seguintes podem destacar serviços.

| Tipo no CMS | Capítulo | Conteúdo |
|---|---|---|
| Início | The Bite | Título, subtítulo, ação e destaques |
| O laboratório | The Lab | História, missão, visão, valores e fotografias |
| Serviços | The Craft | Especializações, trabalhos, materiais e acabamentos |
| Processo | The Process | Sequência editável por posição dos elementos |
| Tecnologia | The System | PI4, processos digitais e equipamentos confirmados |
| Experiência | The Experience | Modelo ilustrativo e galeria autorizada |
| Equipa | The People | Nomes, funções, biografias e retratos |
| Contactos | Let’s Talk | Contactos, redes e ligação ao Portal |

Tecnologia e Experiência reutilizam os identificadores materiais e portfólio do contrato (materials e portfolio). A assinatura é a do componente LaboratoryLogo. O campo logo serve como imagem de partilha. A interface suporta imagens, MP4 e transferência de GLB aprovados. Não executa cenas ou shaders do utilizador. A pré-visualização usa as rotas administrativas existentes. Publicar apenas após aprovação. Restaurar pela lista de versões, verificar o rascunho recuperado e publicar novamente quando autorizado.

## Escultura

A geometria original em studio.ts usa uma superfície radial com cúspides, perfis de revolução e uma hélice tubular. A iluminação de estúdio usa uma textura gerada em memória, três fontes de luz e materiais físicos Three.js. Não há ficheiros clínicos ou malhas de terceiros. O modelo não serve para planeamento clínico.

Piece.tsx importa o motor por proximidade visual e desenha por eventos. A separação responde à deslocação até intervenção manual. Os controlos nativos permitem usar teclado e toque. O modo de movimento reduzido desliga a reação ao ponteiro, separação automática, transição e animações de entrada. Sem WebGL2 as fotografias de renderização estáticas preservam as duas vistas. A alternativa não simula rotação.

## Reprodução local

Com Node 24, executar npm ci, npx tsc --noEmit, npm run build, node test/website.mjs, node test/website-seo.mjs, node test/staging-routes.mjs e node test/couture.mjs. PI4_CHROMIUM permite indicar o Chromium instalado e PI4_OUT permite guardar capturas. Para regenerar os dois WebP executar node test/render-piece.mjs. Os testes isolam a API. Não enviam ficheiros a R2.

Antes da publicação institucional, confirmar com a cliente os textos, a descrição das etapas, serviços e equipamentos, funções, direitos de imagem, contactos e dados de partilha. Não foi criado formulário de contacto. Sem alterações ao backend, D03, odontograma ou aplicações móveis.

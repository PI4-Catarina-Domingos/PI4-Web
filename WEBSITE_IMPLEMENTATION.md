# Website público — Dental Form

## Implementação

- Rota: `/website` (também aceita `/website/`).
- Checkpoint prévio: `d2e362b`; árvore de trabalho limpa antes da implementação.
- Criados: `src/website/PublicWebsite.tsx`, `src/website/SculpturalTooth.tsx`, `src/website/website.css` e este relatório.
- Modificados: `src/main.tsx` (seleção de rota com lazy loading) e uma inicialização de estado em `src/App.tsx` (link `/?area=clinica` para a perspetiva demonstrativa existente).
- Sem dependências adicionadas, componentes eliminados, commits ou publicação.
- `src/index.css`, configuração Vite e marcação das três interfaces existentes preservados.

## Experiência

Sete secções, navegação por âncoras, menu mobile com Escape e retorno de foco, skip link, foco visível, SVG acessível, movimento reduzido e carregamento separado dos novos estilos/componentes.

Composição dentária SVG 2.5D ilustrativa, resposta limitada ao cursor com interpolação CSS, revelação editorial, desenho progressivo de linhas CAD, alternância cerâmica/malha, feedback de links e botões e alternância de superfícies preto/marfim. Sem scroll hijacking ou bibliotecas de animação.

Manrope e IBM Plex Mono reutilizam o carregamento existente. LEMON MILK não existe no repositório; os títulos usam Manrope com acentos editoriais em Georgia. Não foram adicionadas fotografias ou modelos fictícios do laboratório.

As categorias públicas correspondem a exemplos existentes em `initialJobTypes`, sem as tratar como catálogo confirmado. Serviços e processo estão identificados como ilustrativos. Os contactos encontrados pertencem a contas e clínicas de demonstração; não foram publicados como contactos do laboratório.

## Verificação executada

- `npm.cmd run build`: passou após as alterações finais; website em chunk JS e CSS separados.
- `npx.cmd tsc --noEmit`: passou.
- `git diff --check`: passou.
- HTTP no servidor Vite local: `/website`, `/website/`, `/` e `/?area=clinica` responderam 200.
- Revisão do diff: nenhuma alteração à marcação ou CSS das interfaces existentes; sem eliminação de componentes.
- Não existe script de testes no package.json.

HTTP 200 confirma o serviço das rotas, não a renderização ou interação no browser. O browser integrado devolveu `Browser is not available: iab`. Não foram executados testes visuais a 1440, 1024, 768 e 390 px, nem testes interativos de teclado, menu, materiais ou regressão visual. Os breakpoints e comportamentos estão implementados, mas precisam dessa validação.

## Pendências e integração

- Validar serviços, processo e contactos com o laboratório.
- Executar QA visual e de acessibilidade nos quatro tamanhos pedidos.
- Confirmar a direção escultórica com a cliente; o SVG é uma interpretação artística, não um modelo anatómico validado.
- O Portal continua a ser uma demonstração, sem autenticação de produção. O parâmetro apenas seleciona a perspetiva existente.
- Em alojamento futuro, configurar fallback SPA para `/website`; nenhuma configuração de publicação foi alterada.
- Avisos de build provêm da configuração Vite existente: `__dirname` e import JSON sem atributos poderão exigir adaptação a um futuro carregador nativo.
- As fontes continuam dependentes do Google Fonts, tal como no projeto inicial.

Para iniciar localmente em PowerShell: `npm.cmd run dev`, depois abrir `http://localhost:8443/website`.

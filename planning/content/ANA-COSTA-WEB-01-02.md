# WEB-01 / WEB-02 — inventário e preparação de conteúdos

Estado: inventário e rascunhos preparados em 02/12/2026. Conteúdo factual por validar com o laboratório antes da publicação. O prazo original indicado (15/11/2026) já passou.

## Fontes locais observadas

- O protótipo identifica a marca como «Atelier» e usa «Laboratório dentário»; o login contém a frase «Precisão digital e mestria manual, coordenadas num único sistema de produção.»
- A interface já usa os termos «encomendas», «trabalhos», «etapas» e «clínicas».
- O protótipo tem amostras de tipos de trabalho e clínicas, mas as próprias interfaces identificam vários registos como demonstrativos. Esses dados não são fonte oficial para o site.
- A paleta e as famílias tipográficas foram documentadas em `../../public/brand/MANUAL.md`.

## Inventário do website institucional

| Área | Material necessário | Estado |
| --- | --- | --- |
| Página inicial | Proposta de valor, chamada para contacto, imagem hero | Rascunho de posicionamento; falta validar a proposta e imagem |
| Laboratório | História, localização, capacidade e equipa | Falta informação factual aprovada |
| Serviços | Lista, descrição e limites de cada serviço | Falta validação do laboratório; os tipos do protótipo não contam como catálogo oficial |
| Equipa | Nomes, funções e mini-biografias | Falta aprovação das pessoas identificadas |
| Contactos | Telefone, email, morada, horário e mapa | Falta confirmação oficial |
| Trabalhos / galeria | Fotografias, descrição e contexto clínico | Nenhuma fotografia com autorização documentada foi fornecida |
| Recursos gráficos | Logótipo, favicon, ícone, ilustrações e imagens de apoio | Pacote de marca criado; fotografia editorial pendente |
| Acessibilidade | Textos alternativos, contraste, foco, navegação e mobile | Textos alternativos base preparados; revisão visual do site pendente |
| Metadados | Título, descrição, idioma e partilha social | Depende do nome oficial e do texto institucional final |

## Texto institucional — proposta para revisão

**Título:** Prótese dentária, com precisão e atenção ao detalhe.

**Introdução:** O Atelier é um laboratório dentário. A equipa combina ferramentas digitais e trabalho técnico cuidado para apoiar clínicas e profissionais de medicina dentária.

**Chamada:** Fale connosco sobre um trabalho ou esclareça uma questão com a equipa.

**Nota editorial:** Este é um rascunho de posicionamento inspirado no protótipo, não uma afirmação validada sobre serviços, tecnologia, prazos, certificações ou capacidade produtiva. O laboratório deve aprovar ou substituir o texto antes de publicar.

## Texto de interface e nomenclatura

- Usar «encomenda» para o registo que agrupa um ou mais trabalhos.
- Usar «trabalho» para cada peça/serviço técnico associado à encomenda.
- Usar «etapa» para cada passo do fluxo de produção.
- Usar «clínica» para a entidade cliente.
- Evitar alternar com «pedido», «job», «work» ou «fase» nos rótulos da interface, salvo em contratos técnicos/API.

## Textos alternativos preparados

- Assinatura horizontal: `Atelier — Laboratório Dentário`.
- Símbolo de marca: `Símbolo do Atelier` quando a marca for conteúdo; `alt=""` quando for apenas decorativo junto do nome visível.
- Fotografia de trabalho: descrever apenas a peça e o enquadramento visível; não incluir nomes, identificadores, clínica, paciente ou inferências clínicas. O texto só é criado depois de receber a fotografia autorizada e o contexto permitido.
- Ilustração decorativa: `alt=""`.

## Formatos e publicação de imagem

- Logótipo, favicon e ilustrações: SVG como original escalável; PNG sRGB para plataformas que não aceitem SVG.
- Fotografias do site: preferir AVIF ou WebP para entrega e manter um original autorizado; preparar JPG/PNG de fallback apenas se a plataforma o exigir.
- Não publicar imagens clínicas antes de confirmação documental de autorização, âmbito, canais e prazo de utilização.
- Não incluir metadados pessoais em nomes de ficheiro nem em texto alternativo.

## Confirmações ainda necessárias

1. Nome comercial oficial e aprovação do rascunho institucional.
2. Serviços efetivamente prestados e descrições que podem ser divulgadas.
3. Contactos, morada, horário e localização a publicar.
4. Nomes/funções da equipa e autorização para os apresentar.
5. Ficheiros de fotografia autorizados, respetivo âmbito e créditos.
6. Validação da identidade visual e dos assets gerados com a equipa.

Até essas confirmações, o pacote gráfico pode ser revisto localmente, mas os conteúdos institucionais não devem ser publicados como definitivos.

## Pesquisa pública preliminar (02/12/2026)

A pesquisa encontrou um perfil público da [Aesthetics DesignLab](https://pt.linkedin.com/in/aesthetics-designlab-02873039a), que se descreve como laboratório de prótese dentária em Viseu, e registos empresariais com moradas para essa sociedade ([Iberinform](https://www.iberinform.pt/empresa/24756729/aesthetics-design-lab-nf-and-cs-lda)). O projeto usa «Atelier» no protótipo, e as fontes públicas consultadas não confirmam que sejam a mesma entidade. Não importei serviços, moradas ou contactos desses registos para os conteúdos do projeto.

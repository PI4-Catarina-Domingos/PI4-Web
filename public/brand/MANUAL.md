# Laboratório de Prótese Dentária Catarina Domingos

## Assinatura

Usar `catarina-domingos.png` com as proporções originais. Em superfícies escuras, usar a variante dourada com lettering branco, transparente. O favicon `catarina-domingos-icon.png` usa o símbolo do PNG aprovado.

## Cores

| Nome | HEX |
| --- | --- |
| Preto | `#090909` |
| Grafite | `#262626` |
| Champanhe | `#BBA17C` |
| Chrome | `#C5CBD1` |
| Porcelana | `#F4F0E7` |

## Tipografia

- Títulos, texto corrido e interface: Manrope, pesos 400–800.
- Metadados, códigos e etiquetas técnicas: IBM Plex Mono, pesos 400–600.
- Se as fontes não estiverem disponíveis, usar Arial como alternativa sans-serif e monospace do sistema para metadados.

## Imagens e acessibilidade

- Não publicar fotografias de pacientes ou trabalhos clínicos sem autorização documentada e metadados de consentimento verificados.
- Escrever texto alternativo que descreva a informação visual relevante; usar `alt=""` para decoração.
- Verificar contraste de texto e foco visível em cada aplicação da paleta.


## Provas de cor de Ana Costa

Os três originais de Ana Costa em `1x/` foram preservados. Os ficheiros com «preto» e «branco» no nome incluem um retângulo opaco. As provas transparentes partem de `1x/LogoPI4.trans.svg`, revisão `6d05faf`. O PNG permanece disponível para fundos claros e Open Graph. O PNG e o ícone são guardados diretamente no Git.

As variantes branca, preta e dourada com lettering branco encontram-se em `src/website/brand/`, com import explícito de dourado-branco.svg pelo componente LaboratoryLogo. Abrir `src/website/brand/index.html` localmente para comparar as cores. O gerador preserva o viewBox, os cinco traçados, o texto e as posições das letras. O gradiente dourado foi mantido na variante a duas cores.

- Depois de `npm ci`, executar `node src/website/brand/generate.mjs` para verificar as três provas. Usar `--write` apenas para regenerar os derivados a partir do original.
- Pedir à autora uma exportação com o texto Candara convertido em curvas, para conservar o lettering também em dispositivos sem essa fonte. Conferir a margem, o contraste e a legibilidade em mobile, Web, Portal e Backoffice com a autora.
- Rever a assinatura em cada fundo com a autora antes da publicação. Manter a proporção original. Os ícones Android e os ecrãs de arranque ficam intactos.

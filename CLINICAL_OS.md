# Clinical OS · Backoffice

Base Web 8414103, sobre Dental Couture #7. Comparar apenas os commits seguintes. Integrar primeiro o #7 e confirmar o destino deste PR. Não há alterações ao conteúdo público, contratos de encomendas, identificadores, bases de dados ou aplicações móveis.

## Superfícies

- clinical.css limita os estilos à aplicação privada e ao acesso. IBM Plex Mono local em referências, dimensões de leitura comuns para títulos, filtros, ações, tabelas, cartões, estados de foco e navegação. Conserva os componentes existentes e a identidade do laboratório.
- Clinical.tsx partilha painel lateral com dialog nativo e Escape, referência expansível e zona de ficheiros. As referências abreviadas são visuais. Os pedidos continuam a usar o UUID completo nas operações.
- O detalhe do pedido separa contexto e trabalhos. A execução mantém os valores enviados pelo servidor. O detalhe de trabalhos lê as etapas e o histórico sem expandir a tabela. Documentos privados usam a autorização original. O envio mostra um estado de espera até à resposta da API, sem percentagem estimada.
- Pacientes abre na pesquisa e listagem. A edição conserva os campos opcionais e as capacidades do servidor. Os dentes 4 e 5 decíduos são molares. As quatro silhuetas são ilustrações originais. A pré-visualização em Definições não grava dados.
- A minha conta está no rodapé da barra lateral. Permissões apenas para leitura. Alteração de credencial e encerramento das outras sessões exigem reautenticação. O login do Backoffice e o Portal oferecem recuperação. A página retira o fragmento da ligação antes de montar a interface. Sem armazenamento local do segredo.
- Depende de [PI4-Django #3](https://github.com/PI4-Catarina-Domingos/PI4-Django/pull/3) para as quatro novas ações. A preview Vercel é apenas do frontend e usa o proxy já existente. Usar as provas locais para a demonstração com API compatível. Não usar contas pessoais em testes.

## Validação

Com as dependências instaladas, executar npx tsc --noEmit, npm run build e os testes de CI. O teste test/chromium.mjs é iniciado pelo script Django scripts/test-core-postgres.py --final --chromium --web com os repositórios irmãos e PostgreSQL descartável. Exige Chromium em PI4_CHROMIUM e aceita PI4_BROWSER_OUT para capturas. Exercita a palavra-passe apenas em loopback com a conta sintética da fixture. A cobertura inclui navegação por perfil, os 52 códigos FDI, Escape, seleção com teclado e verificação de largura do documento.

Limites conhecidos incluem o aviso do módulo Three.js do website, ausência de teste físico e ausência de entrega SMTP real. As confirmações nativas de algumas operações existentes continuam ativas. Não há certificação de acessibilidade.


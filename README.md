# PI4-Web

Aplicação React/Vite do Sprint 1. A autenticação comunica com a API por cookies same-origin e não guarda password ou token no JavaScript.

## Executar localmente

1. Iniciar o serviço PI4-Django em `127.0.0.1:8000` com a configuração de desenvolvimento existente.
2. Na pasta desta aplicação executar:

```powershell
Set-Location D:\GitHub\PI4-Web
npm.cmd install
npm.cmd run dev
```

A aplicação fica disponível no servidor Vite configurado em `8443`. O proxy `/api` encaminha pedidos para `127.0.0.1:8000`. O website está em `/`, o backoffice em `/admin` e o Portal da Clínica em `/clinic`.

No Vercel, a primeira regra de `vercel.json` reserva `/api` e os seus descendentes com resposta de indisponibilidade. Na DEP-01, substituir essa regra por um proxy para a origem HTTPS confirmada do Django, preservando o caminho e a precedência sobre as rotas React.

```powershell
Set-Location D:\GitHub\PI4-Web
npm.cmd run build
npx.cmd tsc --noEmit
```

Ao abrir uma área reservada, o React chama `GET /api/v1/auth/session` para restaurar uma sessão válida. Login inválido mostra credenciais inválidas; sessão expirada volta ao formulário; falha de rede mostra indisponibilidade do servidor. Logout revoga a sessão e limpa o ecrã.

Os dados demonstrativos existentes não são dados reais da base. O perfil CLINIC reconhece a conta autenticada e a respetiva clínica, sem apresentar dados demonstrativos como se fossem reais.

## Encomendas

Estes componentes foram preservados para integração futura. O Backoffice administrativo usa o Django, que ainda não oferece estas rotas, e apresenta o estado de funcionalidade indisponível nesta configuração.

O formulário administrativo cria encomendas na API com nomes livres de médico e paciente, sem clínica e sem trabalhos iniciais. Erros de rede e de validação são apresentados no formulário. Após autenticar e ao recarregar, a interface lê até 20 resumos de encomendas; ao abrir uma encomenda, consulta o detalhe por ID. O detalhe pode ser aberto diretamente com `?orderId=<UUID>`.

No detalhe, é possível adicionar um trabalho escolhendo um tipo ativo do catálogo real. A API guarda o tipo e o snapshot das etapas. Estados de produção, prazos, prioridade, notas, documentos e associação de clínica pela interface ainda não são suportados e não devem ser tratados como persistidos. A API e o schema atuais são um incremento local de desenvolvimento, não uma integração aprovada para produção.

## Identidade visual e conteúdos

A assinatura institucional aprovada e o favicon estão em `public/brand/`. Os metadados são configurados em `.figma/make/site.json`. O inventário e os rascunhos de WEB-01/WEB-02 estão em `planning/content/ANA-COSTA-WEB-01-02.md`. Serviços, contactos, equipa e direitos de imagem permanecem pendentes de validação do laboratório; não publicar os rascunhos como factos aprovados.

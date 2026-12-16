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

## Backoffice e portal

O Django fornece os indicadores do Dashboard, a gestão de clínicas e as encomendas. O administrador pode registar médico e paciente por nome, escolher uma clínica ou associá-la depois, e adicionar trabalhos com os tipos ativos. Ao consultar um trabalho, as etapas são as capturadas na criação. A edição e a desativação do tipo preservam esse histórico. Pacientes são referências por encomenda.

O portal apresenta a ficha, os indicadores e as encomendas da clínica autenticada. Os comandos de execução e as transições operacionais permanecem indisponíveis na Neon.

Para validar o contrato HTTP e a navegação React em jsdom, instalar as dependências neste projeto e executar `python scripts/test-core-postgres.py --web` no ambiente virtual de PI4-Django. O teste utiliza Django e PostgreSQL isolados.

## Identidade visual e conteúdos

A assinatura institucional aprovada e o favicon estão em `public/brand/`. Os metadados são configurados em `.figma/make/site.json`. O inventário e os rascunhos de WEB-01/WEB-02 estão em `planning/content/ANA-COSTA-WEB-01-02.md`. Serviços, contactos, equipa e direitos de imagem permanecem pendentes de validação do laboratório; não publicar os rascunhos como factos aprovados.

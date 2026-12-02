# PI4-Web

Aplicação React/Vite do Sprint 1. A autenticação comunica com a API por cookies same-origin e não guarda password ou token no JavaScript.

## Executar localmente

1. Criar e migrar uma base PostgreSQL local `pi4_dev` no repositório PI4-Database.
2. Configurar a API com `DATABASE_URL` local e iniciar em `127.0.0.1:3001`.
3. Na pasta desta aplicação executar:

```powershell
Set-Location D:\GitHub\PI4-Web
npm.cmd install
npm.cmd run dev
```

A aplicação fica disponível no servidor Vite configurado em `8443`. O proxy `/api` encaminha pedidos para `127.0.0.1:3001`.

```powershell
Set-Location D:\GitHub\PI4-Web
npm.cmd run build
npx.cmd tsc --noEmit
```

Ao abrir a página, o React chama `GET /api/v1/auth/session` para restaurar uma sessão válida. Login inválido mostra credenciais inválidas; sessão expirada volta ao formulário; falha de rede mostra indisponibilidade do servidor. Logout revoga a sessão e limpa o ecrã.

Os dados demonstrativos existentes não são dados reais da base. O perfil CLINIC reconhece a conta autenticada e a respetiva clínica, sem apresentar dados demonstrativos como se fossem reais.

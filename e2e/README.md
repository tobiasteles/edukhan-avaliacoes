# Testes E2E (PowerShell)

Use **somente um banco de teste** (ex.: branch de teste no Neon): os testes criam e alteram dados.

```powershell
npm install
npx playwright install chromium
# .env.local deve apontar para o banco de TESTE (DATABASE_URL e AUTH_SECRET)
npm run db:push
$env:DEMO_PASSWORD="troque-por-uma-senha-de-teste"
$env:E2E_ADMIN_PASSWORD="troque-por-outra-senha-de-teste"
$env:ADMIN_PASSWORD=$env:E2E_ADMIN_PASSWORD
npm run seed:demo -- --clean
npm run seed:demo -- --yes
npm run admin:create -- admin.demo@edukhan.local "Admin Demo"
npm run test:e2e
```

Antes de cada nova rodada, repita o `--clean` e o `--yes` (as provas têm 2 tentativas por aluno).
Se você rodou os testes muitas vezes seguidas, o limite de tentativas de login pode bloquear por até 15 minutos.
Ao terminar: `npm run seed:demo -- --clean`, desative o admin de demonstração no painel e apague `codigos-demo.csv`.

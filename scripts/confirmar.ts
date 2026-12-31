/** Trava para scripts que mexem direto no banco: exige repetir o endereço dele. */
export function exigirConfirmacao(comando: string, efeito: string) {
  const banco = new URL(process.env.DATABASE_URL!).host;
  if (process.argv.includes(`--confirmar=${banco}`)) return;

  console.error(`\nBloqueado. Este comando ${efeito}`);
  console.error(`Banco que seria afetado: ${banco}`);
  console.error(`\nSe for mesmo isso que você quer:\n  npm run ${comando} -- --confirmar=${banco}\n`);
  process.exit(1);
}

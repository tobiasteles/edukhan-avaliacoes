// Uso: ADMIN_PASSWORD='senha-forte-aqui' npm run admin:create -- email@dominio.com "Nome Completo"
import { randomUUID } from "node:crypto";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD ?? "";
  const email = (emailArg ?? "").trim().toLowerCase();
  const name = nameParts.join(" ").trim() || "Administrador";

  if (!email.includes("@") || password.length < 10) {
    console.error('Informe e-mail e defina ADMIN_PASSWORD com 10+ caracteres.');
    process.exit(1);
  }

  const { default: db } = await import("@/db/drizzle");
  const { users } = await import("@/db/schema");
  const { hashPassword } = await import("@/lib/password");

  const passwordHash = await hashPassword(password);
  await db
    .insert(users)
    .values({ id: randomUUID(), name, email, passwordHash, role: "admin", active: true })
    .onConflictDoUpdate({
      target: users.email,
      set: { passwordHash, role: "admin", active: true },
    });
  console.log(`Admin pronto: ${email}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

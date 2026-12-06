// Migração: emite códigos para alunos que ainda não têm e grava codigos-alunos.csv.
// O arquivo contém códigos em claro: entregue aos professores e APAGUE em seguida.
import { writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

async function main() {
  const { default: db } = await import("@/db/drizzle");
  const { students } = await import("@/db/schema");
  const { eq, isNull } = await import("drizzle-orm");
  const { newUniqueCode } = await import("@/lib/access-code");

  const pending = await db.query.students.findMany({ where: isNull(students.codeHash) });
  const lines = ["nome;codigo"];
  for (const s of pending) {
    const { code, hash } = await newUniqueCode();
    await db
      .update(students)
      .set({ codeHash: hash, codeIssuedAt: new Date() })
      .where(eq(students.userId, s.userId));
    lines.push(`${s.name.replace(/;/g, ",")};${code}`);
  }
  writeFileSync("codigos-alunos.csv", lines.join("\n") + "\n", { mode: 0o600 });
  console.log(`${pending.length} código(s) emitido(s) em codigos-alunos.csv`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

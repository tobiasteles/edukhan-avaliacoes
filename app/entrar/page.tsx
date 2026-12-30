import { Moldura } from "@/components/brand/moldura";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { StudentLoginForm } from "./student-login-form";

export default async function StudentLoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "student" ? "/dashboard" : "/admin");

  return (
    <Moldura titulo="Avaliações">
      <StudentLoginForm />
      <p className="mt-6 text-sm">
        É professor?{" "}
        <Link href="/entrar/professor" className="text-ek-azul underline">
          Acesse aqui
        </Link>
      </p>
    </Moldura>
  );
}

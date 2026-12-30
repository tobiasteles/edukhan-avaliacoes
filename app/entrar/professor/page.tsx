import { Moldura } from "@/components/brand/moldura";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { StaffLoginForm } from "./staff-login-form";

export default async function StaffLoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "student" ? "/dashboard" : "/admin");

  return (
    <Moldura titulo="Acesso do professor">
      <StaffLoginForm />
      <p className="mt-6 text-sm">
        É aluno?{" "}
        <Link href="/entrar" className="text-ek-azul underline">
          Entre com seu código
        </Link>
      </p>
    </Moldura>
  );
}

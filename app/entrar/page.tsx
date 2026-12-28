import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { StudentLoginForm } from "./student-login-form";

export default async function StudentLoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "student" ? "/dashboard" : "/admin");

  return (
    <main className="min-h-screen flex items-center justify-center bg-sky-50 px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-md border border-neutral-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <Image src="/SIMBOLO-3.png" width={44} height={44} alt="Edukhan" />
          <h1 className="text-xl font-extrabold text-blue-700">Avaliações</h1>
        </div>
        <StudentLoginForm />
        <p className="mt-6 text-center text-sm text-neutral-500">
          É professor?{" "}
          <Link href="/entrar/professor" className="text-blue-700 underline">
            Acesse aqui
          </Link>
        </p>
      </div>
    </main>
  );
}

"use client";

import { useActionState } from "react";
import { loginStaff, type AuthState } from "@/actions/auth";

const input =
  "w-full border border-neutral-300 p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none";

export function StaffLoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginStaff, {});

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-semibold text-neutral-700">E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="username" className={input} />
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-semibold text-neutral-700">Senha</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={input} />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="chanfro w-full bg-ek-azul hover:bg-blue-800 text-white font-kode font-bold py-3 disabled:opacity-50 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

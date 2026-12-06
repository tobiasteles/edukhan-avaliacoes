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
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl disabled:opacity-50"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

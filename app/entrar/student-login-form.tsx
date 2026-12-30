"use client";

import { useActionState, useState } from "react";
import { loginStudent, type AuthState } from "@/actions/auth";

function format(value: string) {
  const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
}

export function StudentLoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginStudent, {});
  const [code, setCode] = useState("");

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="code" className="text-sm font-semibold text-neutral-700">
          Seu código de acesso
        </label>
        <input
          id="code"
          name="code"
          value={code}
          onChange={(e) => setCode(format(e.target.value))}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          required
          placeholder="XXXX-XXXX"
          aria-describedby={state.error ? "code-error" : undefined}
          className="w-full border-2 border-neutral-300 p-3 rounded-sm font-kode text-center text-2xl tracking-widest uppercase focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
        />
        <p className="text-xs text-neutral-500">O código foi entregue pelo seu professor.</p>
      </div>
      {state.error && (
        <p id="code-error" role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || code.length < 9}
        className="chanfro w-full bg-ek-azul hover:bg-blue-800 text-white font-kode font-bold py-3 disabled:opacity-50 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

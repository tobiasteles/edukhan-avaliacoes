"use client";

import { useState, useTransition } from "react";
import { startExam } from "@/actions/start-exam";

export function StartButton({ examId }: { examId: number }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await startExam(examId);
            if (res?.error) setError(res.error);
          })
        }
        className="w-full chanfro font-kode bg-ek-azul py-3 text-lg font-bold text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {pending ? "Iniciando..." : "Começar prova"}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

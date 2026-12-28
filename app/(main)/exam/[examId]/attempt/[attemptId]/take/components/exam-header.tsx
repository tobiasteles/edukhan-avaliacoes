"use client";

import { useEffect, useState } from "react";
import { Check, Clock, Eye, EyeOff, LoaderCircle, TriangleAlert } from "lucide-react";
import type { SaveStatus } from "./use-exam-session";

type Props = {
  title: string;
  answered: number;
  total: number;
  remainingMs: number;
  saveStatus: SaveStatus;
  onFinish: () => void;
};

const FIVE_MIN = 5 * 60_000;

function timeLabel(ms: number) {
  if (ms > FIVE_MIN) return `${Math.ceil(ms / 60_000)} min restantes`;
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} restantes`;
}

export function ExamHeader({ title, answered, total, remainingMs, saveStatus, onFinish }: Props) {
  const [hidden, setHidden] = useState(false);
  const urgent = remainingMs <= FIVE_MIN;
  const showTime = !hidden || urgent; // nos últimos 5 min o tempo sempre aparece

  // Anúncio para leitores de tela só em marcos (10, 5 e 1 min), sem tagarelar a cada segundo.
  const minutes = Math.ceil(remainingMs / 60_000);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    if ([10, 5, 1].includes(minutes)) setAnnounce(`Restam ${minutes} minuto${minutes > 1 ? "s" : ""}.`);
  }, [minutes]);

  const pct = total ? Math.round((answered / total) * 100) : 0;

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <h1 className="min-w-0 flex-1 truncate text-base font-bold sm:text-lg">{title}</h1>

        <div
          className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold tabular-nums ${
            urgent ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-700"
          }`}
        >
          <Clock className="h-4 w-4" aria-hidden />
          <span>{showTime ? timeLabel(remainingMs) : "Tempo oculto"}</span>
          {!urgent && (
            <button
              type="button"
              onClick={() => setHidden((h) => !h)}
              aria-label={hidden ? "Mostrar o tempo restante" : "Ocultar o tempo restante"}
              className="rounded p-0.5 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-blue-700"
            >
              {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="hidden rounded-full border-2 border-stone-300 px-4 py-1.5 text-sm font-bold hover:border-blue-700 hover:text-blue-700 sm:block"
        >
          Finalizar
        </button>
      </div>

      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pb-3">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answered}
          aria-label="Questões respondidas"
          className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200"
        >
          <div className="h-full rounded-full bg-blue-700 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-stone-600">
          {answered}/{total}
        </span>
        <span aria-live="polite" className="flex w-24 items-center gap-1 text-xs text-stone-500">
          {saveStatus === "saving" && <><LoaderCircle className="h-3 w-3 animate-spin" aria-hidden />Salvando</>}
          {saveStatus === "saved" && <><Check className="h-3 w-3 text-green-700" aria-hidden />Salvo</>}
          {saveStatus === "error" && <><TriangleAlert className="h-3 w-3 text-amber-700" aria-hidden />Sem conexão</>}
        </span>
      </div>
      <span className="sr-only" aria-live="polite">{announce}</span>
    </header>
  );
}

"use client";

import { useEffect, useRef } from "react";

export type ExamEventType =
  | "tab_hidden"
  | "fullscreen_exit"
  | "copy_attempt"
  | "paste_attempt"
  | "context_menu";

interface ExamSecurityProps {
  onEvent: (type: ExamEventType) => void;
}

// Registra (não pune) sinais de perda de foco. A decisão fica com o professor,
// que vê a contagem de eventos nos resultados. Não bloqueia atalhos do teclado
// (isso atrapalha leitores de tela e não impede cola real).
export default function ExamSecurity({ onEvent }: ExamSecurityProps) {
  const last = useRef<Record<string, number>>({});

  useEffect(() => {
    const fire = (type: ExamEventType) => {
      const now = Date.now();
      if (now - (last.current[type] ?? 0) < 2000) return;
      last.current[type] = now;
      onEvent(type);
    };

    const onVisibility = () => {
      if (document.hidden) fire("tab_hidden");
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement && last.current.__wasFs) fire("fullscreen_exit");
      last.current.__wasFs = document.fullscreenElement ? 1 : 0;
    };
    const block = (type: ExamEventType) => (e: Event) => {
      e.preventDefault();
      fire(type);
    };
    const onCopy = block("copy_attempt");
    const onCut = block("copy_attempt");
    const onPaste = block("paste_attempt");
    const onContext = block("context_menu");

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContext);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContext);
    };
  }, [onEvent]);

  return null;
}

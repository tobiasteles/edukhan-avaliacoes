import { BarChart3, BookOpen, Trophy, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ícones em blocos, com os pares de cor do Manual da Marca. */
const blocos = {
  livro: [BookOpen, "bg-ek-celeste text-ek-azul"],
  grafico: [BarChart3, "bg-ek-roxo text-ek-celeste"],
  raio: [Zap, "bg-ek-amarelo text-ek-rosa"],
  trofeu: [Trophy, "bg-ek-azul text-ek-amarelo"],
} satisfies Record<string, [LucideIcon, string]>;

export type NomeDoBloco = keyof typeof blocos;

export function Bloco({ nome, className }: { nome: NomeDoBloco; className?: string }) {
  const [Icone, cores] = blocos[nome];
  return (
    <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center", cores, className)}>
      <Icone className="size-3/5" strokeWidth={2.5} />
    </span>
  );
}

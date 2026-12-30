import { cn } from "@/lib/utils";
import { Bloco } from "@/components/brand/bloco";

type Props = {
  id: number;
  title: string;
  onClick: () => void;
  status: "available" | "active" | "completed";
  score?: number;
  active?: boolean;
};

const textos = {
  available: { estado: "Disponível", acao: "Iniciar prova" },
  active: { estado: "Em andamento", acao: "Continuar" },
  completed: { estado: "Finalizada", acao: "Ver resultado" },
};

export const Card = ({ title, onClick, status, score, active }: Props) => {
  const { estado, acao } = textos[status];
  const feita = status === "completed";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-52 cursor-pointer flex-col items-start gap-3 border-2 p-5 text-left hover:border-ek-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ek-azul",
        active && !feita && "border-ek-azul"
      )}
    >
      <Bloco nome={feita ? "trofeu" : status === "active" ? "raio" : "livro"} className="size-12" />
      <span className="font-kode text-lg font-bold">{title}</span>
      <span className={cn("px-2 py-0.5 text-sm font-bold", feita ? "bg-ek-verde" : status === "active" ? "bg-ek-amarelo" : "bg-neutral-100")}>
        {estado}
      </span>
      {feita && <span className="text-sm">Acertos: <strong className="font-kode text-xl">{score}</strong></span>}
      <span className="chanfro mt-auto w-full bg-ek-azul py-2.5 text-center font-kode font-bold text-white">{acao}</span>
    </button>
  );
};

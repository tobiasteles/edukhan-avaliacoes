const virgula = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export type Barra = { nome: string; valor: number; destaque?: boolean };

/** Barras horizontais de 0 a 100%: o número fica sempre escrito. */
export function Barras({ titulo, dados }: { titulo: string; dados: Barra[] }) {
  return (
    <figure className="border-t-2 border-neutral-200 pt-3">
      <figcaption className="mb-2 font-kode font-bold">{titulo}</figcaption>
      {dados.map((d) => (
        <div key={d.nome} className="mb-2">
          <div className="flex justify-between gap-3 text-sm">
            <span>{d.nome}</span>
            <strong className="font-kode">{virgula(d.valor)}%</strong>
          </div>
          <div aria-hidden className="h-4 bg-neutral-100">
            <div className={d.destaque ? "h-full bg-ek-azul" : "h-full bg-ek-celeste"} style={{ width: `${d.valor}%` }} />
          </div>
        </div>
      ))}
    </figure>
  );
}

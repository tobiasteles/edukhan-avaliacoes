import type { Metadata } from "next";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { buildTransparencyReport } from "@/lib/transparency";
import type { SeriesReport } from "@/lib/transparency-stats";
import { Barras } from "./barras";
import { Relatorio2024 } from "./relatorio-2024";

export const metadata: Metadata = {
  title: "Resultados | Edukhan",
  description: "O que as provas do Edukhan mostram sobre a aprendizagem dos alunos.",
};

// Recalcula no máximo de hora em hora.
const relatorio = unstable_cache(() => buildTransparencyReport(), ["transparencia"], { revalidate: 3600 });

const vereditos: Record<SeriesReport["verdict"], [string, string]> = {
  favoravel: ["Melhora maior que a do grupo de comparação", "bg-ek-verde"],
  desfavoravel: ["Resultado abaixo do grupo de comparação", "bg-ek-rosa"],
  inconclusivo: ["Ainda não dá para concluir", "bg-ek-amarelo"],
  melhora_observada_sem_controle: ["Houve melhora (sem grupo de comparação)", "bg-ek-celeste"],
  piora_observada_sem_controle: ["Houve queda (sem grupo de comparação)", "bg-ek-rosa"],
  dados_insuficientes: ["Poucos dados até agora", "bg-neutral-200"],
};
const materias: Record<string, string> = { matematica: "Matemática", portugues: "Português", outra: "Outras" };

function Serie({ s }: { s: SeriesReport }) {
  const [titulo, cor] = vereditos[s.verdict];
  const graficos = s.evolution
    ? [["Todas as matérias", s.evolution.overall] as const, ...Object.entries(s.evolution.bySubject).map(([k, v]) => [materias[k] ?? k, v] as const)]
    : [];
  return (
    <section className="mt-12">
      <p className={`chanfro inline-block px-4 py-2 font-kode font-bold text-ek-tinta ${cor}`}>{titulo}</p>
      <h2 className="mt-3 text-2xl font-bold text-ek-azul">{s.key.replace(/-/g, " ")}</h2>
      {s.conclusions.map((c) => (
        <p key={c} className="mt-2">{c}</p>
      ))}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {graficos.map(([nome, e]) =>
          e.suppressed ? null : (
            <Barras key={nome} titulo={nome} dados={[{ nome: "Primeira prova", valor: e.meanBefore }, { nome: "Última prova", valor: e.meanAfter, destaque: true }]} />
          )
        )}
      </div>
    </section>
  );
}

export default async function TransparenciaPage() {
  await connection(); // só consulta o banco quando alguém abre a página
  const dados = await relatorio();
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Image src="/SIMBOLO-3.png" width={41} height={60} alt="Edukhan" priority />
      <h1 className="mt-4 text-3xl font-bold text-ek-azul">O que aprendemos com os alunos</h1>
      <p className="mt-2">Mostramos só médias de grupos, nunca nomes ou notas individuais.</p>

      <Relatorio2024 />

      <h2 className="mt-16 border-t-4 border-ek-azul pt-5 text-2xl font-bold text-ek-azul">Medições da plataforma</h2>
      {dados.series.length === 0 ? (
        <p className="mt-8 border-l-8 border-ek-amarelo pl-4">
          As medições automáticas começam quando as turmas fizerem a primeira e a segunda prova.
        </p>
      ) : (
        dados.series.map((s) => <Serie key={s.key} s={s} />)
      )}

      <section className="mt-14 border-t-2 border-neutral-200 pt-5 text-sm">
        <h2 className="text-lg font-bold">Como medimos</h2>
        <ul className="mt-2 list-disc pl-5">
          {dados.method.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>
      <a href="https://www.edukhan.ong.br" className="chanfro mt-8 inline-block bg-ek-azul px-6 py-3 font-kode font-bold text-white">
        Quero apoiar o Edukhan
      </a>
    </main>
  );
}

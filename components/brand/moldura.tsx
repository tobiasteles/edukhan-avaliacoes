import Image from "next/image";

/** Moldura com o desenho do símbolo: colchete em cima e balão embaixo. */
export function Moldura({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div aria-hidden className="h-10 border-x-8 border-t-8 border-ek-azul" />
        <div className="px-7 py-6">
          <Image src="/SIMBOLO-3.png" width={41} height={60} alt="Edukhan" priority />
          <h1 className="mt-4 mb-6 text-2xl font-bold text-ek-azul">{titulo}</h1>
          {children}
        </div>
        <div aria-hidden className="h-10 border-x-8 border-ek-azul" />
        <svg aria-hidden viewBox="0 0 384 40" className="block w-full -mt-2 fill-none stroke-ek-azul" strokeWidth="8">
          <path d="M4 0V4H156L192 34L228 4H380V0" />
        </svg>
      </div>
    </main>
  );
}

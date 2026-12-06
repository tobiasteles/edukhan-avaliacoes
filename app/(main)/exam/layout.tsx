import { Atkinson_Hyperlegible } from "next/font/google";

// Fonte desenhada para máxima legibilidade (letras inconfundíveis), só na área de provas.
const font = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export default function ExamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${font.className} min-h-screen bg-stone-50 text-stone-900`}>
      {children}
    </div>
  );
}

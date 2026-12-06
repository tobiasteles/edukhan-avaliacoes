import { Flag } from "lucide-react";

type Props = {
  ids: number[];
  answers: Record<number, { optionId: number | null; marked: boolean }>;
  current: number;
  onGo: (index: number) => void;
};

export function QuestionMap({ ids, answers, current, onGo }: Props) {
  return (
    <nav aria-label="Mapa de questões">
      <ol className="grid grid-cols-5 gap-2">
        {ids.map((id, i) => {
          const a = answers[id];
          const answered = a?.optionId != null;
          const marked = !!a?.marked;
          const label = `Questão ${i + 1}: ${answered ? "respondida" : "em branco"}${marked ? ", marcada para revisão" : ""}`;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-label={label}
                aria-current={i === current ? "step" : undefined}
                className={`relative flex h-11 w-full items-center justify-center rounded-lg border-2 text-sm font-bold transition-colors ${
                  answered
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
                } ${i === current ? "ring-2 ring-blue-700 ring-offset-2" : ""}`}
              >
                {i + 1}
                {marked && (
                  <Flag
                    aria-hidden
                    className="absolute -right-1.5 -top-1.5 h-4 w-4 fill-amber-400 text-amber-700"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="mt-4 space-y-1.5 text-xs text-stone-600">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-blue-700" />Respondida</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded border-2 border-stone-300" />Em branco</li>
        <li className="flex items-center gap-2"><Flag className="h-3 w-3 fill-amber-400 text-amber-700" aria-hidden />Marcada para revisão</li>
      </ul>
    </nav>
  );
}

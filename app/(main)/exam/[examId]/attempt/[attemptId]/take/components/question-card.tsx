import Image from "next/image";
import { Flag } from "lucide-react";
import { OptionItem } from "./option-item";

type Props = {
  number: number;
  total: number;
  question: {
    id: number;
    content: string;
    imageSrc?: string;
    options: { id: number; content: string; imageSrc?: string }[];
  };
  selectedOptionId: number | null;
  marked: boolean;
  disabled: boolean;
  onSelect: (optionId: number) => void;
  onToggleMark: () => void;
};

const LETTERS = "ABCDEFGHIJ";

export function QuestionCard({
  number,
  total,
  question,
  selectedOptionId,
  marked,
  disabled,
  onSelect,
  onToggleMark,
}: Props) {
  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-blue-800">
          Questão {number} <span className="font-normal text-stone-500">de {total}</span>
        </h2>
        <button
          type="button"
          aria-pressed={marked}
          disabled={disabled}
          onClick={onToggleMark}
          className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-bold transition-colors ${
            marked
              ? "border-amber-500 bg-amber-100 text-amber-900"
              : "border-stone-300 text-stone-600 hover:border-amber-500"
          }`}
        >
          <Flag className="h-4 w-4" aria-hidden />
          {marked ? "Marcada para revisão" : "Marcar para revisar"}
        </button>
      </div>

      <p className="max-w-[68ch] whitespace-pre-wrap text-[1.1875rem] leading-8">{question.content}</p>

      {question.imageSrc && (
        <figure className="mt-6">
          <div className="relative aspect-[16/10] max-h-96 w-full overflow-hidden rounded-xl bg-stone-100">
            <Image
              src={question.imageSrc}
              alt={`Figura da questão ${number}`}
              fill
              className="object-contain"
            />
          </div>
        </figure>
      )}

      <fieldset className="mt-8 space-y-3">
        <legend className="sr-only">Alternativas da questão {number}</legend>
        {question.options.map((opt, i) => (
          <OptionItem
            key={opt.id}
            questionId={question.id}
            letter={LETTERS[i] ?? String(i + 1)}
            content={opt.content}
            imageSrc={opt.imageSrc}
            selected={selectedOptionId === opt.id}
            disabled={disabled}
            onSelect={() => onSelect(opt.id)}
          />
        ))}
      </fieldset>
    </article>
  );
}

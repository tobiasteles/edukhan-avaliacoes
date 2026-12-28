import Image from "next/image";

type Props = {
  questionId: number;
  letter: string;
  content: string;
  imageSrc?: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
};

// Radio nativo (teclado, leitor de tela) com visual próprio.
// Estados: normal, hover, foco, selecionada e bloqueada.
export function OptionItem({ questionId, letter, content, imageSrc, selected, disabled, onSelect }: Props) {
  return (
    <label className={`group block ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
      <input
        type="radio"
        name={`question-${questionId}`}
        checked={selected}
        disabled={disabled}
        onChange={onSelect}
        className="peer sr-only"
      />
      <div
        className={`flex gap-4 rounded-xl border-2 p-4 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700 peer-focus-visible:ring-offset-2 ${
          selected
            ? "border-blue-700 bg-blue-50"
            : "border-stone-200 bg-white group-hover:border-stone-400 group-hover:bg-stone-50"
        } ${disabled ? "opacity-60" : ""}`}
      >
        <span
          aria-hidden
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
            selected ? "border-blue-700 bg-blue-700 text-white" : "border-stone-300 text-stone-600"
          }`}
        >
          {letter}
        </span>
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-wrap text-lg leading-7">{content}</p>
          {imageSrc && (
            <div className="relative mt-3 h-40 w-full overflow-hidden rounded-lg bg-stone-100">
              <Image src={imageSrc} alt={`Imagem da alternativa ${letter}`} fill className="object-contain" />
            </div>
          )}
        </div>
      </div>
    </label>
  );
}

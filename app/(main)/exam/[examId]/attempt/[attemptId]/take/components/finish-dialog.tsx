import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  blank: number[]; // números das questões em branco
  marked: number[]; // números das questões marcadas
  submitting: boolean;
  onConfirm: () => void;
};

const list = (n: number[]) => n.join(", ");

export function FinishDialog({ open, onOpenChange, blank, marked, submitting, onConfirm }: Props) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !submitting && onOpenChange(o)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Enviar a prova?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-base text-stone-700">
              {blank.length > 0 ? (
                <p>
                  Você deixou {blank.length} {blank.length > 1 ? "questões" : "questão"} em branco
                  {" "}({list(blank)}).
                </p>
              ) : (
                <p>Você respondeu todas as questões.</p>
              )}
              {marked.length > 0 && <p>Marcadas para revisão: {list(marked)}.</p>}
              <p>Depois de enviar, não será possível alterar as respostas.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Voltar e revisar</AlertDialogCancel>
          <AlertDialogAction
            disabled={submitting}
            onClick={(e) => {
              e.preventDefault(); // mantém o diálogo aberto mostrando "Enviando…"
              onConfirm();
            }}
          >
            {submitting ? "Enviando…" : "Enviar prova"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

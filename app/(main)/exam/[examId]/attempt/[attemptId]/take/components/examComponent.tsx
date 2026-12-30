"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, LayoutGrid, TriangleAlert } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import ExamSecurity from "./examSecurity";
import { ExamHeader } from "./exam-header";
import { FinishDialog } from "./finish-dialog";
import { QuestionCard } from "./question-card";
import { QuestionMap } from "./question-map";
import { useExamSession } from "./use-exam-session";

interface ExamComponentProps {
  exam: {
    id: number;
    title: string;
    description?: string;
    questions: Array<{
      id: number;
      content: string;
      imageSrc?: string;
      options: Array<{ id: number; content: string; imageSrc?: string }>;
    }>;
  };
  attempt: { id: number };
  saved: { questionId: number; optionId: number | null; marked: boolean }[];
  expiresAt: string;
  serverNow: number;
}

export default function ExamComponent({ exam, attempt, saved, expiresAt, serverNow }: ExamComponentProps) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [finishOpen, setFinishOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const ids = exam.questions.map((q) => q.id);
  const session = useExamSession({
    examId: exam.id,
    attemptId: attempt.id,
    questionIds: ids,
    saved,
    expiresAt,
    serverNow,
  });

  const total = exam.questions.length;
  const current = exam.questions[index];

  if (total === 0 || !current) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h2 className="text-2xl font-bold">Esta prova ainda não tem questões.</h2>
        <button
          onClick={() => router.push("/dashboard")}
          className="chanfro font-kode bg-ek-azul px-6 py-2 font-bold text-white"
        >
          Voltar ao painel
        </button>
      </div>
    );
  }

  const blank = ids.flatMap((id, i) => (session.answers[id]?.optionId == null ? [i + 1] : []));
  const marked = ids.flatMap((id, i) => (session.answers[id]?.marked ? [i + 1] : []));
  const go = (i: number) => {
    setIndex(i);
    setMapOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const isLast = index === total - 1;
  const entry = session.answers[current.id];

  return (
    <>
      <ExamSecurity onEvent={session.reportEvent} />
      <ExamHeader
        title={exam.title}
        answered={session.answeredCount}
        total={total}
        remainingMs={session.remainingMs}
        saveStatus={session.saveStatus}
        onFinish={() => setFinishOpen(true)}
      />

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-32 pt-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:pb-12">
        <div className="space-y-4">
          {session.leaveCount > 0 && (
            <p role="status" className="flex items-start gap-2 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Você saiu da tela da prova {session.leaveCount} vez{session.leaveCount > 1 ? "es" : ""}.
              Tente manter o foco: o professor poderá ver esse registro.
            </p>
          )}
          {session.saveStatus === "error" && (
            <p role="status" className="rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
              Não conseguimos salvar sua última resposta. Ela será reenviada quando a conexão voltar
              ou ao finalizar.
            </p>
          )}

          <QuestionCard
            number={index + 1}
            total={total}
            question={current}
            selectedOptionId={entry?.optionId ?? null}
            marked={!!entry?.marked}
            disabled={session.isSubmitting}
            onSelect={(optionId) => session.select(current.id, optionId)}
            onToggleMark={() => session.toggleMark(current.id)}
          />

          <div className="hidden items-center justify-between lg:flex">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => go(index - 1)}
              className="flex items-center gap-1 rounded-sm border-2 border-stone-300 px-5 py-2 font-bold hover:border-blue-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden /> Anterior
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => setFinishOpen(true)}
                className="chanfro font-kode bg-ek-azul px-6 py-2 font-bold text-white hover:bg-blue-800"
              >
                Revisar e finalizar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go(index + 1)}
                className="flex items-center gap-1 chanfro font-kode bg-ek-azul px-5 py-2 font-bold text-white hover:bg-blue-800"
              >
                Próxima <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-32 rounded-sm border border-stone-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-stone-700">Suas questões</h2>
            <QuestionMap ids={ids} answers={session.answers} current={index} onGo={go} />
          </div>
        </aside>
      </div>

      {/* Navegação inferior no celular */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white p-3 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <button
            type="button"
            aria-label="Questão anterior"
            disabled={index === 0}
            onClick={() => go(index - 1)}
            className="rounded-sm border-2 border-stone-300 p-3 disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-sm border-2 border-stone-300 py-2.5 font-bold"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden />
            Questões ({session.answeredCount}/{total})
          </button>
          {isLast ? (
            <button
              type="button"
              onClick={() => setFinishOpen(true)}
              className="chanfro font-kode bg-ek-azul px-5 py-2.5 font-bold text-white"
            >
              Finalizar
            </button>
          ) : (
            <button
              type="button"
              aria-label="Próxima questão"
              onClick={() => go(index + 1)}
              className="chanfro font-kode bg-ek-azul p-3 text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <Sheet open={mapOpen} onOpenChange={setMapOpen}>
        <SheetContent side="bottom" className="max-h-[75vh] overflow-y-auto p-5">
          <SheetHeader>
            <SheetTitle>Suas questões</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <QuestionMap ids={ids} answers={session.answers} current={index} onGo={go} />
            <button
              type="button"
              onClick={() => {
                setMapOpen(false);
                setFinishOpen(true);
              }}
              className="mt-6 w-full rounded-sm border-2 border-blue-700 py-2.5 font-bold text-blue-700"
            >
              Finalizar prova
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <FinishDialog
        open={finishOpen}
        onOpenChange={setFinishOpen}
        blank={blank}
        marked={marked}
        submitting={session.isSubmitting}
        onConfirm={() => void session.submit()}
      />
    </>
  );
}

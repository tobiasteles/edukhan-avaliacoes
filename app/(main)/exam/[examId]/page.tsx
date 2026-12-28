import Link from "next/link";
import { redirect } from "next/navigation";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import db from "@/db/drizzle";
import { examAttempts, questions } from "@/db/schema";
import { finalizeAttempt, getAvailableExam, getDeadline } from "@/lib/exam-service";
import { requireUserPage } from "@/lib/session";
import { StartButton } from "./start-button";

type Props = {
  params: Promise<{ examId: string }>;
};

// Página somente leitura: NÃO cria tentativa (a criação é uma Server Action explícita).
export default async function ExamIntroPage({ params }: Props) {
  const { examId } = await params;
  const examIdNumber = Number(examId);
  if (!Number.isInteger(examIdNumber) || examIdNumber <= 0) redirect("/dashboard");

  const user = await requireUserPage();

  const exam = await getAvailableExam(user.id, examIdNumber);
  if (!exam) redirect("/dashboard");

  const open = await db.query.examAttempts.findFirst({
    where: and(
      eq(examAttempts.examId, examIdNumber),
      eq(examAttempts.studentId, user.id),
      isNull(examAttempts.completedAt)
    ),
  });
  if (open) {
    if (new Date() < getDeadline(open, exam)) {
      redirect(`/exam/${examIdNumber}/attempt/${open.id}/take`);
    }
    await finalizeAttempt(open.id);
  }

  const [used] = await db
    .select({ total: count() })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examIdNumber), eq(examAttempts.studentId, user.id)));
  const [q] = await db
    .select({ total: count() })
    .from(questions)
    .where(eq(questions.examId, examIdNumber));
  const last = await db.query.examAttempts.findFirst({
    where: and(eq(examAttempts.examId, examIdNumber), eq(examAttempts.studentId, user.id)),
    orderBy: [desc(examAttempts.startedAt)],
  });

  const attemptsLeft = Math.max(0, exam.maxAttempts - (used?.total ?? 0));

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold">{exam.title}</h1>
        {exam.description && <p className="mt-2 text-stone-600">{exam.description}</p>}

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-stone-50 p-3">
            <dt className="text-sm text-stone-600">Questões</dt>
            <dd className="text-2xl font-bold tabular-nums">{q?.total ?? 0}</dd>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <dt className="text-sm text-stone-600">Tempo</dt>
            <dd className="text-2xl font-bold tabular-nums">{exam.durationMinutes} min</dd>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <dt className="text-sm text-stone-600">Tentativas</dt>
            <dd className="text-2xl font-bold tabular-nums">{attemptsLeft}/{exam.maxAttempts}</dd>
          </div>
        </dl>

        <ul className="mt-6 list-disc space-y-1 pl-5 text-stone-700">
          <li>O tempo é contado pelo sistema e continua correndo se você recarregar a página.</li>
          <li>Suas respostas são salvas automaticamente.</li>
          <li>Você pode marcar questões para revisar e voltar a elas antes de enviar.</li>
          <li>Ao acabar o tempo, a prova é enviada sozinha.</li>
        </ul>

        <div className="mt-8">
          {attemptsLeft > 0 ? (
            <StartButton examId={exam.id} />
          ) : (
            <div className="space-y-3">
              <p className="text-stone-600">Você já usou todas as tentativas desta prova.</p>
              {last && (
                <Link
                  className="font-bold text-blue-700 underline"
                  href={`/exam/${exam.id}/attempt/${last.id}/result`}
                >
                  Ver meu resultado
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

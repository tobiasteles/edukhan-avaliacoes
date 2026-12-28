import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, X } from "lucide-react";
import { getResultForUser } from "@/lib/exam-service";
import { requireUserPage } from "@/lib/session";

type Props = {
  params: Promise<{ examId: string; attemptId: string }>;
};

function message(pct: number) {
  if (pct >= 80) return "Excelente desempenho. Você domina bem este conteúdo.";
  if (pct >= 60) return "Bom trabalho! Você está no caminho certo.";
  if (pct >= 40) return "Você já tem uma base. Revisar os pontos que errou vai ajudar bastante.";
  return "Esta prova mostrou onde focar os estudos. Converse com seu professor sobre o que revisar.";
}

export default async function ResultPage({ params }: Props) {
  const { attemptId } = await params;
  const user = await requireUserPage();

  const attemptIdNumber = Number(attemptId);
  if (!Number.isInteger(attemptIdNumber)) redirect("/dashboard");

  // Só devolve dados se a tentativa pertencer ao usuário logado.
  const data = await getResultForUser(attemptIdNumber, user.id);
  if (data.status === "notfound") redirect("/dashboard");
  if (data.status === "open") redirect(`/exam/${data.examId}/attempt/${attemptIdNumber}/take`);

  const { exam, score, total, answered, attemptsLeft, review } = data;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const wrong = Math.max(0, answered - score);
  const blank = Math.max(0, total - answered);
  const minutes = Math.max(
    1,
    Math.round((new Date(data.completedAt).getTime() - new Date(data.startedAt).getTime()) / 60000)
  );
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <h1 className="text-2xl font-bold">Prova enviada</h1>
        <p className="mt-1 text-stone-600">{exam.title}</p>

        <div className="relative mx-auto my-8 h-40 w-40">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={`Aproveitamento de ${pct}%`}>
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" className="stroke-stone-200" />
            <circle
              cx="60" cy="60" r={R} fill="none" strokeWidth="10" strokeLinecap="round"
              className="stroke-blue-700"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct / 100)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold tabular-nums">{pct}%</span>
            <span className="text-sm text-stone-600">{score} de {total}</span>
          </div>
        </div>

        <p className="mx-auto max-w-md text-lg leading-7">{message(pct)}</p>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Acertos", score],
            ["Erros", wrong],
            ["Em branco", blank],
            ["Tempo", `${minutes} min`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-stone-50 p-3">
              <dt className="text-sm text-stone-600">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {attemptsLeft > 0 && (
            <Link
              href={`/exam/${exam.id}`}
              className="rounded-full border-2 border-blue-700 px-6 py-2.5 font-bold text-blue-700 hover:bg-blue-50"
            >
              Tentar de novo ({attemptsLeft} restante{attemptsLeft > 1 ? "s" : ""})
            </Link>
          )}
          <Link href="/dashboard" className="rounded-full bg-blue-700 px-6 py-2.5 font-bold text-white hover:bg-blue-800">
            Voltar ao início
          </Link>
        </div>
      </section>

      {review && (
        <section className="mt-8 space-y-4" aria-label="Revisão das questões">
          <h2 className="text-xl font-bold">Revisão das questões</h2>
          {review.map((q, i) => (
            <article key={q.id} className="rounded-2xl border border-stone-200 bg-white p-5">
              <h3 className="font-bold text-blue-800">Questão {i + 1}</h3>
              <p className="mt-2 whitespace-pre-wrap text-lg leading-7">{q.content}</p>
              <ul className="mt-4 space-y-2">
                {q.options.map((o) => {
                  const isCorrect = o.id === q.correctOptionId;
                  const isMine = o.id === q.selectedOptionId;
                  return (
                    <li
                      key={o.id}
                      className={`flex items-start gap-3 rounded-lg border-2 p-3 ${
                        isCorrect
                          ? "border-green-600 bg-green-50"
                          : isMine
                            ? "border-red-400 bg-red-50"
                            : "border-stone-200"
                      }`}
                    >
                      {isCorrect ? (
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden />
                      ) : isMine ? (
                        <X className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden />
                      ) : (
                        <span className="w-5 shrink-0" />
                      )}
                      <span className="whitespace-pre-wrap">
                        {o.content}
                        {isCorrect && <strong className="ml-2 text-green-800">Resposta correta</strong>}
                        {isMine && !isCorrect && <strong className="ml-2 text-red-800">Sua resposta</strong>}
                        {isMine && isCorrect && <strong className="ml-2 text-green-800">(sua resposta)</strong>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {q.selectedOptionId === null && (
                <p className="mt-3 text-sm text-stone-600">Você deixou esta questão em branco.</p>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

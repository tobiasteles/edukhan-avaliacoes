import { redirect } from "next/navigation";
import { getExamWithQuestions } from "@/actions/get-exam-data";
import { requireUserPage } from "@/lib/session";
import ExamComponent from "./components/examComponent";

type Props = {
  params: Promise<{
    examId: string;
    attemptId: string;
  }>;
};

export default async function TakeExamPage({ params }: Props) {
  const { examId, attemptId } = await params;
  await requireUserPage();

  const examIdNumber = Number(examId);
  const attemptIdNumber = Number(attemptId);
  if (!Number.isInteger(examIdNumber) || !Number.isInteger(attemptIdNumber)) {
    redirect("/dashboard");
  }

  const data = await getExamWithQuestions(attemptIdNumber);

  if (data.status === "notfound") redirect("/dashboard");
  if (data.status === "done") {
    redirect(`/exam/${examIdNumber}/attempt/${attemptIdNumber}/result`);
  }
  // A URL precisa corresponder à prova da tentativa (impede trocar o examId).
  if (data.attempt.examId !== examIdNumber) redirect("/dashboard");

  return (
    <ExamComponent
      exam={data.exam}
      attempt={data.attempt}
      saved={data.saved}
      expiresAt={data.expiresAt}
      serverNow={data.serverNow}
    />
  );
}

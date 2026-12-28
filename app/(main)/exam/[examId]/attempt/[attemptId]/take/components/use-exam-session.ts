"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveAnswer } from "@/actions/save-answer";
import { submitExam } from "@/actions/submit-exam";
import { logExamEvent } from "@/actions/log-exam-event";
import type { ExamEventType } from "./examSecurity";

export type AnswerEntry = { optionId: number | null; marked: boolean };
export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Params = {
  examId: number;
  attemptId: number;
  questionIds: number[];
  saved: { questionId: number; optionId: number | null; marked: boolean }[];
  expiresAt: string;
  serverNow: number;
};

/**
 * Estado da prova no cliente. A fonte da verdade é o servidor:
 * - o prazo (expiresAt) vem do servidor; recarregar a página NÃO reinicia o relógio;
 * - cada resposta é gravada no servidor (autosave) e reenviada no envio final.
 */
export function useExamSession({
  examId,
  attemptId,
  questionIds,
  saved,
  expiresAt,
  serverNow,
}: Params) {
  const router = useRouter();

  const [answers, setAnswers] = useState<Record<number, AnswerEntry>>(() => {
    const initial: Record<number, AnswerEntry> = {};
    questionIds.forEach((id) => (initial[id] = { optionId: null, marked: false }));
    saved.forEach((s) => {
      if (initial[s.questionId]) {
        initial[s.questionId] = { optionId: s.optionId, marked: s.marked };
      }
    });
    return initial;
  });
  const answersRef = useRef(answers);
  const commit = useCallback((next: Record<number, AnswerEntry>) => {
    answersRef.current = next;
    setAnswers(next);
  }, []);

  // Relógio: usa o deslocamento entre o horário do servidor e o do aparelho.
  const offset = useRef(0);
  useEffect(() => {
    offset.current = serverNow - Date.now();
  }, [serverNow]);
  const deadline = useMemo(() => new Date(expiresAt).getTime(), [expiresAt]);
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, deadline - serverNow)
  );

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leaveCount, setLeaveCount] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const submittingRef = useRef(false);

  const enqueue = useCallback(
    (questionId: number, optionId: number | null, marked: boolean) => {
      pending.current += 1;
      setSaveStatus("saving");
      queue.current = queue.current.then(async () => {
        try {
          const res = await saveAnswer({ attemptId, questionId, optionId, marked });
          if (!res.ok && res.reason === "expired") setRemainingMs(0);
          pending.current -= 1;
          if (pending.current === 0) setSaveStatus(res.ok ? "saved" : "error");
        } catch {
          pending.current -= 1;
          setSaveStatus("error");
        }
      });
    },
    [attemptId]
  );

  const select = useCallback(
    (questionId: number, optionId: number) => {
      if (submittingRef.current) return;
      const marked = answersRef.current[questionId]?.marked ?? false;
      commit({ ...answersRef.current, [questionId]: { optionId, marked } });
      enqueue(questionId, optionId, marked);
    },
    [commit, enqueue]
  );

  const toggleMark = useCallback(
    (questionId: number) => {
      if (submittingRef.current) return;
      const cur = answersRef.current[questionId] ?? { optionId: null, marked: false };
      const next = { optionId: cur.optionId, marked: !cur.marked };
      commit({ ...answersRef.current, [questionId]: next });
      enqueue(questionId, next.optionId, next.marked);
    },
    [commit, enqueue]
  );

  const submit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await queue.current;
      const payload = Object.entries(answersRef.current)
        .filter(([, a]) => a.optionId !== null)
        .map(([questionId, a]) => ({
          questionId: Number(questionId),
          optionId: a.optionId,
        }));
      await submitExam(attemptId, payload);
      router.replace(`/exam/${examId}/attempt/${attemptId}/result`);
    } catch (err) {
      console.error(err);
      submittingRef.current = false;
      setIsSubmitting(false);
      setSaveStatus("error");
    }
  }, [attemptId, examId, router]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingMs(Math.max(0, deadline - (Date.now() + offset.current)));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    if (remainingMs <= 0) void submit();
  }, [remainingMs, submit]);

  const reportEvent = useCallback(
    (type: ExamEventType) => {
      setLeaveCount((n) => n + 1);
      void logExamEvent({ attemptId, type }).catch(() => {});
    },
    [attemptId]
  );

  const answeredCount = Object.values(answers).filter((a) => a.optionId !== null).length;

  return {
    answers,
    answeredCount,
    remainingMs,
    saveStatus,
    isSubmitting,
    leaveCount,
    select,
    toggleMark,
    submit,
    reportEvent,
  };
}

-- Execute ANTES de `npm run db:migrate` do patch 01 (limpa duplicidades que
-- impediriam a criação dos índices únicos). Faça backup antes.

-- 1) Mantém só a tentativa aberta mais recente por aluno/prova
UPDATE exam_attempts
SET completed_at = started_at
WHERE completed_at IS NULL
  AND id NOT IN (
    SELECT max(id) FROM exam_attempts WHERE completed_at IS NULL GROUP BY user_id, exam_id
  );

-- 2) Respostas duplicadas para a mesma questão na mesma tentativa
DELETE FROM exam_answers a USING exam_answers b
WHERE a.exam_attempt_id = b.exam_attempt_id AND a.question_id = b.question_id AND a.id < b.id;

-- 3) Resultados duplicados para a mesma tentativa
DELETE FROM exam_results a USING exam_results b
WHERE a.exam_attempt_id = b.exam_attempt_id AND a.id < b.id;

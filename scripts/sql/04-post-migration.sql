-- Execute DEPOIS de `npm run db:migrate` do patch 04, se já houver alunos/provas.
-- Cria uma "Turma geral" do primeiro admin e coloca nela todos os alunos e provas existentes,
-- para nada sumir da tela dos alunos. Depois o professor redistribui nas turmas reais.
INSERT INTO classes (name, owner_id)
SELECT 'Turma geral', id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1;

UPDATE students
SET class_id = (SELECT id FROM classes WHERE name = 'Turma geral' ORDER BY id LIMIT 1)
WHERE class_id IS NULL;

INSERT INTO exam_classes (exam_id, class_id)
SELECT e.id, (SELECT id FROM classes WHERE name = 'Turma geral' ORDER BY id LIMIT 1)
FROM exams e
ON CONFLICT DO NOTHING;

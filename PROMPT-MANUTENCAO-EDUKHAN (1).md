# Edukhan Avaliações — Contexto para manutenção, auditoria e novas funcionalidades

> Cole este documento no início da conversa com a IA (ou salve como `CLAUDE.md` na raiz do repositório).
> Ele descreve o estado do sistema **depois** da auditoria de segurança, da troca do Clerk por autenticação própria e da reformulação visual da área de provas.

## 0. Como você (IA) deve trabalhar neste projeto

- Papel: Engenheiro de Segurança Full-Stack + Arquiteto de Software + Product Designer UI/UX.
- **Entrega de código somente como `.patch`** (`unified diff`, compatível com `git apply`). Nunca reescreva arquivos inteiros nem cole blocos longos no chat. Explicações em tópicos curtos.
- Os arquivos do projeto usam **CRLF** (Windows). Gere os patches preservando CRLF. Se falhar para o usuário: `git apply --ignore-whitespace`.
- Valide cada patch antes de entregar (`git apply --check` contra uma cópia limpa). Se não puder rodar `tsc`/`build`, diga isso explicitamente.
- Antes de mudar algo, leia o arquivo atual. Não presuma que o código ainda é o do relatório de auditoria.
- Ao propor mudança de schema, informe: comando de banco, SQL de pré/pós-migração se houver dados existentes, e impacto em dados atuais.
- Qualquer funcionalidade nova deve respeitar as **regras invariantes** das seções 4 e 5.

## 1. Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16.1 (App Router, Turbopack), React 19, TypeScript |
| Estilo | Tailwind CSS v4, shadcn/ui (`components/ui`), lucide-react |
| Banco | PostgreSQL (Neon, driver HTTP — **sem transações interativas**) via Drizzle ORM |
| Validação | Zod 4 (`import { z } from "zod"`) |
| Painel | react-admin (`/admin`) sobre rotas `app/api/*` (formato ra-data-simple-rest) |
| Upload | UploadThing (`/api/uploadthing`) |
| Auth | Sessão própria (sem Clerk/Auth.js) |

Variáveis de ambiente: `DATABASE_URL`, `AUTH_SECRET` (≥ 32 chars; HMAC dos códigos dos alunos — trocar invalida todos os códigos), `UPLOADTHING_TOKEN`.

Banco: o projeto usa `npm run db:push` (drizzle-kit). Existem `db:generate`/`db:migrate`, mas o histórico de migrações original não reflete o banco; só adote migrações após fazer baseline.

## 2. Perfis e modelo de acesso

- **admin**: acesso total; cria contas de professores no painel (`/admin` → "Professores e admins"); gerencia anúncios; edita/exclui resultados.
- **teacher (professor)**: cria **turmas**, cadastra **alunos** (individual ou em lote) e entrega os códigos, cria **provas/questões/alternativas** e libera cada prova para turmas. Só enxerga o que é dele.
- **student (aluno)**: entra em `/entrar` **somente com o código** (formato `XXXX-XXXX`). Não há e-mail/senha de aluno. Só vê provas **ativas** liberadas para a **turma** dele.
- Contas de professor/admin: criadas pelo admin (sem autocadastro). Primeiro admin: `ADMIN_PASSWORD='...' npm run admin:create -- email "Nome"`.
- Login da equipe: `/entrar/professor` (e-mail + senha).

## 3. Arquitetura (mapa do código)

```
lib/session.ts        identidade/autorização (ÚNICO ponto): getSessionUser, requireUser,
                      requireStudent, requireStaff, requireAdmin, requireUserPage,
                      createSession, destroySession, destroySessionsFor
lib/scope.ts          escopo por dono: assertExam/Class/Question/Option/Student/Result,
                      subconsultas ownedExamIds/ownedClassIds/...  (professor de outro → 404)
lib/http.ts           handle() (try/catch + checagem de Origin/CSRF), HttpError, parseId,
                      readJson, listResponse (Content-Range p/ react-admin)
lib/validators.ts     schemas Zod (allowlist de campos; campos extras são descartados)
lib/rate-limit.ts     rateLimit / isRateLimited (tabela rate_limits, upsert atômico)
lib/password.ts       scrypt (hash/verify) + verifyDummy (tempo constante p/ e-mail inexistente)
lib/access-code.ts    geração/normalização/HMAC do código do aluno
lib/exam-service.ts   deadline, getAvailableExam, persistAnswers, finalizeAttempt,
                      getResultForUser  ← núcleo da integridade da prova
lib/exam-classes.ts   anexa classIds às provas
lib/transparency.ts   monta o relatório público (consultas); lib/transparency-stats.ts = estatística pura e testável
actions/              Server Actions: auth, start-exam, save-answer, submit-exam,
                      log-exam-event, get-exam-data
middleware.ts         filtro rápido (Edge): só checa a PRESENÇA do cookie
app/entrar/           login do aluno (código) e /entrar/professor
app/(main)/           área do aluno (dashboard, progress, announcements, pointBank, exam)
app/admin/            react-admin; resources por perfil (app.tsx)
app/api/              rotas do painel (todas com requireStaff/requireAdmin + escopo)
app/api/public/       ÚNICA área sem login: /api/public/transparency (somente agregados anonimizados)
scripts/              create-admin.ts, issue-student-codes.ts, seed-demo.ts, sql/*.sql
docs/API-TRANSPARENCIA.md   contrato da API pública
```

Tabelas principais: `users` (admin/teacher), `sessions`, `students` (`user_id` PK texto, `code_hash`, `class_id`, `active`), `classes` (dono = professor), `exam_classes` (prova × turma), `exams` (`owner_id`, `duration_minutes`, `max_attempts`, `show_answers`, `is_active`), `questions`, `question_options` (`is_correct`), `exam_attempts` (`expires_at`), `exam_answers` (`marked_for_review`), `exam_results`, `exam_events`, `rate_limits`. Campos de transparência: `questions.subject`, `exams.series`/`round`, `classes.unit`/`cohort`/`public_report`.

## 4. Regras de segurança invariantes (não quebrar)

**Autenticação e sessão**
- Cookie `edukhan_session`: `HttpOnly`, `SameSite=Lax`, `Secure` em produção. O cookie guarda token aleatório; o banco guarda **só o SHA-256**. Aluno: 12 h; equipe: 7 dias.
- `getSessionUser` revalida a cada requisição: sessão válida **e** aluno/usuário existente e `active`. Desativar/excluir/regerar código chama `destroySessionsFor`.
- O middleware **não** autentica; só filtra. Toda página, Server Action e handler valida a sessão de novo.
- Senhas: scrypt (N=16384, r=8, p=1), mínimo 10 caracteres. Mensagens de erro de login genéricas.
- Código do aluno: 8 símbolos de um alfabeto de 31 (sem I, L, O, 0, 1), ≈ 39,6 bits. Armazenado como **HMAC-SHA256 com `AUTH_SECRET`**; o código em claro só aparece **uma vez** (no cadastro/regeração).
- Rate limit de login conta **apenas falhas**: aluno 20/10 min por IP e 600/10 min global; equipe 20/15 min por IP e 8/15 min por e-mail.

**Integridade da prova (tudo validado no servidor)**
- O gabarito (`is_correct`) **nunca** sai do servidor antes de a tentativa terminar. Consultas de prova em andamento selecionam colunas explícitas de opções (`id, content, imageSrc`). O gabarito só é enviado se `exams.show_answers` = true **e** a tentativa estiver encerrada.
- O prazo é `exam_attempts.expires_at` (início + duração), do servidor. O relógio do cliente é só visual e usa o deslocamento do horário do servidor. Tolerância de envio: 60 s (`SUBMIT_GRACE_MS`). Tentativa expirada é finalizada automaticamente.
- A nota é calculada **só no servidor** a partir de `exam_answers` (join com `is_correct`, conferindo que a opção pertence à questão e a questão ao exame da tentativa). O payload do cliente nunca define nota.
- O `examId` vem **sempre da tentativa**, nunca da URL.
- Tentativas: `max_attempts` por aluno/prova; índice único parcial garante **uma tentativa aberta** por aluno/prova. Criar tentativa só por Server Action `startExam` (nunca por GET).
- Uma resposta por questão (`unique(attempt, question)`); um resultado por tentativa (`unique(attempt)`). `finalizeAttempt` é **idempotente** (necessário porque o driver HTTP não tem transação).
- Disponibilidade para o aluno: prova ativa **e** `exam_classes` contém a turma dele.
- Foco/antifraude: o cliente apenas **registra** eventos (`tab_hidden`, `fullscreen_exit`, `copy_attempt`, `paste_attempt`, `context_menu`) em `exam_events`; o professor vê a contagem em "Saídas de foco". Não encerrar prova por esses eventos; não bloquear atalhos de teclado (acessibilidade).
- Rate limits: `start` 20/min por usuário, `save` 120/min por tentativa, `submit` 15/min por usuário, eventos 60/10 min por tentativa.

**Controle de acesso nas APIs**
- Toda rota `app/api/*` começa com `requireStaff()` ou `requireAdmin()` **dentro do handler** e é envolvida por `handle()`.
- Professor: sempre filtrar listas e checar acesso por dono com `lib/scope.ts`. Recurso alheio responde **404**. Ao mover registros (ex.: `examId`, `classId`, `questionId` no corpo de PUT), validar também o **destino**.
- Somente admin: usuários, anúncios, criar/editar/excluir resultados.
- Nunca usar `...body` em `.set()`/`.values()`: sempre schema Zod com allowlist.
- Mutações (POST/PUT/DELETE) em rotas exigem `Origin` igual ao host (feito no `handle()`).
- Nunca retornar `password_hash` nem `code_hash`.

**Hardening**
- Sem `dangerouslySetInnerHTML` com conteúdo de usuário. Drizzle sempre parametrizado (nada de SQL por concatenação; `sql.raw` só com número validado).
- Imagens: URLs `https://` ou relativas; `next.config.ts` restringe hosts de imagem.
- Headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS e CSP parcial (`frame-ancestors`, `base-uri`, `object-src`, `form-action`).
- Segredos só em variáveis de ambiente; nunca no repositório.

**LGPD (alunos, em geral menores — art. 14)**
- Minimização: aluno tem só **nome**, turma e código. Não coletar nascimento/escola/cidade sem necessidade.
- Pendências organizacionais: política de privacidade, consentimento dos responsáveis, prazo de retenção, fluxo de exclusão/exportação de dados.

## 4B. Transparência pública (API anonimizada) — regras invariantes

- Endpoint `GET /api/public/transparency[?series=chave]`; sem login, cache de 1 h, 60 req/min por IP, CORS só para `PUBLIC_STATS_ORIGINS`. Contrato em `docs/API-TRANSPARENCIA.md`.
- **Nunca** expor nome, código, ID de aluno/turma/prova ou qualquer identificador. Só números agregados.
- **Opt-in por turma**: só entram turmas com `classes.public_report = true`, definido **apenas pelo admin** (junto com `unit` e `cohort`). Professor não altera esses campos.
- **Tamanho mínimo de grupo** `PUBLIC_MIN_GROUP` (padrão 5, nunca < 3): grupos menores são suprimidos; unidades pequenas são fundidas em "Outras unidades" (inclusive puxando a menor unidade visível se o resto ficar pequeno) para impedir dedução por subtração. Cohortes (Edukhan/controle) são suprimidas juntas se uma for pequena.
- Cada aluno conta **uma vez por prova** (primeira tentativa concluída). Evolução = primeira × última rodada da série, só quem fez as duas.
- Honestidade estatística: toda diferença sai com **IC95%**; com controle usa-se diferença-em-diferenças (Welch). `verdict` ∈ favoravel/desfavoravel/inconclusivo/…/dados_insuficientes. O site **não deve** usar palavras mais fortes que o `verdict` ("comprovado", "eficácia") nem omitir `n` e `ci95`.
- Alterar `lib/transparency-stats.ts` exige reexecutar os testes de calibração (taxa de falso positivo ≈ 5% com efeito zero; cobertura do IC ≈ 95%) e o teste de "nenhum identificador no JSON".
- Dados de demonstração (`npm run seed:demo`) são marcados `[DEMO]`; **nunca** usar `--with-results --public` em produção.

## 5. Padrões visuais e de UX da área de provas

Princípio: **calma, legibilidade e zero distração**. Estilo "caderno de prova": fundo `stone-50`, cartão branco, tinta `stone-900`.

- Tipografia: **Atkinson Hyperlegible** (400/700), aplicada só em `app/(main)/exam/layout.tsx`. Enunciados `text-[1.1875rem] leading-8`, largura de leitura `max-w-[68ch]`, `whitespace-pre-wrap`. Números com `tabular-nums`.
- Cores: azul `blue-700` = identidade/seleção/progresso; **âmbar** = atenção e "marcada para revisão" (incluindo os últimos 5 min); verde/vermelho só no gabarito, **sempre com ícone e texto** (nunca só cor).
- **Modo foco**: durante `/exam/[id]/attempt/[id]/take`, o `AppShell` esconde sidebar e cabeçalho mobile.
- Cabeçalho fixo: título, **cronômetro discreto** (mostra "N min restantes"; vira `mm:ss` e âmbar nos últimos 5 min; pode ser ocultado, mas reaparece nos últimos 5 min), barra de progresso (`role="progressbar"`), indicador "Salvando / Salvo / Sem conexão" (`aria-live`), botão Finalizar. Anúncio para leitor de tela apenas em 10, 5 e 1 min.
- Alternativas: `input[type=radio]` nativo (`sr-only`) + visual próprio; estados normal, hover, foco visível, selecionada, bloqueada (`disabled`). Letra A–J em círculo.
- Marcar para revisar: botão com `aria-pressed`, ícone de bandeira.
- Mapa de questões: grade de botões numerados (respondida = azul cheio; em branco = contorno; marcada = bandeira âmbar; atual = anel). Lateral fixa no desktop; gaveta (`Sheet` inferior) + barra inferior no celular. Cada botão tem `aria-label` com estado.
- Finalização: diálogo que lista questões em branco e marcadas; botão "Voltar e revisar" e "Enviar prova"; sem `alert()`.
- Avisos de saída de foco: faixa âmbar informativa e não punitiva.
- Resultado: anel de aproveitamento, mensagem por faixa (≥80, ≥60, ≥40, abaixo), acertos/erros/em branco/tempo, "Tentar de novo (N restantes)", revisão do gabarito somente se `show_answers`.
- Acessibilidade mínima: contraste AA, foco visível, alvos ≥ 44 px no mobile, nada depende só de cor, respeitar `prefers-reduced-motion` ao adicionar animações.
- Estado da prova no cliente: hook `use-exam-session.ts` (autosave com fila ordenada por resposta, reenvio no envio final, relógio pelo servidor). A UI não deve reimplementar essa lógica.

## 6. Fluxos de referência

- **Professor**: cria turma → cadastra alunos (em lote) → copia/baixa os códigos (exibidos uma vez) → cria prova (duração, tentativas, ativa, mostrar gabarito, turmas) → cria questões e alternativas → acompanha `exam_results` (nota + saídas de foco).
- **Aluno**: `/entrar` com código → dashboard → página da prova (regras, duração, tentativas) → "Começar prova" (Server Action) → responde com autosave → finaliza ou tempo acaba → resultado.
- **Código perdido**: professor/admin usa "Gerar novo código" (invalida o anterior e derruba sessões).
- **Alunos legados** (sem código): `npm run students:codes` gera `codigos-alunos.csv` (apagar depois de entregar).

## 7. Checklist para toda nova funcionalidade ou revisão de deploy

1. Rota/Action nova tem `require*` no início e `handle()` (rotas)? Checa **dono** do recurso (404 se alheio)?
2. Entrada validada com Zod (allowlist), sem mass assignment? IDs via `parseId`?
3. Algum dado sensível (gabarito, hashes, dados de outros alunos) pode chegar ao cliente (props SSR, JSON, aba Network)?
4. Regra de tempo/tentativa/nota depende só do servidor?
5. Operação crítica é idempotente e resistente a corrida/duplo clique (lembrar: sem transações)?
6. Há rate limit em rota sensível a abuso?
7. Novo dado pessoal? Justificar (minimização) e atualizar a política/LGPD.
8. UI nova na área de provas segue a seção 5 e o modo foco?
9. Mudança de schema: `db:push` em branch de teste do Neon primeiro; informar SQL de pré/pós-migração se houver dados.
10. Rodar `npx tsc --noEmit`, `npm run build` e testar fluxos de admin, professor e aluno (dois navegadores).
11. Deploy: `AUTH_SECRET` definido em produção; sem variáveis do Clerk; `Secure` ativo (HTTPS).

## 8. Backlog conhecido (ainda não feito)

- Renomear `middleware.ts` para `proxy.ts` (aviso de depreciação do Next 16).
- CSP completa com nonce; revisar `npm audit` (há vulnerabilidades em dependências; não usar `--force` às cegas).
- Política de privacidade, consentimento dos responsáveis e rotina de retenção/exclusão (LGPD).
- Importar os resultados históricos de 2024 (planilhas) para a API de transparência (hoje só provas feitas na plataforma entram).
- Página/gráficos de transparência no site do Edukhan consumindo a API.
- Suporte a fórmulas (KaTeX) nos enunciados — exige nova dependência.
- Tela de resultados para o professor com detalhamento por questão/aluno (hoje só nota e saídas de foco).
- Migrar para migrações versionadas (baseline do banco atual) em vez de `db:push`.
- Testes automatizados (integridade de prova, escopo por professor, rate limit).
- Lojinha (`components/lojinhaPremios.tsx`) consome API externa no cliente; avaliar proxy no servidor.
- Formulário "criar resultado" do admin referencia recurso inexistente (`exam_attempts`).
- Sessão deslizante/renovação e página "minhas sessões" para a equipe (opcional).

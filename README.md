<div align="center">

# 📝 Edukhan Avaliações

**Plataforma web para aplicar provas, acompanhar o progresso dos alunos e gerenciar tudo em um painel administrativo. Desenvolvida para a ONG Edukhan.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Drizzle](https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team)
[![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white)](https://neon.tech)

[**🔗 Ver online**](https://prova.edukhan.ong.br/) · [Reportar um bug](../../issues)

<img src="https://i.imgur.com/NHXer9E.png" alt="Tela do Edukhan Avaliações" width="720" />

</div>

---

## ✨ O que é

Sistema em produção usado pela **ONG Edukhan** para aplicar avaliações educacionais. O aluno se cadastra, faz as provas online e acompanha a evolução das notas. A equipe cria provas, questões e avisos, e confere os resultados, tudo pelo painel administrativo.

## 🚀 Funcionalidades

**Para o aluno**
- Cadastro com dados escolares (série, escola, unidade, cidade e UF)
- Lista de provas disponíveis, com controle de tentativas
- Tela de resultado ao final de cada prova
- Gráfico de evolução das notas na página de progresso
- Mural de avisos da ONG
- **Banco de pontos** com loja de prêmios, para estimular a participação

**Modo de prova**
- Tela cheia, com contagem de avisos quando o aluno sai da prova
- Bloqueio de copiar, colar, clique direito, atalhos de inspeção e `PrintScreen`
- Questões de **múltipla escolha** e **verdadeiro ou falso**

**Painel administrativo (React Admin)**
- CRUD de provas, questões, alternativas, alunos, resultados e avisos
- Upload de imagens (UploadThing)

## 🛠️ Stack

| Camada          | Tecnologias                                                |
| --------------- | ---------------------------------------------------------- |
| Framework       | Next.js 16 (App Router, Server Actions) e React 19         |
| Linguagem       | TypeScript                                                 |
| Estilo e UI     | Tailwind CSS 4, shadcn/ui (Radix) e Lucide                 |
| Autenticação    | Sessão própria (cookie HttpOnly) — professor: e-mail/senha; aluno: código |
| Banco de dados  | PostgreSQL no Neon com Drizzle ORM                         |
| Admin           | React Admin com `ra-data-simple-rest`                      |
| Formulários     | React Hook Form e Zod                                      |
| Gráficos        | Recharts                                                   |
| Upload          | UploadThing                                                |

## 🗃️ Modelo de dados

`students` · `exams` · `exam_attempts` · `questions` · `question_options` · `exam_results` · `exam_answers` · `announcements`

## 🧪 Rodando localmente

```bash
git clone https://github.com/tobiasteles/edukhan-avaliacoes.git
cd edukhan-avaliacoes
npm install

cp .env.example .env.local   # preencha as variáveis abaixo

npm run db:push              # cria as tabelas
npm run db:seed              # cria uma prova de teste
npm run dev                  # http://localhost:3000
```

| Variável                                                 | Descrição                      |
| -------------------------------------------------------- | ------------------------------ |
| `DATABASE_URL`                                           | Connection string do Neon      |
| `AUTH_SECRET`                                            | Segredo (32+ chars) p/ HMAC dos códigos dos alunos |
| `UPLOADTHING_TOKEN`                                      | Token do UploadThing           |

Primeiro acesso: `ADMIN_PASSWORD='...' npm run admin:create -- email@dominio.com "Nome"`. O admin cria as contas dos professores no painel; professores cadastram alunos e entregam os códigos de acesso.

Scripts úteis: `npm run db:generate` / `db:migrate` (migrações), `npm run students:codes` (emite códigos para alunos legados), `npm run db:studio` (interface do banco) e `npm run db:reset` (limpa os dados).

## 📁 Estrutura

```
├── actions/        # Server Actions: criar tentativa, salvar progresso, enviar prova
├── app/
│   ├── (marketing)/  # página inicial
│   ├── (main)/       # área do aluno: dashboard, prova, progresso, avisos, banco de pontos
│   ├── admin/        # painel React Admin
│   └── api/          # rotas REST usadas pelo painel e UploadThing
├── components/     # UI (shadcn), sidebar e loja de prêmios
├── db/             # schema Drizzle e queries
└── scripts/        # seed e reset
```

## 🤝 Sobre o projeto

Desenvolvido para a ONG Edukhan e publicado em produção. Os dados de exemplo deste repositório são fictícios.

## 👤 Autor

**Tobias Teles** · [Portfólio](https://tobiasteles.vercel.app) · [LinkedIn](https://www.linkedin.com/in/tobias-teles/)

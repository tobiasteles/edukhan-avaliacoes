"use client";

import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-admin";

const passos = [
  { titulo: "Crie a turma", texto: "Dê um nome, como “6º ano manhã”.", botao: "Nova turma", para: "/classes/create" },
  { titulo: "Cadastre os alunos", texto: "Um por um ou a lista inteira. Guarde os códigos.", botao: "Ver alunos", para: "/students" },
  { titulo: "Crie a prova", texto: "Escolha o tempo e marque as turmas.", botao: "Nova prova", para: "/exams/create" },
  { titulo: "Escreva as questões", texto: "Uma de cada vez, escolhendo a prova.", botao: "Nova questão", para: "/questions/create" },
  { titulo: "Coloque as alternativas", texto: "Marque só uma como correta em cada questão.", botao: "Nova alternativa", para: "/question_options/create" },
  { titulo: "Veja os resultados", texto: "A pontuação é o número de acertos.", botao: "Ver resultados", para: "/exam_results" },
];

export const Inicio = () => (
  <Box sx={{ maxWidth: 720, p: 2 }}>
    <Typography variant="h5" component="h1" color="primary" sx={{ fontWeight: 700, mb: 0.5 }}>
      Por onde começar
    </Typography>
    <Typography sx={{ mb: 2 }}>Para aplicar uma prova, siga a ordem abaixo.</Typography>
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none" }}>
      {passos.map((p, i) => (
        <Box component="li" key={p.titulo} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, py: 2, borderTop: 1, borderColor: "divider" }}>
          <Box aria-hidden sx={{ width: 40, height: 40, display: "grid", placeItems: "center", bgcolor: "primary.main", color: "#fff", fontWeight: 700 }}>
            {i + 1}
          </Box>
          <Box sx={{ flex: 1, minWidth: 180 }}>
            <Typography component="h2" sx={{ fontWeight: 700 }}>{p.titulo}</Typography>
            <Typography variant="body2">{p.texto}</Typography>
          </Box>
          <Button component={Link} to={p.para} variant="outlined">{p.botao}</Button>
        </Box>
      ))}
    </Box>
  </Box>
);

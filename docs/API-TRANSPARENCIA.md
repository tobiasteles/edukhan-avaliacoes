# API pública de transparência (anonimizada)

`GET /api/public/transparency` — sem login. Alimenta a seção "Transparência" do site do Edukhan.

Parâmetros: `?series=chave-da-serie` (opcional; letras minúsculas, números e hífen).
Cache: `s-maxage=3600` (1 h). Limite: 60 requisições/min por IP.

## Variáveis de ambiente (app de provas)

| Variável | Para quê |
|---|---|
| `PUBLIC_STATS_ORIGINS` | Origens do site de transparência que chamam a API **pelo navegador** (CORS), separadas por vírgula. Se o site buscar no servidor (SSR/ISR), não precisa. |
| `PUBLIC_MIN_GROUP` | Tamanho mínimo de grupo (padrão 5; o código nunca aceita menos que 3). |

## Como os dados entram

1. O **admin** marca a turma em *Turmas*: unidade (nome público), grupo (`Edukhan` ou `Controle`) e **"Autorizar divulgação anonimizada"**. Turmas sem autorização **nunca** aparecem.
2. Provas que se comparam recebem a mesma **série** e **rodada** (1, 2...) no cadastro da prova. Questões recebem **disciplina**.
3. A API usa a **primeira tentativa concluída** de cada aluno em cada prova e compara a primeira e a última rodada da série (apenas quem fez as duas).

## Garantias de privacidade

- Nunca sai nome, código, ID de aluno ou de turma — só números agregados.
- Todo grupo com menos de `PUBLIC_MIN_GROUP` alunos é suprimido (`{"suppressed": true}`).
- Unidades pequenas são fundidas em "Outras unidades" (e uma unidade maior pode ser fundida junto) para que nenhum valor possa ser deduzido por subtração.
- O nome da unidade é publicado **como digitado pelo admin**. Para unidades sensíveis (ex.: medidas socioeducativas), use um apelido.

## Formato da resposta (resumido)

```json
{
  "generatedAt": "2026-12-06T12:00:00.000Z",
  "minGroupSize": 5,
  "method": ["Cada aluno conta uma vez por prova...", "..."],
  "series": [{
    "key": "diagnostico-2026",
    "rounds": [
      { "round": 1, "participants": 40, "meanPct": 46.5 },
      { "round": 2, "participants": 35, "meanPct": 54.8 }
    ],
    "evolution": {
      "fromRound": 1, "toRound": 2,
      "overall": {
        "n": 31, "meanBefore": 46.5, "meanAfter": 54.8, "meanDelta": 8.3,
        "ci95": [5.8, 10.7], "improvedPct": 90.9, "samePct": 0, "worsePct": 9.1,
        "improvedCi95": [76.4, 97.0]
      },
      "bySubject": { "matematica": { "...": "mesmo formato de overall" }, "portugues": { "suppressed": true, "minGroupSize": 5 } },
      "byUnit": [ { "unit": "Unidade A", "stats": { "...": "..." } }, { "unit": "Outras unidades", "stats": { "...": "..." } } ],
      "byCohort": { "edukhan": { "...": "..." }, "control": { "...": "..." } },
      "comparison": { "metric": "melhora média (pontos percentuais): Edukhan − controle", "nEdukhan": 22, "nControl": 9, "diff": 7.5, "ci95": [3.5, 11.4] }
    },
    "verdict": "favoravel",
    "conclusions": ["31 alunos fizeram...", "Conclusão: ..."]
  }]
}
```

`verdict`: `favoravel` · `desfavoravel` · `inconclusivo` · `melhora_observada_sem_controle` · `piora_observada_sem_controle` · `dados_insuficientes`.
`comparison` só existe se **ambos** os grupos (Edukhan e controle) tiverem pelo menos `minGroupSize` alunos pareados.

## Sugestão de gráficos (no estilo do relatório)

- **Linha** `rounds[].meanPct` por rodada (média geral por prova).
- **Barras** antes × depois por disciplina (`bySubject`) e por unidade (`byUnit`), com a barra de erro de `ci95`.
- **Barra** "% que melhorou" (`improvedPct`, com `improvedCi95`).
- **Edukhan × controle** (`byCohort`) e o `comparison` com seu intervalo.
- Mostre `conclusions` e `method` como texto. **Não** reescreva o veredito com palavras mais fortes ("comprovado", "eficácia") do que o `verdict` permite.

## Consumo no site de transparência (exemplo Next.js)

```ts
const res = await fetch(`${process.env.PROVAS_URL}/api/public/transparency`, {
  next: { revalidate: 3600 },
});
const report = await res.json();
```

## Cuidados

- Amostras pequenas geram intervalos largos e, mesmo sem efeito real, cerca de 5% dos testes parecem "favoráveis" por acaso. Divulgue o `ci95` e o `n` junto com as médias.
- Comparação com controle sem sorteio indica associação, não causa.
- Repetir a mesma prova pode elevar notas por familiaridade; prefira versões equivalentes com questões diferentes na rodada 2 quando possível.
- Publicar dados de menores, ainda que agregados, exige base legal e comunicação aos responsáveis/instituições (LGPD).

// Estatística da transparência: funções PURAS (sem banco), fáceis de testar.
// Regras de privacidade: nenhum identificador sai daqui; todo grupo com menos de
// `k` alunos é suprimido; unidades pequenas são fundidas em "Outras unidades".

export type Cohort = "edukhan" | "control";

/** Uma observação = a PRIMEIRA tentativa concluída de um aluno numa prova da série. */
export type Observation = {
  studentId: string; // usado só para parear; nunca é exposto
  unit: string | null;
  cohort: Cohort;
  round: number;
  overall: number; // % de acerto (0-100)
  bySubject: Record<string, number>; // % de acerto por disciplina
};

export type Suppressed = { suppressed: true; minGroupSize: number };

export type PairedStats = {
  suppressed?: false;
  n: number;
  meanBefore: number;
  meanAfter: number;
  meanDelta: number;
  ci95: [number, number];
  improvedPct: number;
  samePct: number;
  worsePct: number;
  improvedCi95: [number, number];
};

export type Verdict =
  | "favoravel"
  | "desfavoravel"
  | "inconclusivo"
  | "melhora_observada_sem_controle"
  | "piora_observada_sem_controle"
  | "dados_insuficientes";

export type SeriesReport = {
  key: string;
  rounds: (
    | { round: number; participants: number; meanPct: number }
    | ({ round: number } & Suppressed)
  )[];
  evolution: null | {
    fromRound: number;
    toRound: number;
    overall: PairedStats | Suppressed;
    bySubject: Record<string, PairedStats | Suppressed>;
    byUnit: { unit: string; stats: PairedStats }[];
    byCohort: Record<string, PairedStats | Suppressed>;
    comparison:
      | null
      | {
          metric: string;
          nEdukhan: number;
          nControl: number;
          diff: number; // melhora média do Edukhan − melhora média do controle (p.p.)
          ci95: [number, number];
        };
  };
  verdict: Verdict;
  conclusions: string[];
};

// ---------- utilidades numéricas ----------
const r1 = (x: number) => Math.round(x * 10) / 10;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const variance = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1);
};

// t de Student bicaudal 95% (tabela; valor conservador para df não inteiro)
const T95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201,
  2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069,
  2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042,
];
export function tCrit95(df: number): number {
  const d = Math.floor(df);
  if (d < 1) return 12.706;
  if (d <= 30) return T95[d - 1];
  if (d <= 40) return 2.021;
  if (d <= 60) return 2.0;
  if (d <= 120) return 1.98;
  return 1.96;
}

// Intervalo de Wilson 95% para proporções
export function wilson95(successes: number, n: number): [number, number] {
  if (n === 0) return [0, 0];
  const z = 1.96;
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

export type Pair = {
  unit: string | null;
  cohort: Cohort;
  before: number;
  after: number;
};

export function pairedStats(pairs: Pair[], k: number): PairedStats | Suppressed {
  const n = pairs.length;
  if (n < k) return { suppressed: true, minGroupSize: k };
  const deltas = pairs.map((p) => p.after - p.before);
  const md = mean(deltas);
  const se = Math.sqrt(variance(deltas) / n);
  const t = tCrit95(n - 1);
  const improved = deltas.filter((d) => d > 0).length;
  const worse = deltas.filter((d) => d < 0).length;
  const same = n - improved - worse;
  const [lo, hi] = wilson95(improved, n);
  return {
    n,
    meanBefore: r1(mean(pairs.map((p) => p.before))),
    meanAfter: r1(mean(pairs.map((p) => p.after))),
    meanDelta: r1(md),
    ci95: [r1(md - t * se), r1(md + t * se)],
    improvedPct: r1((improved / n) * 100),
    samePct: r1((same / n) * 100),
    worsePct: r1((worse / n) * 100),
    improvedCi95: [r1(lo * 100), r1(hi * 100)],
  };
}

// Diferença das melhorias (diferença-em-diferenças) com IC de Welch
export function diffInDiff(edukhan: number[], control: number[]) {
  const nA = edukhan.length;
  const nB = control.length;
  const vA = variance(edukhan) / nA;
  const vB = variance(control) / nB;
  const diff = mean(edukhan) - mean(control);
  const se = Math.sqrt(vA + vB);
  if (se === 0) return { diff: r1(diff), ci95: [r1(diff), r1(diff)] as [number, number] };
  const df = (vA + vB) ** 2 / ((vA ** 2) / (nA - 1) + (vB ** 2) / (nB - 1));
  const t = tCrit95(df);
  return { diff: r1(diff), ci95: [r1(diff - t * se), r1(diff + t * se)] as [number, number] };
}

// ---------- agrupamento por unidade sem vazar grupos pequenos ----------
export function groupUnits(pairs: Pair[], k: number): { unit: string; pairs: Pair[] }[] {
  const byUnit = new Map<string, Pair[]>();
  for (const p of pairs) {
    const key = p.unit ?? "Outras unidades";
    byUnit.set(key, [...(byUnit.get(key) ?? []), p]);
  }
  const shown: { unit: string; pairs: Pair[] }[] = [];
  let merged: Pair[] = byUnit.get("Outras unidades") ?? [];
  byUnit.delete("Outras unidades");
  for (const [unit, ps] of byUnit) {
    if (ps.length >= k) shown.push({ unit, pairs: ps });
    else merged = merged.concat(ps);
  }
  // O resto fundido também não pode ficar pequeno (senão seria dedutível por subtração).
  if (merged.length > 0 && merged.length < k && shown.length > 0) {
    shown.sort((a, b) => a.pairs.length - b.pairs.length);
    const smallest = shown.shift()!;
    merged = merged.concat(smallest.pairs);
  }
  if (merged.length >= k) shown.push({ unit: "Outras unidades", pairs: merged });
  // Um único grupo seria idêntico ao total: não acrescenta informação.
  return shown.length >= 2 ? shown : [];
}

const fmt = (x: number) => x.toFixed(1).replace(".", ",");
const pp = (x: number) => `${x > 0 ? "+" : ""}${fmt(x)}`;
const SUBJECT_LABEL: Record<string, string> = {
  matematica: "Matemática",
  portugues: "Língua Portuguesa",
  outra: "Outras disciplinas",
};

export function buildSeriesReport(key: string, obs: Observation[], k: number): SeriesReport {
  const rounds = [...new Set(obs.map((o) => o.round))].sort((a, b) => a - b);

  const roundStats: SeriesReport["rounds"] = rounds.map((round) => {
    const rows = obs.filter((o) => o.round === round);
    if (rows.length < k) return { round, suppressed: true as const, minGroupSize: k };
    return { round, participants: rows.length, meanPct: r1(mean(rows.map((r) => r.overall))) };
  });

  if (rounds.length < 2) {
    return {
      key,
      rounds: roundStats,
      evolution: null,
      verdict: "dados_insuficientes",
      conclusions: ["Ainda há apenas uma prova aplicada nesta série; não é possível medir evolução."],
    };
  }

  const first = rounds[0];
  const last = rounds[rounds.length - 1];
  const byStudent = new Map<string, Map<number, Observation>>();
  for (const o of obs) {
    const m = byStudent.get(o.studentId) ?? new Map<number, Observation>();
    m.set(o.round, o);
    byStudent.set(o.studentId, m);
  }

  const both = [...byStudent.values()]
    .map((m) => ({ a: m.get(first), b: m.get(last) }))
    .filter((x): x is { a: Observation; b: Observation } => !!x.a && !!x.b);

  const pairs: Pair[] = both.map(({ a, b }) => ({
    unit: b.unit,
    cohort: b.cohort,
    before: a.overall,
    after: b.overall,
  }));

  const overall = pairedStats(pairs, k);

  const subjects = new Set<string>();
  both.forEach(({ a, b }) => {
    Object.keys(a.bySubject).forEach((s) => b.bySubject[s] !== undefined && subjects.add(s));
  });
  const bySubject: Record<string, PairedStats | Suppressed> = {};
  for (const s of subjects) {
    const ps: Pair[] = both
      .filter(({ a, b }) => a.bySubject[s] !== undefined && b.bySubject[s] !== undefined)
      .map(({ a, b }) => ({ unit: b.unit, cohort: b.cohort, before: a.bySubject[s], after: b.bySubject[s] }));
    bySubject[s] = pairedStats(ps, k);
  }

  const byUnit = groupUnits(pairs, k).map((g) => ({
    unit: g.unit,
    stats: pairedStats(g.pairs, k) as PairedStats,
  }));

  const cohorts: Cohort[] = ["edukhan", "control"];
  const cohortPairs = Object.fromEntries(cohorts.map((c) => [c, pairs.filter((p) => p.cohort === c)])) as Record<Cohort, Pair[]>;
  const presentCohorts = cohorts.filter((c) => cohortPairs[c].length > 0);
  const anyCohortSmall = presentCohorts.length >= 2 && presentCohorts.some((c) => cohortPairs[c].length < k);
  const byCohort: Record<string, PairedStats | Suppressed> = {};
  if (presentCohorts.length >= 2) {
    for (const c of presentCohorts) {
      byCohort[c] = anyCohortSmall ? { suppressed: true, minGroupSize: k } : pairedStats(cohortPairs[c], k);
    }
  }

  let comparison: NonNullable<SeriesReport["evolution"]>["comparison"] = null;
  if (cohortPairs.edukhan.length >= k && cohortPairs.control.length >= k) {
    const d = diffInDiff(
      cohortPairs.edukhan.map((p) => p.after - p.before),
      cohortPairs.control.map((p) => p.after - p.before)
    );
    comparison = {
      metric: "melhora média (pontos percentuais): Edukhan − controle",
      nEdukhan: cohortPairs.edukhan.length,
      nControl: cohortPairs.control.length,
      diff: d.diff,
      ci95: d.ci95,
    };
  }

  // ---------- veredito e conclusões ----------
  let verdict: Verdict = "dados_insuficientes";
  const conclusions: string[] = [];

  if ("suppressed" in overall && overall.suppressed) {
    conclusions.push(
      `Ainda não há alunos suficientes com as duas provas (mínimo de ${k} por grupo) para divulgar resultados desta série.`
    );
  } else if (!overall.suppressed) {
    const o = overall;
    conclusions.push(
      `${o.n} alunos fizeram a primeira e a última prova da série. A média de acertos passou de ${fmt(o.meanBefore)}% para ${fmt(o.meanAfter)}% (${pp(o.meanDelta)} pontos; intervalo de confiança de 95%: ${pp(o.ci95[0])} a ${pp(o.ci95[1])}).`
    );
    conclusions.push(
      `${fmt(o.improvedPct)}% dos alunos melhoraram, ${fmt(o.samePct)}% ficaram iguais e ${fmt(o.worsePct)}% pioraram.`
    );
    for (const [s, st] of Object.entries(bySubject)) {
      if (!st.suppressed) {
        conclusions.push(
          `${SUBJECT_LABEL[s] ?? s}: ${fmt(st.meanBefore)}% → ${fmt(st.meanAfter)}% (${pp(st.meanDelta)} pontos; ${fmt(st.improvedPct)}% melhoraram).`
        );
      }
    }
    if (comparison) {
      const c = comparison;
      conclusions.push(
        `Comparando com o grupo de controle (${c.nControl} alunos), a melhora do grupo Edukhan (${c.nEdukhan} alunos) foi ${pp(c.diff)} pontos maior (intervalo de confiança de 95%: ${pp(c.ci95[0])} a ${pp(c.ci95[1])}).`
      );
      verdict = c.ci95[0] > 0 ? "favoravel" : c.ci95[1] < 0 ? "desfavoravel" : "inconclusivo";
    } else {
      verdict =
        o.ci95[0] > 0
          ? "melhora_observada_sem_controle"
          : o.ci95[1] < 0
            ? "piora_observada_sem_controle"
            : "inconclusivo";
      conclusions.push(
        "Não há grupo de controle com tamanho suficiente nesta série: a melhora observada não pode ser atribuída com segurança ao programa."
      );
    }
    const text: Record<Verdict, string> = {
      favoravel: "Conclusão: a evidência desta série é favorável — o grupo Edukhan melhorou mais que o controle, e o intervalo de confiança exclui zero.",
      desfavoravel: "Conclusão: a evidência desta série é desfavorável — o grupo Edukhan melhorou menos que o controle.",
      inconclusivo: "Conclusão: os dados desta série são inconclusivos — o intervalo de confiança inclui zero; é preciso mais alunos ou mais aplicações.",
      melhora_observada_sem_controle: "Conclusão: houve melhora estatisticamente detectável, mas sem grupo de controle não é possível afirmar que foi causada pelo programa.",
      piora_observada_sem_controle: "Conclusão: houve piora estatisticamente detectável nesta série; vale investigar as causas.",
      dados_insuficientes: "",
    };
    conclusions.push(text[verdict]);
  }

  return {
    key,
    rounds: roundStats,
    evolution: { fromRound: first, toRound: last, overall, bySubject, byUnit, byCohort, comparison },
    verdict,
    conclusions,
  };
}

export const METHOD_NOTES = (k: number) => [
  "Cada aluno conta uma vez por prova, pela primeira tentativa concluída (refazer a prova não altera os números).",
  "A evolução compara a primeira e a última prova da série, apenas para alunos que fizeram as duas.",
  `Só aparecem turmas autorizadas pela coordenação para divulgação pública e grupos com pelo menos ${k} alunos; grupos menores são fundidos ou omitidos para impedir a identificação de pessoas.`,
  "Nenhum nome, código ou identificador de aluno é compartilhado.",
  "Intervalos de confiança de 95% indicam a margem de incerteza: com poucos alunos eles ficam largos.",
  "Sem sorteio entre grupos, comparações com o grupo de controle indicam associação, não prova de causa.",
  "Repetir a mesma prova pode elevar notas por familiaridade com as questões, e não só por aprendizado.",
];

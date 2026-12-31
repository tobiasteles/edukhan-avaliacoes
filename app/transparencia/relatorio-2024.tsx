import { Barras } from "./barras";

// Texto e médias do relatório de desempenho do Edukhan de 2024. Sem nomes nem fotos de alunos.
const Capitulo = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section className="mt-14 space-y-3 leading-relaxed">
    <h2 className="text-2xl font-bold text-ek-azul">{titulo}</h2>
    {children}
  </section>
);
const Graficos = ({ children }: { children: React.ReactNode }) => <div className="grid gap-5 pt-2 sm:grid-cols-2">{children}</div>;
const antesDepois = (antes: number, depois: number) => [
  { nome: "Agosto", valor: antes },
  { nome: "Dezembro", valor: depois, destaque: true },
];
const duas = (a: string, va: number, b: string, vb: number) => [
  { nome: a, valor: va, destaque: true },
  { nome: b, valor: vb },
];

export function Relatorio2024() {
  return (
    <>
      <Capitulo titulo="O problema que queremos resolver">
        <p>
          Muitas crianças e jovens avançam de série sem dominar o que veio antes. O Edukhan trabalha esse atraso com
          aulas de reforço em Matemática e Português, apoiadas na plataforma Khan Academy.
        </p>
        <p>
          Para saber se funciona, aplicamos em 2024 provas de 20 questões, 10 de cada matéria, com conteúdo do 2º ao 5º
          ano do Ensino Fundamental.
        </p>
      </Capitulo>

      <Capitulo titulo="Associação Viver, na Estrutural">
        <p>
          Desde 1990, a associação acolhe crianças e adolescentes em situação de vulnerabilidade, com reforço, esporte,
          cultura e alimentação. O Edukhan chegou em julho, com duas horas semanais de Matemática. Português entrou em
          setembro.
        </p>
        <p>
          Fizemos uma prova no fim de agosto e outra no começo de dezembro. Entre 22 alunos analisados, 77,3% melhoraram
          em Matemática e 81,8% em Português.
        </p>
        <Graficos>
          <Barras titulo="Matemática, 10 e 11 anos" dados={antesDepois(49.5, 54.1)} />
          <Barras titulo="Português, 10 e 11 anos" dados={antesDepois(22.1, 29.7)} />
          <Barras titulo="Matemática, 12 a 15 anos" dados={antesDepois(47.9, 54.8)} />
          <Barras titulo="Português, 12 a 15 anos" dados={antesDepois(22.8, 34.1)} />
        </Graficos>
        <p>
          As médias subiram nos dois grupos, mas as de Português continuam baixas. Não houve grupo de comparação, então
          parte da melhora pode vir da própria escola.
        </p>
      </Capitulo>

      <Capitulo titulo="CEM 1 do Guará">
        <p>
          Na escola pública de Ensino Médio, o Edukhan chegou em 2023. No segundo semestre de 2024, três turmas tiveram
          uma hora semanal na eletiva Jogos Matemáticos, com aulas pontuais de Português.
        </p>
        <p>
          No fim do ano, 61 alunos do 1º e 2º anos fizeram a mesma prova: 22 do projeto e 39 de fora.
        </p>
        <Graficos>
          <Barras titulo="Matemática" dados={duas("Com Edukhan", 81, "Sem Edukhan", 62.9)} />
          <Barras titulo="Português" dados={duas("Com Edukhan", 45.8, "Sem Edukhan", 44.1)} />
        </Graficos>
        <p>
          A diferença em Matemática é grande, e em Português os dois grupos quase empatam. Como não houve prova no
          começo, não sabemos quanto dessa distância já existia.
        </p>
      </Capitulo>

      <Capitulo titulo="Casa de Ismael">
        <p>
          Fundada em 1964, a instituição atende desde a educação infantil até a formação de jovens. Foi um dos primeiros
          lugares do Edukhan, em 2023, com quatro turmas no contraturno, de segunda a sexta.
        </p>
        <Graficos>
          <Barras titulo="Matemática" dados={duas("Casa de Ismael", 46.6, "Associação Viver", 54.1)} />
          <Barras titulo="Português" dados={duas("Casa de Ismael", 28.1, "Associação Viver", 29.7)} />
        </Graficos>
        <p>
          Aqui temos um retrato, e não uma evolução: a comparação é com outra unidade. Interpretar texto aparece como a
          principal dificuldade, e ela também atrapalha os problemas de Matemática.
        </p>
      </Capitulo>

      <Capitulo titulo="Onde mais estivemos">
        <p>
          Na Unidade de Internação de Santa Maria, o projeto começou em 2024 com jovens em medida socioeducativa. Poucos
          fizeram as duas provas, por isso não publicamos números.
        </p>
        <p>
          O Edukhan também esteve na Multiplicando Sorrisos, na Semiliberdade Metropolitana, na Unidade de Internação do
          Recanto das Emas, em Recife, em Cubatão e em São Paulo.
        </p>
      </Capitulo>

      <Capitulo titulo="O que concluímos">
        <p>
          <strong>Os sinais são positivos.</strong> Na Associação Viver, a maioria dos alunos acertou mais em dezembro do
          que em agosto. No CEM 1, quem participou foi bem melhor em Matemática.
        </p>
        <p>
          <strong>Ainda não é uma prova definitiva.</strong> Os grupos são pequenos, nem toda unidade teve duas
          medições e não tivemos, ao mesmo tempo, prova inicial e grupo de comparação.
        </p>
        <p>
          <strong>O próximo passo</strong> é medir no começo e no fim do período, comparar com alunos de fora quando
          possível e dar mais atenção à leitura e à interpretação de texto.
        </p>
      </Capitulo>
    </>
  );
}

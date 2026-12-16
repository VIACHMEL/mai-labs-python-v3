import { Illustration } from "./charts";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  FileDown,
  GraduationCap,
  Shuffle,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { lessons, topics } from "./lessons";
import { bank, check, shuffle, type Question } from "./questions";
import { assumptions } from "./math";
import { download, save, read } from "./config";
function typst() {
  const body = lessons
    .map(
      (l, i) =>
        "= " +
        topics[i] +
        "\n\n" +
        l.theory +
        "\n\nФормула LaTeX\n\n`" +
        l.formula +
        "`\n\n" +
        l.flow.replaceAll("|", " → ") +
        "\n\n" +
        l.steps
          .split("|")
          .map((s) => "+ " + s.replaceAll("[", "\\[").replaceAll("]", "\\]"))
          .join("\n") +
        "\n\n" +
        l.cost +
        "\n\n" +
        l.error +
        "\n\n```py\n" +
        l.code +
        "\n```\n\n" +
        l.oral +
        "\n\n" +
        l.answer,
    )
    .join("\n\n#pagebreak()\n");
  download(
    "mai.typ",
    '#set text(lang: "ru")\n= МАИ Labs Python 3.0\n' +
      assumptions +
      "\n\n" +
      body,
  );
}
function Chapter({ i }: { i: number }) {
  const l = lessons[i];
  return (
    <section className="article">
      <h2>{topics[i]}</h2>
      <p>{l.theory}</p>
      <div
        className="formula"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(l.formula, {
            displayMode: true,
            throwOnError: false,
          }),
        }}
      />
      <div className="flow">
        {l.flow.split("|").map((s, j) => (
          <div className="row" key={s}>
            {j > 0 && <ArrowRight />}
            <span>{s}</span>
          </div>
        ))}
      </div>
      <Illustration key={i} i={i} />
      <h3>Решение по шагам</h3>
      <ol>
        {l.steps.split("|").map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h3>Python · разбор по строкам</h3>
      <div className="code">
        {l.code.split("\n").map((line) => {
          const [code, hint] = line.split(" # ");
          return (
            <div key={line}>
              <code>{code}</code>
              <em>{hint}</em>
            </div>
          );
        })}
      </div>
      <button onClick={() => download("lesson-" + (i + 1) + ".py", l.code)}>
        Скачать пример .py
      </button>
      <h3>Сложность</h3>
      <p>{l.cost}</p>
      <h3>Частая ошибка</h3>
      <p>{l.error}</p>
      <h3>{l.oral}</h3>
      <p>{l.answer}</p>
    </section>
  );
}
export function Book({
  initial,
  start,
}: {
  initial: number;
  start: (i: number) => void;
}) {
  const [i, set] = useState(initial),
    [short, toggle] = useState(false);
  return (
    <>
      <div className="heading">
        <h1>Учебник</h1>
        <button onClick={() => window.print()}>
          <FileDown />
          PDF · печать
        </button>
        <button onClick={typst}>Typst</button>
      </div>
      <div className="study">
        <select
          aria-label="Глава"
          value={i}
          onChange={(e) => {
            set(+e.target.value);
            toggle(false);
          }}
        >
          {topics.map((t, j) => (
            <option value={j} key={t}>
              {t}
            </option>
          ))}
        </select>
        <button onClick={() => toggle(!short)}>
          {short ? "К главе" : "Шпаргалка"}
        </button>
        <button className="primary" onClick={() => start(i === 10 ? 6 : i)}>
          Открыть опыт
        </button>
        <a href="./prepare/algorithms.py" download>
          Полный код v2
        </a>
      </div>
      <p>{assumptions}</p>
      {short ? (
        <section>
          {lessons.map((l, j) => (
            <details key={j}>
              <summary>{topics[j]}</summary>
              <p>{l.flow.replaceAll("|", " → ")}</p>
              <p>{l.cost}</p>
              <p>{l.error}</p>
            </details>
          ))}
        </section>
      ) : (
        <Chapter i={i} />
      )}
      <div className="print">
        <h1>МАИ Labs Python 3.0</h1>
        <p>{assumptions}</p>
        {lessons.map((_, j) => (
          <Chapter i={j} key={j} />
        ))}
      </div>
    </>
  );
}
const levels = ["Базовый", "Средний", "Сложный"];
type Stats = Record<string, [number, number]>;
export function Exam() {
  const [topic, choose] = useState(-1),
    [level, filter] = useState(-1),
    [kind, mode] = useState("Тест"),
    [ticket, assign] = useState<Question[]>([]),
    [pos, step] = useState(0),
    [answer, type] = useState(""),
    [correct, mark] = useState<boolean>(),
    [reveal, show] = useState(false),
    [stats, record] = useState<Stats>(read("exam", {})),
    [wins, increment] = useState(0);
  function begin(t = topic, k = kind, d = level) {
    const pool = bank.filter(
      (q) =>
        (t === -1 || t === q.topic) &&
        (d === -1 || q.level === d) &&
        (k !== "Практика" || !q.options),
    );
    const picked = shuffle(pool).slice(
      0,
      k === "Билет" || k === "Устная защита" ? 3 : 10,
    );
    assign(
      picked.map((q) => ({
        ...q,
        options: q.options ? shuffle(q.options) : undefined,
      })),
    );
    step(0);
    type("");
    show(false);
    mark(undefined);
    increment(0);
  }
  const q = ticket[pos],
    oral = kind === "Устная защита";
  function grade(ok: boolean) {
    if (correct !== undefined) return;
    mark(ok);
    increment(wins + Number(ok));
    const [a, b] = stats[q.topic] ?? [0, 0];
    const next: Stats = { ...stats, [q.topic]: [a + Number(ok), b + 1] };
    record(next);
    save("exam", next);
  }
  const plan = topics
    .map((name, i) => {
      const [a, b] = stats[i] ?? [0, 0];
      return { name, i, a, b, score: b ? a / b : 0 };
    })
    .sort((a, b) => a.score - b.score || a.b - b.b);
  return (
    <>
      <div className="heading">
        <h1>Тренажёр</h1>
        <small>{bank.length} вопросов · 11 тем</small>
      </div>
      <div className="study">
        {["Тест", "Билет", "Устная защита", "Практика"].map((k) => (
          <button
            key={k}
            className={kind === k ? "primary" : ""}
            onClick={() => {
              mode(k);
              assign([]);
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="study">
        <select
          aria-label="Тема"
          value={topic}
          onChange={(e) => {
            choose(+e.target.value);
            assign([]);
          }}
        >
          <option value="-1">Все темы</option>
          {topics.map((t, i) => (
            <option key={i} value={i}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Уровень"
          value={level}
          onChange={(e) => {
            filter(+e.target.value);
            assign([]);
          }}
        >
          <option value="-1">Все уровни</option>
          {levels.map((l, i) => (
            <option key={l} value={i}>
              {l}
            </option>
          ))}
        </select>
        <button className="primary" onClick={() => begin()}>
          <Shuffle />
          {ticket.length ? "Новый набор" : "Начать"}
        </button>
      </div>
      {q ? (
        <section className="quiz">
          <small>
            {pos + 1} / {ticket.length} · {topics[q.topic]} · {levels[q.level]}
          </small>
          <h3>{q.text}</h3>
          {oral ? (
            <>
              <p>
                Ответьте вслух и обоснуйте решение. В этом режиме результат
                задаётся самооценкой.
              </p>
              {!reveal ? (
                <button onClick={() => show(true)}>Открыть эталон</button>
              ) : (
                <>
                  <p>
                    {q.answer}. {lessons[q.topic].theory}
                  </p>
                  <h3>Дополнительный вопрос преподавателя</h3>
                  <p>{lessons[q.topic].oral}</p>
                  <details>
                    <summary>Разбор</summary>
                    {lessons[q.topic].answer}
                  </details>
                  <div>
                    <button
                      disabled={correct !== undefined}
                      onClick={() => grade(true)}
                    >
                      Ответил верно
                    </button>
                    <button
                      disabled={correct !== undefined}
                      onClick={() => grade(false)}
                    >
                      Повторить тему
                    </button>
                  </div>
                </>
              )}
            </>
          ) : q.options ? (
            q.options.map((s) => (
              <button
                key={s}
                disabled={correct !== undefined}
                className={s === answer ? "primary" : ""}
                onClick={() => {
                  type(s);
                  grade(check(q, s));
                }}
              >
                {s}
              </button>
            ))
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                grade(check(q, answer));
              }}
            >
              <input
                required
                disabled={correct !== undefined}
                value={answer}
                inputMode="decimal"
                placeholder="Число до 6 знаков после запятой"
                onChange={(e) => type(e.target.value)}
              />
              <button disabled={correct !== undefined}>Проверить</button>
            </form>
          )}
          {correct !== undefined && (
            <div role="status">
              <h3>
                {correct ? "Верно" : "Нужно повторить"} · {q.answer}
              </h3>
              <p>{q.hint}</p>
              <button
                className="primary"
                onClick={() => {
                  step(pos + 1);
                  type("");
                  mark(undefined);
                  show(false);
                }}
              >
                {pos + 1 === ticket.length ? "Итоги" : "Дальше"}
                <ArrowRight />
              </button>
            </div>
          )}
        </section>
      ) : ticket.length > 0 ? (
        <section>
          Верных ответов {wins} из {ticket.length}
        </section>
      ) : null}
      <section className="below">
        <h2>
          <GraduationCap />
          План повторения
        </h2>
        <p>
          Сначала темы с наименьшей долей верных ответов. В статистику входят
          самооценки устной защиты.
        </p>
        {plan.map((t) => (
          <div key={t.i}>
            <div className="row">
              <span>
                {t.name} ·{" "}
                {t.b
                  ? t.a + "/" + t.b + " (" + Math.round(100 * t.score) + " %)"
                  : "нет попыток"}
              </span>
              <button
                onClick={() => {
                  choose(t.i);
                  mode("Тест");
                  filter(-1);
                  begin(t.i, "Тест", -1);
                  window.scrollTo(0, 0);
                }}
              >
                <BookOpen />
                Повторить
              </button>
            </div>
            <progress max="1" value={t.score} />
          </div>
        ))}
      </section>
    </>
  );
}

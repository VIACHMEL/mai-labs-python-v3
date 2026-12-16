import { useEffect, useRef, useState, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BookOpen,
  ChevronRight,
  ChartNoAxesCombined,
  Dna,
  Route,
  Flame,
  GitMerge,
  Grid3X3,
  SlidersHorizontal,
  Play,
  Pause,
  Maximize2,
  Download,
  History,
  GraduationCap,
  Sun,
  Moon,
  ChevronLeft,
  Menu,
  X,
  Save,
  Shuffle,
  RotateCcw,
  StepForward,
  StepBack,
  ChartSpline,
  GitCompareArrows,
  Upload,
  FileText,
  ArrowUpRight,
  Info,
  Rabbit,
  Network,
  FlaskConical,
  BookMarked,
} from "lucide-react";
import {
  defaults,
  assumptions,
  titles,
  type Config,
  type Result,
} from "./math";
import {
  controls,
  read,
  save,
  validate,
  loadFile,
  download,
  fmt,
  csv,
  png,
  ranges,
  type Key,
} from "./config";
import { draw } from "./plot";
const Book = lazy(() => import("./study").then((m) => ({ default: m.Book })));
const Exam = lazy(() => import("./study").then((m) => ({ default: m.Exam })));
import "@fontsource-variable/manrope";
import "./style.css";

const icons = [
  Dna,
  Route,
  GitMerge,
  Flame,
  Grid3X3,
  ChartSpline,
  Activity,
  Network,
  SlidersHorizontal,
  Rabbit,
];
const base: Config = { mode: 0, p: defaults };
type RecordItem = {
  config: Config;
  date: string;
  v: number;
  w?: number;
  ms: number;
  evals: number;
  exact?: number;
  curve: number[];
  id: string;
};
const pages = ["Лаборатория", "Учебник", "Тренажёр", "Эксперименты"];
const tabs = [FlaskConical, BookOpen, GraduationCap, History];
const stepName = (m: number) =>
  [0, 2, 8].includes(m) ? "Поколение" : [6, 7].includes(m) ? "Время" : "Шаг";
const metric = (m: number) =>
  m < 5 ? "Стоимость" : m === 5 ? "Значение f" : m === 8 ? "Ошибка" : "Зайцы";
const second = (m: number) =>
  m === 3 ? "Текущий" : m < 5 ? "Средняя" : "Волки";
const name = (c: Config) =>
  titles[c.mode] + (c.mode === 8 ? (c.p.hybrid ? " · ГА + ЖА" : " · ГА") : "");
const gap = (v: number, e?: number) =>
  e === undefined ? "—" : e === 0 ? fmt(v) : fmt(100 * (v / e - 1)) + " %";
function HistoryView({
  items,
  open,
  clear,
}: {
  items: RecordItem[];
  open: (c: Config) => void;
  clear: () => void;
}) {
  const [selected, set] = useState<string[]>([]);
  const list = items.filter((x) => selected.includes(x.id)),
    colors = ["#2663ec", "#e38535", "#0fa88b", "#9755e7", "#cc437c"];
  const values = list.flatMap((a) => a.curve),
    min = Math.min(...values),
    max = Math.max(...values);
  return (
    <>
      <div className="heading">
        <h1>Эксперименты</h1>
        <button onClick={() => download("history.json", JSON.stringify(items))}>
          JSON
        </button>
        <button
          onClick={() => {
            if (confirm("Очистить локальную историю запусков?")) {
              clear();
              set([]);
            }
          }}
        >
          Очистить
        </button>
      </div>
      <section>
        <h2>
          <GitCompareArrows /> Сравнение запусков
        </h2>
        <p>
          Отметьте до пяти запусков с одной целевой величиной. Для сравнения
          маршрутов используйте одинаковые поля и направления движения. Время
          зависит от устройства.
        </p>
        {list.length > 0 && (
          <>
            <svg viewBox="0 0 800 230" className="comparison">
              <text x="8" y="20">
                {fmt(max)}
              </text>
              <text x="8" y="200">
                {fmt(min)}
              </text>
              {list.map((item, j) => (
                <polyline
                  key={item.id}
                  stroke={colors[j]}
                  strokeWidth="3"
                  fill="none"
                  points={item.curve
                    .map((v, i) =>
                      [
                        100 + (680 * i) / (item.curve.length - 1 || 1),
                        200 - (180 * (v - min)) / (max - min || 1),
                      ].join(","),
                    )
                    .join(" ")}
                />
              ))}
              <text x="100" y="225">
                0 %
              </text>
              <text x="730" y="225">
                100 %
              </text>
            </svg>
            <p>Доля выполненных шагов · итоговая величина по вертикали</p>
            {list.map((a, j) => (
              <p key={a.id} style={{ color: colors[j] }}>
                {name(a.config)} · {a.date} · {fmt(a.v)}
              </p>
            ))}
          </>
        )}
        <div className="overflow">
          <table>
            <thead>
              <tr>
                {[
                  "",
                  "Метод",
                  "Seed",
                  "Итог",
                  "Эталон",
                  "Разрыв",
                  "мс",
                  "Оценки",
                  "",
                ].map((t, i) => (
                  <th key={i}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label="Сравнить"
                      disabled={
                        !selected.includes(a.id) &&
                        (list.length >= 5 ||
                          (list.length > 0 &&
                            metric(list[0].config.mode) !==
                              metric(a.config.mode)))
                      }
                      checked={selected.includes(a.id)}
                      onChange={(e) =>
                        set(
                          e.target.checked
                            ? [...selected, a.id]
                            : selected.filter((x) => x !== a.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    {name(a.config)}
                    <small>{a.date}</small>
                  </td>
                  <td>{a.config.p.seed}</td>
                  <td>
                    {fmt(a.v)}
                    {a.config.mode >= 6 && a.w !== undefined
                      ? " / " + fmt(a.w)
                      : ""}
                  </td>
                  <td>{fmt(a.exact)}</td>
                  <td>{gap(a.v, a.exact)}</td>
                  <td>{fmt(a.ms)}</td>
                  <td>{a.evals}</td>
                  <td>
                    <button onClick={() => open(a.config)}>Повторить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!items.length && (
          <p>Запустите расчёт для сохранения первого результата.</p>
        )}
      </section>
    </>
  );
}
function App() {
  const [page, setPage] = useState(0),
    [menu, setMenu] = useState(false),
    [dark, theme] = useState(read("dark", false));
  const [config, edit] = useState<Config>(base),
    [active, setActive] = useState<Config>(base),
    [result, setResult] = useState<Result>(),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [items, log] = useState<RecordItem[]>(read("runs", [])),
    [presets, store] = useState<Config[]>(read("presets", []));
  const [index, seek] = useState(0),
    [playing, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [angle, rotate] = useState(0.67),
    [modal, show] = useState(""),
    [large, expand] = useState(false);
  const worker = useRef<Worker | null>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    chart = useRef<HTMLCanvasElement>(null);
  const { mode: m, p } = config,
    end = result ? result.frames.length - 1 : 0,
    f = result?.frames[index],
    last = result?.frames.at(-1);
  const dirty =
    JSON.stringify(config.p) !== JSON.stringify(active.p) ||
    config.grid !== active.grid ||
    m !== active.mode;
  function run(c: Config, record = true) {
    try {
      c = validate(c);
    } catch (e) {
      fail(String(e));
      return;
    }
    worker.current?.terminate();
    play(false);
    fail("");
    setBusy(true);
    const w = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onerror = (e) => {
      setBusy(false);
      fail(e.message);
    };
    w.onmessage = ({ data }) => {
      if (worker.current !== w) return;
      setBusy(false);
      w.terminate();
      if (data.error) {
        fail(data.error);
        return;
      }
      const r: Result = data.result,
        final = r.frames.at(-1)!;
      setActive(c);
      setResult(r);
      seek(r.frames.length - 1);
      if (record) {
        const record = {
          config: c,
          v: final.v,
          w: final.w,
          ms: r.ms,
          evals: r.evals,
          exact: r.exact,
          id: crypto.randomUUID(),
          date: new Date().toLocaleString("ru"),
          curve: r.frames
            .filter(
              (_, i) =>
                i % Math.ceil(r.frames.length / 180) === 0 ||
                i === r.frames.length - 1,
            )
            .map((t) => t.v),
        };
        const next = [record, ...items].slice(0, 100);
        log(next);
        save("runs", next);
      }
    };
    w.postMessage(c);
  }
  function go(i: number) {
    setPage(i);
    setMenu(false);
    show("");
    play(false);
    expand(false);
    window.scrollTo(0, 0);
  }
  function open(c: Config, record = false) {
    edit(c);
    setResult(undefined);
    go(0);
    run(c, record);
  }
  function change(k: Key, v: number) {
    edit({ ...config, p: { ...p, [k]: v } });
  }
  useEffect(() => {
    run(base, false);
    return () => worker.current?.terminate();
  }, []);
  useEffect(() => {
    if (!result || !canvas.current || page !== 0) return;
    draw(canvas.current, active, result, index, dark, angle);
    if (chart.current)
      draw(chart.current, active, result, index, dark, angle, true);
  }, [page, result, index, dark, angle, active, large]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => seek((t) => Math.min(end, t + Math.max(1, Math.floor(end / 350)))),
      160 / speed,
    );
    return () => clearInterval(timer);
  }, [playing, end, speed]);
  useEffect(() => {
    if (index >= end) play(false);
  }, [index, end]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show("");
        expand(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const param = (k: Key) => {
    const [label, min, max, step = 1] = ranges[k],
      range = ["pop", "gens", "mutation", "rate", "rounds", "cool"].includes(k);
    return (
      <label key={k} className={range ? "range" : ""}>
        <span>{label}</span>
        {["hybrid", "free"].includes(k) ? (
          <select value={p[k]} onChange={(e) => change(k, +e.target.value)}>
            <option value="0">{k === "free" ? "Вправо и вниз" : "ГА"}</option>
            <option value="1">
              {k === "free" ? "Четыре направления" : "ГА + ЖА"}
            </option>
          </select>
        ) : (
          <>
            <div className="input">
              <input
                type="number"
                aria-label={label}
                value={Number.isNaN(p[k]) ? "" : p[k]}
                min={min}
                max={max}
                step={step}
                onChange={(e) => change(k, e.target.valueAsNumber)}
              />
              {(k === "field" || k === "seed") && (
                <button
                  title="Случайное зерно"
                  onClick={() => change(k, Math.floor(Math.random() * 100000))}
                >
                  <Shuffle />
                </button>
              )}
            </div>
            {range && (
              <input
                aria-label={"Настроить " + label}
                type="range"
                min={min}
                max={max}
                step={step}
                value={p[k] || 0}
                onChange={(e) => change(k, +e.target.value)}
              />
            )}
          </>
        )}
      </label>
    );
  };
  const parameters = controls[m],
    grid = m < 5;
  const viewTitle = grid
    ? "Карта маршрута"
    : m === 5
      ? "Поверхность функции"
      : m === 8
        ? "Ошибка подбора"
        : m === 9
          ? "Состояние среды"
          : "Фазовый портрет";
  function report() {
    if (!result || !last || !canvas.current) return;
    const img = document.createElement("canvas");
    img.width = 1280;
    img.height = 820;
    draw(img, active, result, end, false, angle);
    const graph = document.createElement("canvas");
    graph.width = 1200;
    graph.height = 380;
    draw(graph, active, result, end, false, angle, true);
    const settings = [
      ...controls[m],
      ...(grid ? (["m", "n", "field", "free"] as Key[]) : []),
    ]
      .map((k) => ranges[k][0] + " = " + active.p[k])
      .join(", ");
    const summary = grid
      ? "Точный минимум " +
        result.exact +
        ". Отклонение " +
        gap(last.v, result.exact)
      : m === 8
        ? "Оценки r = " + fmt(last.x) + ", a = " + fmt(last.y)
        : m === 5
          ? "Точка (" + fmt(last.x) + ", " + fmt(last.y) + ")"
          : "Волки " + fmt(last.w);
    download(
      "report.html",
      '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Отчёт МАИ Labs</title><style>body{font:17px/1.55 Georgia;max-width:800px;margin:auto;padding:24px}img{width:100%;max-height:35vh;object-fit:contain}h2{break-after:avoid}figure{break-inside:avoid}</style><h1>Лабораторная работа · ' +
        name(active) +
        "</h1><p>" +
        assumptions +
        "</p><h2>Параметры</h2>" +
        settings +
        (active.grid ? " · импортированное поле" : "") +
        "<h2>Результаты</h2>" +
        metric(m) +
        " — " +
        fmt(last.v) +
        ". " +
        summary +
        ". Расчёт занял " +
        fmt(result.ms) +
        " мс. Оценок — " +
        result.evals +
        '.<figure><img src="' +
        img.toDataURL() +
        '"><figcaption>' +
        viewTitle +
        '</figcaption></figure><figure><img src="' +
        graph.toDataURL() +
        '"><figcaption>' +
        metric(m) +
        (last.w !== undefined ? " и " + second(m) : "") +
        " по шагам</figcaption></figure><h2>Вывод</h2>" +
        (grid
          ? last.v === result.exact
            ? "Найден точный минимум."
            : "Стоимость превышает точный минимум на " +
              (last.v - result.exact!) +
              "."
          : metric(m) +
            " изменилось с " +
            fmt(result.frames[0].v) +
            " до " +
            fmt(last.v) +
            ".") +
        "</html>",
    );
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <button
          className="mobile"
          aria-label="Меню"
          onClick={() => setMenu(true)}
        >
          <Menu />
        </button>
        <button className="logo" onClick={() => go(0)}>
          <img src="./icon.svg" />
          МАИ Labs <small>Python 3.0</small>
        </button>
        <nav>
          {pages.map((v, i) => {
            const Icon = tabs[i];
            return (
              <button
                key={v}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {v}
              </button>
            );
          })}
        </nav>
        <button
          title="Сменить тему"
          onClick={() => {
            theme(!dark);
            save("dark", !dark);
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <button title="Об условиях" onClick={() => show("Об условиях")}>
          <Info />
        </button>
      </header>
      {menu && <div className="shade" onClick={() => setMenu(false)} />}
      <aside className={menu ? "open" : ""}>
        <div className="mobile">
          {pages.map((v, i) => (
            <button key={v} onClick={() => go(i)}>
              {v}
            </button>
          ))}
        </div>
        {titles.map((v, i) => {
          const Icon = icons[i];
          return (
            <div key={i}>
              {[0, 5, 6].includes(i) && (
                <h4>
                  {i === 0
                    ? "Поиск маршрута"
                    : i === 5
                      ? "Оптимизация"
                      : "Моделирование"}
                </h4>
              )}
              <button
                className={page === 0 && m === i ? "on" : ""}
                onClick={() =>
                  open({
                    mode: i,
                    p: {
                      ...defaults,
                      ...(i < 5
                        ? {
                            field: p.field,
                            m: p.m,
                            n: p.n,
                            free: p.free,
                            seed: p.seed,
                          }
                        : {}),
                    },
                    grid: i < 5 ? config.grid : undefined,
                  })
                }
              >
                <Icon />
                {v}
              </button>
            </div>
          );
        })}
        <div className="foot">
          <button onClick={() => show("Конфигурации")}>
            <BookMarked />
            Конфигурации
          </button>
          <a href="./prepare/index.html" target="_blank">
            Лаборатория 2.0 <ArrowUpRight />
          </a>
          <a href="https://mai-labs-python.vercel.app/" target="_blank">
            Исходная версия <ArrowUpRight />
          </a>
        </div>
      </aside>
      <main>
        {page === 1 ? (
          <Book initial={m} start={(i) => open({ mode: i, p: defaults })} />
        ) : page === 2 ? (
          <Exam />
        ) : page === 3 ? (
          <HistoryView
            items={items}
            clear={() => {
              save("runs", []);
              log([]);
            }}
            open={(c) => open(c, true)}
          />
        ) : (
          <>
            <div className="heading">
              <h1>{titles[m]}</h1>
              <button onClick={() => go(1)}>
                <BookOpen />
                Теория
              </button>
              <button onClick={() => show("Экспорт")} disabled={!result}>
                <Download />
                Экспорт
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="columns">
              <div className="stack">
                <section className={large ? "stage large" : "stage"}>
                  <div className="row">
                    <h2>{viewTitle}</h2>
                    {grid && (
                      <small>
                        {active.p.m} × {active.p.n}
                      </small>
                    )}
                    <button title="Развернуть" onClick={() => expand(!large)}>
                      {large ? <X /> : <Maximize2 />}
                    </button>
                  </div>
                  <canvas
                    ref={canvas}
                    width="1320"
                    height="820"
                    aria-label={viewTitle}
                  />
                  {grid ? (
                    <div className="legend">
                      <span>Старт</span>
                      <span>Финиш</span>
                      <span>Маршрут</span>
                      {m === 3 && <span>Текущий</span>}
                      <div>
                        1 <i /> 9
                      </div>
                    </div>
                  ) : m === 5 ? (
                    <label>
                      Поворот поверхности
                      <input
                        type="range"
                        min="0"
                        max="6.28"
                        step=".01"
                        value={angle}
                        onChange={(e) => rotate(+e.target.value)}
                      />
                    </label>
                  ) : (
                    <p>
                      {m === 8
                        ? "Ошибка по 21 синтетическому наблюдению"
                        : m === 9
                          ? "Синие точки — зайцы, красные — волки. Зелёный цвет показывает запас травы."
                          : "По горизонтали — зайцы, по вертикали — волки. Стрелки показывают направление движения."}
                    </p>
                  )}
                  <div className="player">
                    <button
                      aria-label="Назад"
                      onClick={() => {
                        play(false);
                        seek(Math.max(0, index - 1));
                      }}
                    >
                      <StepBack />
                    </button>
                    <button
                      className="primary"
                      aria-label={playing ? "Пауза" : "Воспроизвести"}
                      onClick={() => {
                        if (index === end) seek(0);
                        play(!playing);
                      }}
                    >
                      {playing ? <Pause /> : <Play fill="currentColor" />}
                    </button>
                    <button
                      aria-label="Вперёд"
                      onClick={() => {
                        play(false);
                        seek(Math.min(end, index + 1));
                      }}
                    >
                      <StepForward />
                    </button>
                    <input
                      aria-label="Шаг"
                      type="range"
                      min="0"
                      max={end}
                      value={index}
                      onChange={(e) => {
                        play(false);
                        seek(+e.target.value);
                      }}
                    />
                    <b>
                      {fmt(f?.i)} / {fmt(last?.i)}
                    </b>
                    <select
                      aria-label="Скорость"
                      value={speed}
                      onChange={(e) => setSpeed(+e.target.value)}
                    >
                      {[0.5, 1, 2, 4, 8].map((v) => (
                        <option key={v} value={v}>
                          {v}×
                        </option>
                      ))}
                    </select>
                  </div>
                </section>
                <section>
                  <h2>
                    <ChartNoAxesCombined />
                    {[6, 7, 9].includes(m)
                      ? "Динамика популяций"
                      : m === 1 || m === 4
                        ? "Накопленная стоимость"
                        : "Сходимость"}
                  </h2>
                  <p className="keys">
                    <b>{metric(m)}</b>
                    {f?.w !== undefined && <b>{second(m)}</b>} · {stepName(m)}
                  </p>
                  <canvas
                    ref={chart}
                    width="1200"
                    height="375"
                    aria-label="Динамика"
                  />
                </section>
              </div>
              <div className="stack side">
                <section>
                  <div className="row">
                    <h2>
                      <SlidersHorizontal />
                      Параметры
                    </h2>
                    <button
                      title="Сбросить"
                      onClick={() => edit({ mode: m, p: defaults })}
                    >
                      <RotateCcw />
                    </button>
                  </div>
                  {parameters.map(param)}
                  {grid && (
                    <details open={!parameters.length}>
                      <summary>
                        Настройки поля {config.grid ? "· CSV" : ""}
                      </summary>
                      {param("free")}
                      {!config.grid ? (
                        <>
                          {param("field")}
                          <div className="pair">
                            {param("m")}
                            {param("n")}
                          </div>
                        </>
                      ) : (
                        <button
                          onClick={() => edit({ ...config, grid: undefined })}
                        >
                          Вернуть генератор
                        </button>
                      )}
                    </details>
                  )}
                  <div className="actions">
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => run(config)}
                    >
                      <Play fill="currentColor" />
                      {busy ? "Расчёт…" : "Запустить"}
                    </button>
                    <button
                      aria-label="Сохранить конфигурацию"
                      title="Сохранить конфигурацию"
                      onClick={() => {
                        try {
                          const next = [validate(config), ...presets].slice(
                            0,
                            30,
                          );
                          save("presets", next);
                          store(next);
                          show("Конфигурации");
                        } catch (e) {
                          fail(String(e));
                        }
                      }}
                    >
                      <Save />
                    </button>
                    <button title="Импорт" onClick={() => show("Импорт")}>
                      <Upload />
                    </button>
                  </div>
                  {dirty && (
                    <small>Примените параметры кнопкой «Запустить».</small>
                  )}
                </section>
                <section>
                  <h2>
                    <Activity />
                    Результаты
                  </h2>
                  <div className="metrics">
                    {[
                      [metric(m), fmt(f?.v)],
                      [stepName(m), fmt(f?.i)],
                      ...(grid
                        ? [
                            ["Точный минимум", fmt(result?.exact)],
                            [
                              "Отклонение",
                              index !== end && [1, 4].includes(m)
                                ? "—"
                                : gap(f?.v ?? 0, result?.exact),
                            ],
                          ]
                        : m === 5 || m === 8
                          ? [
                              [m === 5 ? "x" : "r", fmt(f?.x)],
                              [m === 5 ? "y" : "a", fmt(f?.y)],
                            ]
                          : [["Волки", fmt(f?.w)]]),
                      ["Расчёт, мс", fmt(result?.ms)],
                      ["Оценки", fmt(result?.evals)],
                    ].map(([label, v]) => (
                      <div key={label}>
                        <small>{label}</small>
                        <strong>{v}</strong>
                      </div>
                    ))}
                  </div>
                </section>
                <button onClick={() => go(3)}>
                  <GitCompareArrows />
                  Сравнить эксперименты
                  <ChevronRight />
                </button>
              </div>
            </div>
            <section className="below">
              <details>
                <summary>Контрольные шаги</summary>
                <div className="overflow">
                  <table>
                    <thead>
                      <tr>
                        <th>{stepName(m)}</th>
                        <th>{metric(m)}</th>
                        <th>{second(m)}</th>
                        <th>{m === 8 ? "r" : "x"}</th>
                        <th>{m === 8 ? "a" : "y"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result?.frames
                        .filter(
                          (_, i) =>
                            i % Math.ceil((end + 1) / 100) === 0 ||
                            i === end ||
                            i === index,
                        )
                        .map((t) => (
                          <tr key={t.i}>
                            {[t.i, t.v, t.w, t.x, t.y].map((v, i) => (
                              <td key={i}>{fmt(v)}</td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>
            <p>{assumptions}</p>
          </>
        )}
      </main>
      {modal && (
        <div className="shade" onClick={() => show("")}>
          <section role="dialog" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Закрыть" onClick={() => show("")}>
                <X />
              </button>
            </div>
            {modal === "Об условиях" && (
              <p>
                {assumptions} Для двух направлений эталон вычисляется
                динамическим программированием, для четырёх — алгоритмом
                Дейкстры. Стоимость включает оба конца. Время измеряется в
                рабочем потоке без подготовки эталона для эвристик. Оценки —
                вызовы целевой функции, для ОДУ — вычисления правой части, для
                агентной модели — такты.
              </p>
            )}
            {modal === "Конфигурации" &&
              (presets.length ? (
                presets.map((c, i) => (
                  <button key={i} onClick={() => open(c)}>
                    {name(c)} · seed {c.p.seed} · № {presets.length - i}
                  </button>
                ))
              ) : (
                <p>
                  Кнопка с дискетой сохраняет параметры расчёта на этом
                  устройстве.
                </p>
              ))}
            {modal === "Импорт" && (
              <>
                <p>
                  Поле CSV без заголовка, от 2 × 2 до 100 × 100, целые веса 1–9.
                  Для восстановления опыта выберите JSON или PNG из экспорта v3.
                </p>
                <input
                  aria-label="Файл"
                  type="file"
                  accept=".csv,.json,.png,.txt"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      try {
                        open(await loadFile(file, config), true);
                      } catch (e) {
                        show("");
                        fail(String(e));
                      }
                  }}
                />
              </>
            )}
            {modal === "Экспорт" && result && (
              <>
                <button onClick={report}>
                  <FileText />
                  Отчёт по лабораторной · HTML
                </button>
                <button
                  onClick={() =>
                    download(
                      "run.json",
                      JSON.stringify({
                        config: active,
                        summary: last,
                        ms: result.ms,
                        evals: result.evals,
                        exact: result.exact,
                      }),
                    )
                  }
                >
                  Эксперимент · JSON
                </button>
                <button onClick={() => download("steps.csv", csv(result))}>
                  Шаги · CSV
                </button>
                {result.grid && (
                  <button
                    onClick={() =>
                      download(
                        "field.csv",
                        result.grid!.map((row) => row.join(",")).join("\n"),
                      )
                    }
                  >
                    Поле · CSV
                  </button>
                )}
                <button onClick={() => png(canvas.current!, active)}>
                  Визуализация · PNG
                </button>
                <button onClick={() => png(chart.current!, active)}>
                  График · PNG
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<p>Загрузка…</p>}>
    <App />
  </Suspense>,
);

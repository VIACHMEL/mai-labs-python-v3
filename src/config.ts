import { defaults, type Config, type Params, type Result } from "./math";
export type Key = keyof Params;
export const ranges: Record<Key, [string, number, number, number?]> = {
  seed: ["Seed поиска", 0, 4294967295],
  field: ["Seed поля", 0, 4294967295],
  m: ["Строки", 2, 100],
  n: ["Столбцы", 2, 100],
  free: ["Движение", 0, 1],
  pop: ["Размер популяции", 4, 150],
  gens: ["Поколения", 1, 300],
  mutation: ["Вероятность мутации", 0, 1, 0.01],
  steps: ["Итерации", 1, 80000],
  temp: ["Начальная температура", 0.01, 10000, 0.01],
  cool: ["Коэффициент охлаждения", 0.8, 1, 0.0001],
  rate: ["Шаг η", 0.001, 0.8, 0.001],
  x: ["Начальный x", -20, 20, 0.1],
  y: ["Начальный y", -20, 20, 0.1],
  iterations: ["Итерации", 1, 100],
  alpha: ["α · рост зайцев", 0.001, 4, 0.001],
  beta: ["β · потери зайцев", 0.001, 1, 0.001],
  delta: ["δ · прирост волков", 0.001, 1, 0.001],
  gamma: ["γ · убыль волков", 0.001, 4, 0.001],
  r: ["r · рост зайцев", 0.2, 1.4, 0.001],
  a: ["a · интенсивность охоты", 0.01, 0.08, 0.0001],
  K: ["K · ёмкость среды", 1, 500],
  h: ["h · время обработки", 0, 2, 0.01],
  e: ["e · конверсия", 0.01, 1, 0.01],
  death: ["m · смертность", 0.01, 2, 0.01],
  x0: ["Зайцы в начале", 0.1, 500, 0.1],
  y0: ["Волки в начале", 0.1, 200, 0.1],
  dt: ["Шаг RK4", 0.001, 0.5, 0.001],
  time: ["Шаги RK4", 10, 3000],
  hybrid: ["Метод подбора", 0, 1],
  rounds: ["Поколения", 1, 60],
  size: ["Размер поля", 10, 30],
  rabbits: ["Зайцы", 1, 300],
  wolves: ["Волки", 1, 100],
  ticks: ["Такты", 1, 500],
};
export const controls: Key[][] = [
  ["pop", "gens", "mutation", "seed"],
  [],
  ["pop", "gens", "mutation", "seed"],
  ["steps", "temp", "cool", "seed"],
  [],
  ["x", "y", "rate", "iterations"],
  ["alpha", "beta", "delta", "gamma", "x0", "y0", "dt", "time"],
  ["r", "a", "K", "h", "e", "death", "x0", "y0", "dt", "time"],
  ["hybrid", "rounds", "seed", "r", "a"],
  ["rabbits", "wolves", "ticks", "size", "seed"],
];
export function validate(c: Config): Config {
  if (!Number.isInteger(c?.mode) || !controls[c.mode] || !c.p)
    throw Error("Неверная конфигурация");
  const p = { ...defaults };
  for (const k of Object.keys(p) as Key[]) {
    const v = c.p[k],
      [name, lo, hi, step] = ranges[k];
    if (
      !Number.isFinite(v) ||
      v < lo ||
      v > hi ||
      (!step && !Number.isInteger(v))
    )
      throw Error(name + " вне диапазона " + lo + "…" + hi);
    p[k] = v;
  }
  const grid = c.grid;
  if (
    grid !== undefined &&
    (!Array.isArray(grid) ||
      grid.length !== p.m ||
      grid.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== p.n ||
          row.some((x) => !Number.isInteger(x) || x < 1 || x > 9),
      ))
  )
    throw Error("Поле должно быть прямоугольным с целыми весами от 1 до 9.");
  return { p, mode: c.mode, grid };
}
export function csvGrid(text: string, c: Config) {
  const grid = text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(/[,;\t]/).map(Number));
  return validate({
    ...c,
    mode: c.mode < 5 ? c.mode : 0,
    p: { ...c.p, n: grid[0].length, m: grid.length },
    grid,
  });
}
export function download(name: string, content: string | Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    typeof content === "string"
      ? new Blob([content], { type: "text/plain;charset=utf-8" })
      : content,
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem("v3-" + key) ?? "null") ?? initial;
  } catch {
    return initial;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("v3-" + key, JSON.stringify(value));
  } catch {
    alert(
      "Хранилище недоступно или заполнено. Экспортируйте результаты перед закрытием страницы.",
    );
  }
}
export const fmt = (v?: number) =>
  v === undefined
    ? "—"
    : v !== 0 && (Math.abs(v) < 0.001 || Math.abs(v) >= 1e6)
      ? v.toExponential(2)
      : Number(v.toFixed(4)).toLocaleString("ru", { maximumFractionDigits: 4 });
export const csv = (r: Result) =>
  [
    "step,value,secondary,x,y",
    ...r.frames.map((f) => [f.i, f.v, f.w, f.x, f.y].join(",")),
  ].join("\n");
export function png(canvas: HTMLCanvasElement, c: Config) {
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    // Insert a tEXt chunk before IEND. Configuration values are numeric ASCII.
    const data = new TextEncoder().encode("MAI-V3\0" + JSON.stringify(c));
    const chunk = new Uint8Array(data.length + 12);
    const view = new DataView(chunk.buffer);
    view.setUint32(0, data.length);
    chunk.set([116, 69, 88, 116], 4);
    chunk.set(data, 8);
    let crc = 0xffffffff;
    for (const byte of chunk.subarray(4, -4)) {
      crc ^= byte;
      for (let k = 0; k < 8; k++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    view.setUint32(data.length + 8, crc ^ 0xffffffff);
    download(
      "mai.png",
      new Blob([blob.slice(0, -12), chunk, blob.slice(-12)], {
        type: "image/png",
      }),
    );
  });
}
export async function loadFile(file: File, c: Config) {
  if (file.size > 12000000) throw Error("Файл больше 12 МБ");
  if (/\.png$/i.test(file.name)) {
    const text = await file.slice(-80000, -16).text(),
      i = text.lastIndexOf("MAI-V3\0");
    if (i < 0) throw Error("У изображения нет конфигурации МАИ Labs 3.0");
    return validate(JSON.parse(text.slice(i + 7)));
  }
  const text = await file.text();
  if (/\.json$/i.test(file.name)) {
    const data = JSON.parse(text);
    return validate(data.config ?? data);
  }
  return csvGrid(text, c);
}

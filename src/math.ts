export const titles = [
  "Генетический алгоритм",
  "Жадный алгоритм",
  "Гибрид ГА + ЖА",
  "Имитация отжига",
  "Точный маршрут",
  "Градиентный спуск",
  "Лотка — Вольтерра",
  "Розенцвейг — Макартур",
  "Подбор коэффициентов",
  "Зайцы и волки",
];
export const assumptions =
  "Требуют подтверждения у преподавателя: расшифровка ЖА, разрешённые направления движения и точная постановка задачи градиентного спуска. В примерах ЖА означает жадный алгоритм.";
export const defaults = {
  seed: 42,
  field: 42,
  n: 100,
  m: 100,
  free: 0,
  pop: 40,
  gens: 80,
  mutation: 0.8,
  steps: 5000,
  temp: 8,
  cool: 0.998,
  rate: 0.1,
  x: 8,
  y: -6,
  iterations: 40,
  alpha: 0.6,
  beta: 0.06,
  delta: 0.025,
  gamma: 0.5,
  r: 0.8,
  a: 0.035,
  K: 100,
  h: 0.12,
  e: 0.4,
  death: 0.35,
  x0: 40,
  y0: 9,
  dt: 0.05,
  time: 400,
  hybrid: 1,
  rounds: 24,
  size: 30,
  rabbits: 60,
  wolves: 12,
  ticks: 250,
};
export type Params = typeof defaults;
export type Config = { mode: number; p: Params; grid?: number[][] };
export type Frame = {
  i: number;
  v: number;
  w?: number;
  x?: number;
  y?: number;
  path?: number[];
  current?: number[];
  animals?: number[][];
  grass?: number[];
};
export type Result = {
  frames: Frame[];
  grid?: number[][];
  exact?: number;
  ms: number;
  evals: number;
};
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function field(p: Params) {
  let rand = rng(p.field);
  return Array.from({ length: p.m }, () =>
    Array.from({ length: p.n }, () => 1 + Math.floor(9 * rand())),
  );
}
export function exact(g: number[][], free = false) {
  const n = g[0].length,
    weights = g.flat(),
    len = weights.length,
    start = free ? len - n : 0,
    end = free ? n - 1 : len - 1;
  const dist = Array<number>(len).fill(Infinity),
    prev = Array<number>(len).fill(-1);
  dist[start] = weights[start];
  function relax(u: number, v: number) {
    const d = dist[u] + weights[v];
    if (d < dist[v]) {
      prev[v] = u;
      dist[v] = d;
      return true;
    }
    return false;
  }
  if (free) {
    // Integer edge weights allow a bucket queue for Dijkstra.
    const buckets: number[][] = [];
    buckets[dist[start]] = [start];
    for (let d = 0; d < buckets.length; d++)
      for (const u of buckets[d] || []) {
        if (dist[u] !== d) continue;
        for (const v of [u - n, u + n, u - 1, u + 1])
          if (
            v >= 0 &&
            v < len &&
            Math.abs((v % n) - (u % n)) +
              Math.abs(Math.floor(v / n) - Math.floor(u / n)) ===
              1 &&
            relax(u, v)
          )
            (buckets[dist[v]] ??= []).push(v);
      }
  } else
    for (let v = 1; v < len; v++) {
      if (v >= n) relax(v - n, v);
      if (v % n) relax(v - 1, v);
    }
  const path = [];
  for (let v = end; v !== -1; v = prev[v]) path.push(v);
  return { path: path.reverse(), value: dist[end] };
}
function simple(path: number[]) {
  const cells: number[] = [],
    at = new Map<number, number>();
  for (const v of path) {
    if (at.has(v)) {
      while (cells.at(-1) !== v) at.delete(cells.pop()!);
    } else {
      at.set(v, cells.length);
      cells.push(v);
    }
  }
  return cells;
}
function routes({ mode, p, grid }: Config) {
  const g = grid ?? field(p),
    n = g[0].length,
    weights = g.flat(),
    start = p.free ? weights.length - n : 0,
    end = p.free ? n - 1 : weights.length - 1;
  const rand = rng(p.seed),
    pick = (n: number) => Math.floor(rand() * n);
  const frames: Frame[] = [];
  let evals = 0;
  function score(path: number[]) {
    evals++;
    return path.reduce((s, i) => s + weights[i], 0);
  }
  function connect(u: number, v: number, greedy = false) {
    const path = [u];
    while (u !== v) {
      const dx = (v % n) - (u % n),
        dy = Math.floor(v / n) - Math.floor(u / n),
        a = u + Math.sign(dx),
        b = u + Math.sign(dy) * n;
      u = !dx
        ? b
        : !dy
          ? a
          : (
                greedy
                  ? weights[a] <= weights[b]
                  : rand() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))
              )
            ? a
            : b;
      path.push(u);
    }
    return path;
  }
  function improve(path: number[]) {
    for (let i = 1; i < path.length - 1; i++) {
      const a = path[i - 1],
        b = path[i + 1],
        other = a + b - path[i];
      if (
        a % n !== b % n &&
        Math.floor(a / n) !== Math.floor(b / n) &&
        weights[other] < weights[path[i]]
      )
        path[i] = other;
    }
    return p.free ? simple(path) : path;
  }
  function mutate(path: number[]) {
    const i = pick(path.length - 1),
      j = Math.min(path.length - 1, i + 2 + pick(22));
    if (p.free && rand() < 0.22) {
      const u = path[i],
        v = path[i + 1],
        shift = (u % n === v % n ? 1 : n) * (rand() < 0.5 ? -1 : 1);
      if (
        [u, v].every(
          (t) =>
            t + shift >= 0 &&
            t + shift < weights.length &&
            (Math.abs(shift) === n ||
              Math.floor(t / n) === Math.floor((t + shift) / n)),
        )
      )
        return simple([
          ...path.slice(0, i + 1),
          u + shift,
          v + shift,
          ...path.slice(i + 1),
        ]);
    }
    const q = [
      ...path.slice(0, i),
      ...connect(path[i], path[j]),
      ...path.slice(j + 1),
    ];
    return p.free ? simple(q) : q;
  }
  let reference = mode === 4 ? exact(g, !!p.free) : undefined;
  if (mode === 1 || mode === 4) {
    const path = reference?.path ?? connect(start, end, true);
    let v = 0;
    path.forEach((cell, i) => {
      v += weights[cell];
      frames.push({ i, v, path: path.slice(0, i + 1) });
    });
    evals = 1;
  } else if (mode === 3) {
    let current = connect(start, end, true),
      best = current,
      w = score(best),
      v = w,
      T = p.temp;
    frames.push({ i: 0, v, w, path: best, current });
    for (let i = 1; i <= p.steps; i++) {
      const q = mutate(current),
        d = score(q) - w;
      if (d <= 0 || rand() < Math.exp(-d / Math.max(T, 1e-12))) {
        current = q;
        w += d;
      }
      if (w < v) {
        best = current;
        v = w;
      }
      T *= p.cool;
      frames.push({ i, v, w, path: best, current });
    }
  } else {
    const rank = (path: number[]) => ({ path, v: score(path) });
    let pop = Array.from({ length: p.pop }, (_, i) =>
      rank(connect(start, end, mode === 2 && i === 0)),
    );
    for (let i = 0; i <= p.gens; i++) {
      pop.sort((a, b) => a.v - b.v);
      frames.push({
        i,
        ...pop[0],
        w: pop.reduce((s, x) => s + x.v, 0) / pop.length,
      });
      if (i === p.gens) break;
      const next = pop.slice(0, 2),
        parent = () => pop[pick(Math.max(2, Math.floor(p.pop / 4)))].path;
      while (next.length < p.pop) {
        const a = parent(),
          b = parent(),
          k = 1 + pick(a.length - 2),
          j = b.indexOf(a[k]);
        let child = j < 0 ? a.slice() : [...a.slice(0, k), ...b.slice(j)];
        if (p.free) child = simple(child);
        if (rand() < p.mutation) child = mutate(child);
        next.push(rank(mode === 2 ? improve(child) : child));
      }
      pop = next;
    }
  }
  return { grid: g, frames, evals, exact: reference?.value };
}
export function rhs(x: number, y: number, p: Params, lv: boolean) {
  if (lv) return [p.alpha * x - p.beta * x * y, p.delta * x * y - p.gamma * y];
  const q = (p.a * x * y) / (1 + p.a * p.h * x);
  return [p.r * x * (1 - x / p.K) - q, p.e * q - p.death * y];
}
export function integrate(p: Params, lv: boolean) {
  let x = p.x0,
    y = p.y0;
  const dt = p.dt,
    frames: Frame[] = [{ i: 0, v: x, w: y, x, y }];
  for (let i = 1; i <= p.time; i++) {
    const [a, b] = rhs(x, y, p, lv),
      [c, d] = rhs(x + (dt * a) / 2, y + (dt * b) / 2, p, lv),
      [e, f] = rhs(x + (dt * c) / 2, y + (dt * d) / 2, p, lv),
      [g, h] = rhs(x + dt * e, y + dt * f, p, lv);
    x += (dt * (a + 2 * c + 2 * e + g)) / 6;
    y += (dt * (b + 2 * d + 2 * f + h)) / 6;
    if (!Number.isFinite(x + y) || Math.min(x, y) < 0)
      throw Error("Неустойчивое решение. Уменьшите шаг интегрирования.");
    frames.push({ i: i * dt, v: x, w: y, x, y });
  }
  return frames;
}
function fit(p: Params) {
  const obs = integrate(p, false).filter((_, i) => i % 20 === 0),
    rand = rng(p.seed),
    frames: Frame[] = [];
  let evals = 0;
  function rank(r: number, a: number) {
    r = Math.max(0.2, Math.min(1.4, r));
    a = Math.max(0.01, Math.min(0.08, a));
    evals++;
    let v = Infinity;
    try {
      const sim = integrate({ ...p, r, a }, false);
      v =
        obs.reduce(
          (s, t, i) =>
            s +
            ((t.v - sim[i * 20].v) / p.x0) ** 2 +
            ((t.w! - sim[i * 20].w!) / p.y0) ** 2,
          0,
        ) / obs.length;
    } catch {
      /* reject unstable candidates */
    }
    return { x: r, y: a, v };
  }
  let pop = Array.from({ length: 24 }, () =>
    rank(0.2 + rand() * 1.2, 0.01 + rand() * 0.07),
  );
  for (let i = 0; i <= p.rounds; i++) {
    pop.sort((a, b) => a.v - b.v);
    if (!Number.isFinite(pop[0].v))
      throw Error("Не удалось подобрать устойчивую траекторию.");
    frames.push({ ...pop[0], i });
    if (i === p.rounds) break;
    const next = pop.slice(0, 2),
      parent = () => pop[Math.floor(rand() * 6)];
    while (next.length < 24) {
      const u = parent(),
        v = parent(),
        s = rand(),
        scale = 1 / (1 + i * 0.15);
      let q = rank(
        u.x * s + v.x * (1 - s) + (rand() - 0.5) * 0.16 * scale,
        u.y * s + v.y * (1 - s) + (rand() - 0.5) * 0.01 * scale,
      );
      if (p.hybrid)
        for (const [dx, dy] of [
          [0.025, 0],
          [-0.025, 0],
          [0, 0.0015],
          [0, -0.0015],
        ]) {
          const test = rank(q.x + dx * scale, q.y + dy * scale);
          if (test.v < q.v) q = test;
        }
      next.push(q);
    }
    pop = next;
  }
  return { frames, evals, exact: 0 };
}
function ecology(p: Params) {
  const rand = rng(p.seed),
    n = p.size,
    grass = Array<number>(n * n).fill(1),
    frames: Frame[] = [];
  let animals = Array.from({ length: p.rabbits + p.wolves }, (_, i) => [
    Math.floor(rand() * n),
    Math.floor(rand() * n),
    +(i >= p.rabbits),
    12,
    1 + rand(),
  ]);
  for (let i = 0; i <= p.ticks; i++) {
    const rabbits = animals.filter((a) => !a[2]).length;
    frames.push({
      i,
      v: rabbits,
      w: animals.length - rabbits,
      animals: animals.map((a) => a.slice()),
      grass: grass.slice(),
    });
    grass.forEach((v, j) => (grass[j] = Math.min(1, v + 0.06)));
    const prey = new Map<number, number[][]>(),
      babies: number[][] = [];
    for (const a of animals) {
      for (let k = 0; k < Math.floor(a[4] + rand()); k++) {
        let axis = +(rand() < 0.5);
        a[axis] = (a[axis] + (rand() < 0.5 ? 1 : -1) + n) % n;
      }
      a[3] -= 0.55 + 0.18 * a[4];
      const j = a[1] * n + a[0];
      if (!a[2]) {
        a[3] += grass[j] * 1.25;
        grass[j] = 0;
        if (!prey.has(j)) prey.set(j, []);
        prey.get(j)!.push(a);
      }
    }
    for (const a of animals) {
      if (a[2]) {
        const victim = prey.get(a[1] * n + a[0])?.pop();
        if (victim) {
          victim[3] = 0;
          a[3] += 9;
        }
      }
    }
    for (const a of animals) {
      if (a[3] > 18 && animals.length + babies.length < 1500) {
        a[3] /= 2;
        babies.push([
          ...a.slice(0, 4),
          Math.max(0.5, Math.min(3, a[4] + rand() * 0.2 - 0.1)),
        ]);
      }
    }
    animals = animals.filter((a) => a[3] > 0).concat(babies);
  }
  return { frames, evals: p.ticks };
}
export function calculate(config: Config): Result {
  const { mode, p } = config;
  const start = performance.now();
  let res: Omit<Result, "ms">;
  if (mode < 5) res = routes(config);
  else if (mode === 5) {
    let { x, y } = p;
    const frames: Frame[] = [];
    for (let i = 0; i <= p.iterations; i++) {
      frames.push({ i, x, y, v: (x - 2) ** 2 + 2 * (y + 1) ** 2 });
      x -= 2 * p.rate * (x - 2);
      y -= 4 * p.rate * (y + 1);
    }
    res = { frames, exact: 0, evals: frames.length };
  } else if (mode < 8)
    res = { frames: integrate(p, mode === 6), evals: 4 * p.time };
  else res = mode === 8 ? fit(p) : ecology(p);
  const ms = performance.now() - start;
  if (res.grid && res.exact === undefined)
    res.exact = exact(res.grid, !!p.free).value;
  return { ...res, ms };
}

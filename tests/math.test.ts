import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, defaults, exact, integrate, field, rhs } from "../src/math";
import { csvGrid, validate } from "../src/config";
import { bank, check } from "../src/questions";
import { lessons } from "../src/lessons";
import { execFileSync } from "node:child_process";
test("точные решения совпадают с перебором простых путей", () => {
  for (const free of [false, true])
    for (let seed = 0; seed < 15; seed++) {
      const g = field({ ...defaults, m: 3, n: 3, field: seed });
      function brute(pos: number, seen: number[]): number {
        if (seen.includes(pos)) return Infinity;
        const price = g.flat()[pos];
        if (pos === (free ? 2 : 8)) return price;
        const neighbors = (
          free ? [pos - 1, pos + 1, pos - 3, pos + 3] : [pos + 1, pos + 3]
        ).filter((v) => v >= 0 && v < 9 && Math.abs((v % 3) - (pos % 3)) <= 1);
        return (
          price + Math.min(...neighbors.map((v) => brute(v, [...seen, pos])))
        );
      }
      assert.equal(exact(g, free).value, brute(free ? 6 : 0, []));
    }
});
for (const free of [0, 1])
  for (const mode of [0, 1, 2, 3, 4])
    test("маршрут " + mode + " / " + free, () => {
      for (const [m, n] of [
        [2, 2],
        [2, 10],
        [15, 4],
        [100, 100],
      ]) {
        const c = {
          mode,
          p: { ...defaults, free, m, n, gens: 10, steps: 100 },
        };
        const result = calculate(c),
          last = result.frames.at(-1)!,
          path = last.path!;
        assert.deepEqual(result.frames, calculate(c).frames);
        assert.equal(path[0], free ? (m - 1) * n : 0);
        assert.equal(path.at(-1), free ? n - 1 : m * n - 1);
        assert.equal(new Set(path).size, path.length);
        const weights = result.grid!.flat();
        assert.equal(
          last.v,
          path.reduce((s, v) => s + weights[v], 0),
        );
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i];
          assert.equal(
            Math.abs((a % n) - (b % n)) +
              Math.abs(Math.floor(a / n) - Math.floor(b / n)),
            1,
          );
          if (!free) assert.ok(b > a);
        }
        assert.ok(last.v >= result.exact!);
        if ([0, 2, 3].includes(mode))
          assert.ok(result.frames.every((f, i, a) => !i || f.v <= a[i - 1].v));
      }
    });
test("градиент и минимум", () => {
  const f = calculate({ mode: 5, p: defaults }).frames;
  assert.equal(f[0].v, 86);
  assert.ok(Math.abs(f[1].v - 41.04) < 1e-8);
  assert.ok(f.at(-1)!.v < 1e-5);
});
test("равновесие LV и поток RM", () => {
  assert.equal(integrate({ ...defaults, x0: 20, y0: 10 }, true).at(-1)!.v, 20);
  assert.ok(
    Math.abs(rhs(40, 9, defaults, false)[0] - (19.2 - 12.6 / 1.168)) < 1e-10,
  );
});
test("RK4 четвертого порядка на экспоненте", () => {
  const err = (time: number) =>
    Math.abs(
      integrate({ ...defaults, y0: 0, time, dt: 1 / time }, true).at(-1)!.v -
        40 * Math.exp(0.6),
    );
  const r = err(10) / err(20);
  assert.ok(r > 15 && r < 17);
});
test("восстановление синтетических параметров", () => {
  for (const hybrid of [0, 1]) {
    const fs = calculate({ mode: 8, p: { ...defaults, hybrid } }).frames;
    assert.ok(fs.at(-1)!.v < fs[0].v && fs.at(-1)!.v < 0.01);
  }
});
test("агенты и seed", () => {
  const c = { mode: 9, p: { ...defaults, ticks: 8 } };
  assert.deepEqual(calculate(c).frames, calculate(c).frames);
});
test("проверка ввода", () => {
  const c = { p: defaults, mode: 0 };
  assert.equal(csvGrid("1;2\n3;4", c).grid![1][0], 3);
  for (const t of ["1,2\n3", "0,2\n3,4", "1,,3\n3,4,5"])
    assert.throws(() => csvGrid(t, c));
  assert.throws(() => validate({ mode: 3, p: { ...defaults, steps: 1e10 } }));
});
test("банк и проверка ответов", () => {
  assert.ok(new Set(bank.map((q) => q.text)).size >= 100);
  for (const q of bank) {
    assert.ok(check(q, q.answer));
    assert.ok(!check(q, ""));
  }
});
test("запуск всех примеров Python", () => {
  for (const lesson of lessons) execFileSync("python", ["-c", lesson.code]);
});

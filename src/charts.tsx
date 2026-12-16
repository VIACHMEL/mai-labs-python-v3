import { useEffect, useRef, useState } from "react";
import { defaults, type Config, type Result } from "./math";
import { draw } from "./plot";
const captions = [
  "Лучший путь после 80 поколений",
  "Пример жадного маршрута на поле 3 × 3",
  "Путь после жадного улучшения углов",
  "Текущая и лучшая стоимость при охлаждении",
  "Точный маршрут из примера",
  "Поверхность и траектория спуска",
  "Фазовый портрет и векторы скоростей",
  "Зайцы и волки во времени",
  "Изменение ошибки по поколениям",
  "Распределение животных на 20-м такте",
  "Решение системы Лотки — Вольтерры методом RK4",
];
export function Illustration({ i }: { i: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, set] = useState(false);
  useEffect(() => {
    const grid =
      i === 1
        ? [
            [1, 1, 9],
            [2, 9, 9],
            [1, 1, 1],
          ]
        : i === 4
          ? [
              [1, 7],
              [3, 2],
            ]
          : undefined;
    const config: Config = {
      mode: i === 10 ? 6 : i,
      p: {
        ...defaults,
        m: grid?.length ?? 25,
        n: grid?.length ?? 25,
        steps: 650,
        ticks: 20,
      },
      grid,
    };
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      const result: Result = data.result;
      if (ref.current && result) {
        draw(
          ref.current,
          config,
          result,
          result.frames.length - 1,
          false,
          0.65,
          [3, 7, 8, 10].includes(i),
        );
        set(true);
      }
      worker.terminate();
    };
    worker.postMessage(config);
    return () => worker.terminate();
  }, [i]);
  return (
    <figure className="illustration">
      <canvas width="900" height="420" ref={ref} />
      <figcaption>{ready ? captions[i] : "Расчёт иллюстрации…"}</figcaption>
    </figure>
  );
}

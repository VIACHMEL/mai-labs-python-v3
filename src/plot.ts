import { rhs, type Result, type Config } from "./math";
import { fmt } from "./config";
type Point = [number, number];
export const blue = "#2563f5",
  orange = "#f18b3e",
  green = "#00ad88";
export function draw(
  canvas: HTMLCanvasElement,
  c: Config,
  r: Result,
  index: number,
  dark: boolean,
  angle: number,
  chart = false,
) {
  const ctx = canvas.getContext("2d")!,
    { mode, p } = c,
    f = r.frames[index],
    W = canvas.width,
    H = canvas.height;
  const ink = dark ? "#becbe0" : "#586884",
    lines = dark ? "#34425a" : "#dfe6f2";
  ctx.fillStyle = dark ? "#182335" : "white";
  ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  function path(points: Point[], color: string, width = 4, fill = "") {
    if (!points.length) return;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.stroke();
  }
  function dot(x: number, y: number, color: string, radius = 11) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  function label(
    text: string,
    x: number,
    y: number,
    align: CanvasTextAlign = "center",
  ) {
    ctx.fillStyle = ink;
    ctx.font = "22px Arial";
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }
  if (!chart && r.grid) {
    const g = r.grid,
      n = g[0].length,
      m = g.length,
      sx = (W - 56) / n,
      sy = (H - 56) / m;
    const palette = dark
      ? [
          "#203354",
          "#213c62",
          "#24456f",
          "#285082",
          "#2b5695",
          "#35609f",
          "#386cb4",
          "#4679be",
          "#578ad5",
        ]
      : [
          "#f3f7ff",
          "#e8f0ff",
          "#deeaff",
          "#d1e3ff",
          "#c4daff",
          "#b3d0ff",
          "#a0c1fa",
          "#8fb4f5",
          "#7aa4eb",
        ];
    g.forEach((row, i) =>
      row.forEach((v, j) => {
        ctx.fillStyle = palette[v - 1];
        ctx.fillRect(28 + j * sx, 28 + i * sy, sx - 0.65, sy - 0.65);
        if (sx > 32 && sy > 30)
          label(String(v), 28 + (j + 0.5) * sx, 35 + (i + 0.5) * sy);
      }),
    );
    const pt = (v: number): Point => [
      28 + ((v % n) + 0.5) * sx,
      28 + (Math.floor(v / n) + 0.5) * sy,
    ];
    if (f.current) path(f.current.map(pt), orange, 5);
    const points = f.path!.map(pt);
    path(points, "#ffffffdf", 13);
    path(points, "#154ef0", 7);
    dot(...pt(p.free ? n * (m - 1) : 0), green, 15);
    dot(...pt(p.free ? n - 1 : n * m - 1), "#ff7745", 15);
    return;
  }
  if (!chart && mode === 9) {
    const s = Math.min(W, H) / p.size,
      offset = (W - p.size * s) / 2;
    f.grass!.forEach((v, i) => {
      ctx.fillStyle = "hsl(151 42% " + (93 - 45 * v) + "%)";
      ctx.fillRect(offset + (i % p.size) * s, Math.floor(i / p.size) * s, s, s);
    });
    for (const [x, y, w] of f.animals!)
      dot(
        offset + (x + 0.5) * s,
        (y + 0.5) * s,
        w ? "#b32645" : "#4571d9",
        s * 0.32,
      );
    return;
  }
  if (!chart && mode === 5) {
    const scale = Math.max(7, Math.abs(p.x - 2), Math.abs(p.y + 1));
    const proj = (x: number, y: number): Point => {
      const a = x / scale,
        b = y / scale;
      return [
        W / 2 + W * 0.3 * (a * Math.cos(angle) - b * Math.sin(angle)),
        H * 0.73 +
          H * 0.15 * (a * Math.sin(angle) + b * Math.cos(angle)) -
          H * 0.15 * (a * a + 2 * b * b),
      ];
    };
    const cells: { points: Point[]; depth: number; z: number }[] = [];
    for (let i = -16; i < 16; i++)
      for (let j = -16; j < 16; j++) {
        const a = (i * scale) / 16,
          b = (j * scale) / 16,
          s = scale / 16;
        cells.push({
          points: [
            proj(a, b),
            proj(a + s, b),
            proj(a + s, b + s),
            proj(a, b + s),
          ],
          depth: i * Math.sin(angle) + j * Math.cos(angle),
          z: (i * i + 2 * j * j) / 768,
        });
      }
    cells
      .sort((a, b) => a.depth - b.depth)
      .forEach((cell) =>
        path(
          cell.points,
          "#ffffff80",
          1.4,
          "hsl(" + (175 + 90 * cell.z) + " 77% " + (42 + 23 * cell.z) + "%)",
        ),
      );
    const trajectory = r.frames
      .slice(0, index + 1)
      .map((t) => proj(t.x! - 2, t.y! + 1))
      .filter(([x, y]) => Math.abs(x) + Math.abs(y) < 1e5);
    path(trajectory, orange, 6);
    if (trajectory.length) dot(...trajectory.at(-1)!, orange);
    label("x, y → f(x, y)     •     минимум (2, −1)", W / 2, H - 24);
    return;
  }
  const phase = !chart && (mode === 6 || mode === 7),
    fs = r.frames;
  const values = phase
    ? fs.map((t) => t.w!)
    : fs.flatMap((t) => (t.w === undefined ? [t.v] : [t.v, t.w]));
  let min = phase ? 0 : values.reduce((a, b) => Math.min(a, b), Infinity),
    max = values.reduce((a, b) => Math.max(a, b), -Infinity);
  if (min === max) max = min + 1;
  const xmax = phase
    ? fs.reduce((a, b) => Math.max(a, b.v), 1) * 1.07
    : fs.at(-1)!.i || 1;
  const left = 122,
    top = 31,
    dx = (W - left - 60) / xmax,
    dy = (H - top - 65) / (max - min);
  const pt = (x: number, y: number): Point => [
    left + x * dx,
    H - 65 - (y - min) * dy,
  ];
  for (let i = 0; i <= 4; i++) {
    const v = min + ((max - min) * i) / 4,
      y = pt(0, v)[1];
    path(
      [
        [left, y],
        [W - 59, y],
      ],
      lines,
      1.8,
    );
    label(fmt(v), left - 14, y + 7, "right");
    label(fmt((xmax * i) / 4), pt((xmax * i) / 4, min)[0], H - 28);
  }
  if (phase) {
    for (let i = 1; i < 20; i++)
      for (let j = 1; j < 14; j++) {
        const x = (xmax * i) / 20,
          y = (max * j) / 14,
          [u, v] = rhs(x, y, p, mode === 6),
          theta = Math.atan2(-v * dy, u * dx),
          [a, b] = pt(x, y);
        const tip = (t: number, len: number): Point => [
          a + len * Math.cos(theta + t),
          b + len * Math.sin(theta + t),
        ];
        path(
          [tip(0, -12), tip(0, 12), tip(0.52, 6), tip(0, 12), tip(-0.52, 6)],
          "#94a8c7",
          2.5,
        );
      }
    const pts = fs.slice(0, index + 1).map((t) => pt(t.v, t.w!));
    path(pts, blue, 5);
    dot(...pts.at(-1)!, orange);
    return;
  }
  if (f.w !== undefined)
    path(
      fs.map((t) => pt(t.i, t.w!)),
      orange,
      3,
    );
  path(
    fs.map((t) => pt(t.i, t.v)),
    blue,
    4.5,
  );
  dot(...pt(f.i, f.v), blue, 8);
}

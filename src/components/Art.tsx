import type { ArtName } from "@/lib/options";

// The studio's illustrations, drawn in code so they stay sharp and tiny. They stand in wherever a photo has not been added.

const C = { canvas: "#FAF5EA", ink: "#392E28", terra: "#C47856", terraDeep: "#94492B", olive: "#747D50", oliveDeep: "#4F5734", gold: "#E9AE48", pink: "#E6A1B3", lav: "#A29AC5", wood: "#D9A873" };

const r1 = (n: number) => Math.round(n * 10) / 10;
const at = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// A closed ruffled circle, like the edge of a pleated cushion.
export function rufflePath(cx: number, cy: number, r: number, n: number, depth: number): string {
  const step = 360 / n;
  let d = `M${at(cx, cy, r, 0).join(" ")}`;
  for (const i of range(n)) d += `Q${at(cx, cy, r + depth, i * step + step / 2).join(" ")} ${at(cx, cy, r, (i + 1) * step).join(" ")}`;
  return `${d}Z`;
}

export function Petals({ cx, cy, n = 8, len = 40, w = 26, fill, eye = C.gold, turn = 0 }: { cx: number; cy: number; n?: number; len?: number; w?: number; fill: string; eye?: string; turn?: number }) {
  return (
    <g>
      {range(n).map((i) => (
        <ellipse key={i} cx={cx} cy={r1(cy - len * 0.62)} rx={w / 2} ry={len / 2} fill={fill} transform={`rotate(${r1((360 / n) * i + turn)} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r1(w * 0.48)} fill={eye} />
    </g>
  );
}

function Leaf({ x, y, s = 1, turn = 0, fill = C.olive }: { x: number; y: number; s?: number; turn?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path d="M0 0C14-14 16-38 0-56C-16-38-14-14 0 0Z" fill={fill} />
      <path d="M0 0V-44" stroke={C.canvas} strokeWidth="2" strokeLinecap="round" opacity=".7" />
    </g>
  );
}

function Sun() {
  return (
    <g>
      <g className="sh-spin">
        {range(16).map((i) => {
          const a = i * 22.5;
          const long = i % 2 === 0;
          const tip = at(200, 200, long ? 178 : 150, a + (long ? 5 : 0));
          return <path key={i} d={`M${at(200, 200, 96, a - 9).join(" ")}Q${at(200, 200, 135, a - 10).join(" ")} ${tip.join(" ")}Q${at(200, 200, 125, a + 9).join(" ")} ${at(200, 200, 96, a + 9).join(" ")}Z`} fill={long ? C.gold : C.terra} />;
        })}
      </g>
      <circle cx="200" cy="200" r="98" fill={C.gold} />
      <circle cx="200" cy="200" r="84" fill={C.canvas} />
      <circle cx="152" cy="222" r="13" fill={C.pink} />
      <circle cx="248" cy="222" r="13" fill={C.pink} />
      <g fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round">
        <path d="M148 192q14 14 30 0M222 192q14 14 30 0" />
        <path d="M200 194v26q-1 6-10 5" />
        <path d="M172 240q28 26 56 0" />
      </g>
    </g>
  );
}

function Heart() {
  return (
    <g>
      <path d={rufflePath(200, 206, 166, 34, 20)} fill={C.canvas} />
      {range(68).map((i) => {
        const a = i * (360 / 68);
        const [x1, y1] = at(200, 206, 118, a);
        const [x2, y2] = at(200, 206, i % 2 ? 168 : 158, a);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.terra} strokeWidth="1.6" opacity=".45" />;
      })}
      <path d="M200 132C176 112 186 88 178 62C198 72 200 84 204 92C208 74 220 66 218 44C240 66 236 88 232 100C240 96 244 88 246 80C254 108 236 126 200 138Z" fill={C.gold} />
      <path d="M202 132C192 118 200 106 200 94C212 104 222 116 206 132Z" fill={C.terraDeep} />
      <path d="M200 300C150 268 112 232 112 186C112 150 140 130 166 130C182 130 194 138 200 150C206 138 218 130 234 130C260 130 288 150 288 186C288 232 250 268 200 300Z" fill={C.terraDeep} />
      <path d="M200 286C156 256 125 226 125 188C125 160 146 143 167 143C184 143 195 154 200 168C205 154 216 143 233 143C254 143 275 160 275 188C275 226 244 256 200 286Z" fill={C.terra} stroke={C.gold} strokeWidth="5" strokeDasharray="1 9" strokeLinecap="round" />
      <path d="M142 208Q200 160 258 208Q200 254 142 208Z" fill={C.canvas} />
      <circle cx="200" cy="207" r="22" fill={C.olive} />
      <circle cx="200" cy="207" r="11" fill={C.ink} />
      <circle cx="206" cy="201" r="4" fill={C.canvas} />
      <path d="M160 184l-9-12M180 175l-5-14M200 172v-15M220 175l5-14M240 184l9-12" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function ShellShape({ cx, cy, s = 1, turn = 0, a = C.terra, b = C.pink, line = C.canvas }: { cx: number; cy: number; s?: number; turn?: number; a?: string; b?: string; line?: string }) {
  const ribs = 9;
  const span = 150;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${turn}) scale(${s})`}>
      <path d="M-44 92Q-58 118-30 122H30Q58 118 44 92Z" fill={a} />
      {range(ribs).map((i) => {
        const from = -span / 2 + (span / ribs) * i;
        const to = from + span / ribs;
        const mid = (from + to) / 2;
        const [x1, y1] = at(0, 104, 196, from);
        const [x2, y2] = at(0, 104, 196, to);
        const [qx, qy] = at(0, 104, 232, mid);
        return <path key={i} d={`M0 104L${x1} ${y1}Q${qx} ${qy} ${x2} ${y2}Z`} fill={i % 2 ? b : a} />;
      })}
      <g fill="none" stroke={line} strokeWidth="5" opacity=".65" strokeLinecap="round">
        <path d={`M${at(0, 104, 150, -66).join(" ")}A150 150 0 0 1 ${at(0, 104, 150, 66).join(" ")}`} strokeDasharray="22 12" />
        <path d={`M${at(0, 104, 100, -62).join(" ")}A100 100 0 0 1 ${at(0, 104, 100, 62).join(" ")}`} strokeDasharray="14 10" />
      </g>
    </g>
  );
}

function Star({ cx, cy, r, fill = C.gold, turn = 0 }: { cx: number; cy: number; r: number; fill?: string; turn?: number }) {
  let d = "";
  for (const i of range(5)) {
    const a = i * 72 + turn;
    d += `${i ? "Q" : "M"}${i ? `${at(cx, cy, r * 0.34, a - 36).join(" ")} ` : ""}${at(cx, cy, r, a).join(" ")}`;
  }
  d += `Q${at(cx, cy, r * 0.34, turn - 36).join(" ")} ${at(cx, cy, r, turn).join(" ")}Z`;
  return (
    <g>
      <path d={d} fill={fill} stroke={fill} strokeWidth={r1(r * 0.28)} strokeLinejoin="round" />
      {range(5).flatMap((i) => [0.3, 0.55, 0.8].map((k) => <circle key={`${i}${k}`} cx={at(cx, cy, r * k, i * 72 + turn)[0]} cy={at(cx, cy, r * k, i * 72 + turn)[1]} r={r1(r * 0.045)} fill={C.canvas} />))}
    </g>
  );
}

function Shell() {
  return (
    <g>
      <ShellShape cx={196} cy={196} s={0.98} turn={-8} a={C.canvas} b={C.pink} line={C.terraDeep} />
      <Star cx={318} cy={318} r={42} turn={14} />
      <g fill={C.canvas}>
        <circle cx="84" cy="316" r="15" />
        <circle cx="116" cy="340" r="10" />
        <circle cx="62" cy="346" r="8" />
      </g>
    </g>
  );
}

function Fan() {
  const n = 13;
  const span = 156;
  const px = 200;
  const py = 306;
  return (
    <g transform="translate(46 50) scale(.77) rotate(-8 200 200)">
      {range(n).map((i) => {
        const a = -span / 2 + (span / (n - 1)) * i;
        const [x, y] = at(px, py, 210, a);
        return <line key={i} x1={px} y1={py + 8} x2={x} y2={y} stroke={C.terra} strokeWidth="9" strokeLinecap="round" />;
      })}
      {range(n - 1).map((i) => {
        const w = span / (n - 1);
        const a = -span / 2 + w * i;
        return <path key={i} d={`M${at(px, py, 112, a).join(" ")}L${at(px, py, 236, a).join(" ")}L${at(px, py, 242, a + w / 2).join(" ")}L${at(px, py, 236, a + w).join(" ")}L${at(px, py, 112, a + w).join(" ")}Z`} fill={i % 2 ? C.lav : "#B8B1D6"} />;
      })}
      <path d={`M${at(px, py, 226, -76).join(" ")}A226 226 0 0 1 ${at(px, py, 226, 76).join(" ")}`} fill="none" stroke={C.canvas} strokeWidth="5" strokeDasharray="1 13" strokeLinecap="round" />
      <Leaf x={146} y={170} s={0.8} turn={-62} fill={C.oliveDeep} />
      <Leaf x={262} y={170} s={0.8} turn={58} fill={C.oliveDeep} />
      <Petals cx={200} cy={136} n={8} len={42} w={24} fill={C.canvas} />
      <Petals cx={112} cy={188} n={7} len={30} w={18} fill={C.pink} eye={C.terraDeep} />
      <Petals cx={288} cy={188} n={7} len={30} w={18} fill={C.gold} eye={C.terraDeep} />
      <circle cx={px} cy={py + 4} r="12" fill={C.terraDeep} />
      <path d={`M${px} ${py + 14}q16 18 4 36`} fill="none" stroke={C.gold} strokeWidth="5" />
      <path d={`M${px - 8} ${py + 48}h24l5 36h-34z`} fill={C.gold} />
    </g>
  );
}

function Brush() {
  return (
    <g transform="rotate(24 200 200)">
      <path d="M180 232H220L228 352Q228 384 200 384Q172 384 172 352Z" fill={C.wood} />
      <rect x="112" y="18" width="176" height="236" rx="84" fill={C.wood} />
      <rect x="126" y="32" width="148" height="208" rx="70" fill="none" stroke={C.canvas} strokeWidth="3" opacity=".6" />
      <Leaf x={172} y={204} s={0.9} turn={-40} />
      <Leaf x={232} y={146} s={0.8} turn={48} />
      <Leaf x={162} y={108} s={0.7} turn={-18} fill={C.oliveDeep} />
      <Petals cx={214} cy={92} n={9} len={44} w={22} fill={C.terraDeep} />
      <Petals cx={164} cy={144} n={10} len={36} w={16} fill={C.gold} eye={C.terraDeep} />
      <Petals cx={224} cy={184} n={8} len={34} w={20} fill={C.pink} eye={C.gold} />
      <Petals cx={184} cy={216} n={7} len={24} w={14} fill={C.lav} eye={C.canvas} />
      <circle cx="200" cy="356" r="8" fill={C.canvas} />
    </g>
  );
}

function Piping({ x, y, w, n, fill }: { x: number; y: number; w: number; n: number; fill: string }) {
  const s = w / n;
  return (
    <g>
      {range(n).map((i) => (
        <circle key={i} cx={r1(x + s * i + s / 2)} cy={y} r={r1(s * 0.6)} fill={fill} />
      ))}
    </g>
  );
}

function Cake() {
  const swag = (x: number, y: number, w: number, d: number, n: number) => range(n).reduce((p, i) => `${p}Q${r1(x + w * i + w / 2)} ${y + d} ${r1(x + w * (i + 1))} ${y}`, `M${x} ${y}`);
  const bow = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={C.terraDeep}>
      <path d="M0 0C-12-18-34-18-34 0C-34 16-12 14 0 0C12-18 34-18 34 0C34 16 12 14 0 0Z" />
      <path d="M-3 2L-16 38L-6 34L0 42L4 4Z" />
      <path d="M3 2L16 38L6 34L0 42L-4 4Z" />
    </g>
  );
  return (
    <g>
      <ellipse cx="200" cy="342" rx="162" ry="22" fill={C.canvas} />
      <rect x="66" y="214" width="268" height="122" rx="16" fill={C.pink} />
      <Piping x={62} y={332} w={276} n={14} fill={C.canvas} />
      <path d={swag(74, 236, 63, 54, 4)} fill="none" stroke={C.canvas} strokeWidth="12" strokeLinecap="round" />
      <Piping x={62} y={218} w={276} n={14} fill={C.lav} />
      <rect x="112" y="118" width="176" height="92" rx="14" fill={C.canvas} />
      <path d={swag(118, 138, 41, 38, 4)} fill="none" stroke={C.gold} strokeWidth="9" strokeLinecap="round" />
      <Piping x={108} y={208} w={184} n={11} fill={C.pink} />
      <Piping x={108} y={122} w={184} n={10} fill={C.pink} />
      {[136, 168, 200, 232, 264].map((x) => (
        <g key={x}>
          <path d={`M${x} 92q4-20 14-26`} fill="none" stroke={C.oliveDeep} strokeWidth="4" strokeLinecap="round" />
          <circle cx={x} cy="98" r="12" fill={C.terraDeep} />
          <circle cx={x - 4} cy="94" r="3" fill={C.canvas} />
        </g>
      ))}
      {bow(137, 240, 0.62)}
      {bow(200, 240, 0.62)}
      {bow(263, 240, 0.62)}
    </g>
  );
}

function Rug() {
  const fringe = range(15);
  return (
    <g transform="rotate(-5 200 200)">
      {fringe.map((i) => (
        <g key={i} stroke={C.canvas} strokeWidth="6" strokeLinecap="round">
          <line x1={72 + i * 18.3} x2={69 + i * 18.3} y1="62" y2="36" />
          <line x1={72 + i * 18.3} x2={76 + i * 18.3} y1="338" y2="364" />
        </g>
      ))}
      <rect x="58" y="56" width="284" height="288" rx="26" fill={C.oliveDeep} />
      <rect x="76" y="74" width="248" height="252" rx="16" fill={C.gold} />
      <g>
        {range(8).map((i) => (
          <circle key={i} cx={at(200, 200, 66, i * 45)[0]} cy={at(200, 200, 66, i * 45)[1]} r="38" fill={i % 2 ? C.terra : C.pink} />
        ))}
        <circle cx="200" cy="200" r="50" fill={C.canvas} />
        <g fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round">
          <path d="M184 190v6M216 190v6M180 212q20 18 40 0" />
        </g>
      </g>
      {[
        [100, 98],
        [300, 98],
        [100, 302],
        [300, 302],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="12" fill={C.terraDeep} />
      ))}
      <g stroke={C.canvas} strokeWidth="2.5" opacity=".28" strokeDasharray="2 7" strokeLinecap="round">
        {range(13).map((i) => (
          <line key={i} x1="66" x2="334" y1={78 + i * 20} y2={78 + i * 20} />
        ))}
      </g>
    </g>
  );
}

function Drawing() {
  const panels = [
    { x: 84, y: 92, c: [C.olive, C.gold, C.oliveDeep, C.canvas] },
    { x: 206, y: 92, c: [C.lav, C.pink, C.terraDeep, C.canvas] },
    { x: 84, y: 220, c: [C.terra, C.gold, C.pink, C.canvas] },
    { x: 206, y: 220, c: [C.lav, C.olive, C.canvas, C.gold] },
  ];
  return (
    <g transform="rotate(7 200 200)">
      <rect x="62" y="46" width="276" height="316" rx="10" fill={C.canvas} />
      {range(12).map((i) => (
        <path key={i} d={`M${84 + i * 21} 56v-18q0-8 7-8t7 8`} fill="none" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
      ))}
      {panels.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <clipPath id={`sh-neuro-${i}`}>
            <rect width="110" height="116" rx="4" />
          </clipPath>
          <g clipPath={`url(#sh-neuro-${i})`} stroke={C.ink} strokeWidth="5">
            <rect width="110" height="116" fill={p.c[0]} />
            <path d="M-10 30Q40 60 60-10H-10Z" fill={p.c[1]} />
            <path d="M120 20Q60 50 70 130H120Z" fill={p.c[2]} />
            <path d="M-10 80Q50 60 64 126H-10Z" fill={p.c[1]} />
            <circle cx={i % 2 ? 48 : 62} cy={i > 1 ? 50 : 62} r="22" fill={p.c[3]} />
            <path d="M-6 110Q60 70 116 92" fill="none" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Flower() {
  return (
    <g>
      <path d="M204 220Q196 300 214 384" fill="none" stroke={C.oliveDeep} strokeWidth="11" strokeLinecap="round" />
      <Leaf x={206} y={330} s={1.5} turn={-58} />
      <Leaf x={208} y={352} s={1.4} turn={56} fill={C.oliveDeep} />
      <Petals cx={200} cy={160} n={10} len={110} w={56} fill={C.canvas} eye={C.gold} />
      <Petals cx={200} cy={160} n={10} len={66} w={30} fill={C.pink} eye={C.gold} turn={18} />
    </g>
  );
}

function Box() {
  const pearls = range(13);
  return (
    <g transform="rotate(-4 200 200)">
      <path d="M72 190L108 92H292L328 190Z" fill={C.canvas} />
      <rect x="72" y="190" width="256" height="146" rx="8" fill={C.wood} />
      <rect x="72" y="190" width="256" height="18" fill={C.terraDeep} opacity=".35" />
      <ShellShape cx={200} cy={142} s={0.28} />
      <ShellShape cx={140} cy={156} s={0.19} turn={-20} a={C.gold} b={C.canvas} />
      <ShellShape cx={262} cy={156} s={0.19} turn={18} a={C.lav} b={C.canvas} />
      <Star cx={160} cy={116} r={15} fill={C.terra} />
      <Star cx={246} cy={116} r={15} fill={C.olive} turn={20} />
      {pearls.map((i) => (
        <circle key={i} cx={78 + i * 20.4} cy="190" r="9" fill={C.canvas} stroke={C.wood} strokeWidth="2" />
      ))}
      <rect x="182" y="206" width="36" height="46" rx="8" fill={C.gold} />
      <circle cx="200" cy="226" r="6" fill={C.ink} />
      <path d="M200 228v12" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
      <Petals cx={118} cy={280} n={7} len={26} w={15} fill={C.pink} />
      <Petals cx={282} cy={280} n={7} len={26} w={15} fill={C.pink} />
    </g>
  );
}

function Mirror() {
  return (
    <g transform="rotate(-18 200 200)">
      <path d="M182 258H218L226 358Q226 386 200 386Q174 386 174 358Z" fill={C.gold} />
      <circle cx="200" cy="152" r="122" fill={C.gold} />
      {range(16).map((i) => {
        const [x, y] = at(200, 152, 102, i * 22.5);
        return i % 4 === 0 ? <ShellShape key={i} cx={x} cy={y} s={0.15} turn={i * 22.5} /> : i % 2 ? <circle key={i} cx={x} cy={y} r="10" fill={C.canvas} /> : <circle key={i} cx={x} cy={y} r="13" fill={C.pink} />;
      })}
      <circle cx="200" cy="152" r="76" fill={C.canvas} />
      <circle cx="200" cy="152" r="66" fill="#DCE3DF" />
      <path d="M164 176L214 108M188 192L240 122" stroke={C.canvas} strokeWidth="9" strokeLinecap="round" />
      <ShellShape cx={200} cy={322} s={0.14} />
      <circle cx="200" cy="284" r="8" fill={C.canvas} />
      <circle cx="200" cy="356" r="8" fill={C.canvas} />
    </g>
  );
}

const ART: Record<ArtName, () => React.ReactElement> = { sun: Sun, heart: Heart, shell: Shell, fan: Fan, brush: Brush, cake: Cake, rug: Rug, drawing: Drawing, flower: Flower, box: Box, mirror: Mirror };

export function Art({ name, className = "", title }: { name: ArtName; className?: string; title?: string }) {
  const Piece = ART[name] ?? Sun;
  return (
    <svg viewBox="0 0 400 400" className={className} {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      <Piece />
    </svg>
  );
}

// Loose ink marks for margins and corners.
export function Squiggle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
      <path d="M4 14C18 2 28 2 38 13S60 24 72 12S96 2 108 13S132 23 144 12S168 3 180 13S204 20 216 9" />
    </svg>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 1Q22 18 39 20Q22 22 20 39Q18 22 1 20Q18 18 20 1Z" fill="currentColor" />
    </svg>
  );
}

// Night Patrol: renders the GitHub contribution graph as a night city.
// A bat-winged glider sweeps across and its spotlight lights up every day with contributions.
// Usage: GITHUB_TOKEN=... node scripts/night-patrol.mjs <username> <out.svg>
//    or: node scripts/night-patrol.mjs <username> <out.svg> <contrib.json>   (offline preview)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [user = "Ojhaholic", out = "dist/night-patrol.svg", localJson] = process.argv.slice(2);

async function loadCalendar() {
  if (localJson) return JSON.parse(readFileSync(localJson, "utf8")).data.user.contributionsCollection.contributionCalendar;
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  const json = await res.json();
  if (!json.data?.user) throw new Error("GraphQL error: " + JSON.stringify(json.errors ?? json));
  return json.data.user.contributionsCollection.contributionCalendar;
}

const cal = await loadCalendar();
const weeks = cal.weeks;
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const LIT = ["", "#7a5c00", "#b38600", "#e6b400", "#ffd84d"];

// Layout
const CELL = 11, STEP = 14, GX = 46, GY = 112;
const W = GX * 2 + weeks.length * STEP - (STEP - CELL);
const H = 268;
const GLIDER_Y = 46;

// Timing (seconds)
const D = 14, T0 = 0.8, T1 = 10.2;
const cols = weeks.length;
const colTime = (c) => T0 + ((T1 - T0) * c) / Math.max(cols - 1, 1);
const pct = (t) => ((t / D) * 100).toFixed(2);
const colX = (c) => GX + c * STEP + CELL / 2;

let css = "";
let cells = "";
let lights = "";
for (let c = 0; c < cols; c++) {
  const on = pct(colTime(c)), full = pct(colTime(c) + 0.25);
  css += `@keyframes c${c}{0%,${on}%{opacity:0}${full}%{opacity:1}86%{opacity:1}96%,100%{opacity:0}}.c${c}{animation:c${c} ${D}s linear infinite}`;
  weeks[c].contributionDays.forEach((d) => {
    const row = new Date(d.date + "T00:00:00Z").getUTCDay();
    const x = GX + c * STEP, y = GY + row * STEP;
    const lvl = LEVEL[d.contributionLevel] ?? (d.contributionCount > 0 ? 1 : 0);
    cells += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" class="win"/>`;
    if (lvl > 0) {
      lights += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${LIT[lvl]}" class="c${c}${lvl >= 3 ? " glow" : ""}"><title>${d.date}: ${d.contributionCount} contribution${d.contributionCount === 1 ? "" : "s"}</title></rect>`;
    }
  });
}

// Glider path: keyframes matched to column times so the spotlight sits over the column being lit
const xStart = -80, xEnd = W + 80;
css += `@keyframes fly{0%{transform:translate(${xStart}px,${GLIDER_Y + 30}px)}${pct(T0)}%{transform:translate(${colX(0)}px,${GLIDER_Y}px)}${pct(T1)}%{transform:translate(${colX(cols - 1)}px,${GLIDER_Y}px)}${pct(T1 + 1.2)}%{transform:translate(${xEnd}px,${GLIDER_Y - 30}px)}100%{transform:translate(${xEnd}px,${GLIDER_Y - 30}px)}}`;
css += `@keyframes beam{0%,${pct(T0 - 0.3)}%{opacity:0}${pct(T0)}%{opacity:1}${pct(T1)}%{opacity:1}${pct(T1 + 0.4)}%,100%{opacity:0}}`;

// Skyline silhouette behind the grid (deterministic pseudo-random)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let sky = "";
for (let x = 0; x < W; ) {
  const w = 18 + Math.floor(rnd() * 34), h = 26 + Math.floor(rnd() * 70);
  sky += `<rect x="${x}" y="${GY - h + 8}" width="${w}" height="${h + 120}" fill="#0b0f17"/>`;
  x += w + 2;
}
let stars = "";
for (let i = 0; i < 40; i++) {
  const x = (rnd() * W).toFixed(0), y = (rnd() * 70).toFixed(0), dur = (2 + rnd() * 3).toFixed(1);
  stars += `<circle cx="${x}" cy="${y}" r="${rnd() > 0.85 ? 1.3 : 0.8}" fill="#cdd6e5" class="tw" style="animation-duration:${dur}s;animation-delay:-${(rnd() * 3).toFixed(1)}s"/>`;
}

const GLIDER = "M0,-5 C3,-5 5,-3 7,-2 L25,-8 C22,-3 22,1 24,4 C20,1 16,1 13,3 C11,0 8,1 6,4 C4,3 2,5 0,9 C-2,5 -4,3 -6,4 C-8,1 -11,0 -13,3 C-16,1 -20,1 -24,4 C-22,1 -22,-3 -25,-8 L-7,-2 C-5,-3 -3,-5 0,-5 Z";
const beamH = GY + 7 * STEP - GLIDER_Y;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Segoe UI',Helvetica,Arial,sans-serif">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070c"/><stop offset="1" stop-color="#121826"/></linearGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84d" stop-opacity=".55"/><stop offset="1" stop-color="#ffd84d" stop-opacity=".04"/></linearGradient>
  <radialGradient id="moon"><stop offset="0" stop-color="#fff6d5"/><stop offset=".6" stop-color="#f3df9a"/><stop offset="1" stop-color="#f3df9a" stop-opacity="0"/></radialGradient>
  <filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<style>
.win{fill:#1a2130}
.glow{filter:url(#glow)}
.tw{animation:tw 3s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.glider{animation:fly ${D}s linear infinite}
.beam{animation:beam ${D}s linear infinite}
.flap{animation:flap .35s ease-in-out infinite alternate;transform-origin:0 0}
@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(.55)}}
${css}
</style>
<rect width="${W}" height="${H}" rx="10" fill="url(#sky)"/>
${stars}
<circle cx="${W - 70}" cy="38" r="34" fill="url(#moon)" opacity=".9"/>
<circle cx="${W - 70}" cy="38" r="20" fill="#fff3c4"/>
<g opacity=".9">${sky}</g>
<rect x="${GX - 10}" y="${GY - 10}" width="${cols * STEP - (STEP - CELL) + 20}" height="${7 * STEP + 6}" rx="6" fill="#0d121c" stroke="#232c3d"/>
${cells}
${lights}
<g class="glider">
  <polygon class="beam" points="-8,10 8,10 ${STEP * 1.2},${beamH} ${-STEP * 1.2},${beamH}" fill="url(#cone)"/>
  <g transform="scale(1.6)"><g class="flap"><path d="${GLIDER}" fill="#000" stroke="#ffd84d" stroke-width="1"/></g></g>
</g>
<text x="${GX - 6}" y="${H - 22}" fill="#ffd84d" font-size="13" font-weight="700" letter-spacing="3">NIGHT PATROL</text>
<text x="${GX + 140}" y="${H - 22}" fill="#8b95a7" font-size="12">lighting up the city, one commit at a time</text>
<text x="${W - GX + 6}" y="${H - 22}" fill="#8b95a7" font-size="12" text-anchor="end"><tspan fill="#ffd84d" font-weight="700">${cal.totalContributions}</tspan> contributions in the last year</text>
</svg>`;

mkdirSync(dirname(out) || ".", { recursive: true });
writeFileSync(out, svg);
console.log(`wrote ${out} (${cal.totalContributions} contributions, ${cols} weeks)`);

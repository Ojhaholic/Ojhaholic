// Generates assets/night-banner.svg: night skyline, searchlight signal, flying bats, name.
// Usage: node scripts/banner.mjs [out.svg]
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const out = process.argv[2] ?? "assets/night-banner.svg";
const W = 900, H = 300, GROUND = 300;

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Stars
let stars = "";
for (let i = 0; i < 70; i++) {
  stars += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 170).toFixed(0)}" r="${rnd() > 0.9 ? 1.4 : 0.8}" fill="#d7deea" class="tw" style="animation-duration:${(2 + rnd() * 3).toFixed(1)}s;animation-delay:-${(rnd() * 4).toFixed(1)}s"/>`;
}

// Two skyline layers with lit windows
function skyline(minH, maxH, color, windowChance, gap) {
  let s = "", win = "";
  for (let x = -10; x < W; ) {
    const w = 26 + Math.floor(rnd() * 46), h = minH + Math.floor(rnd() * (maxH - minH));
    const top = GROUND - h;
    s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${color}"/>`;
    if (rnd() > 0.7) s += `<rect x="${x + w / 2 - 1}" y="${top - 14}" width="2" height="14" fill="${color}"/>`;
    for (let wy = top + 8; wy < GROUND - 8; wy += 11)
      for (let wx = x + 5; wx < x + w - 6; wx += 9)
        if (rnd() < windowChance) {
          const blink = rnd() > 0.85 ? ` class="blink" style="animation-delay:-${(rnd() * 6).toFixed(1)}s"` : "";
          win += `<rect x="${wx}" y="${wy}" width="4" height="5" fill="#ffd84d" opacity="${(0.35 + rnd() * 0.5).toFixed(2)}"${blink}/>`;
        }
    x += w + gap;
  }
  return s + win;
}
const back = skyline(70, 150, "#0e1422", 0.08, 3);
const front = skyline(30, 95, "#06080d", 0.12, 6);

// Bats: generic silhouettes crossing the sky at different speeds
const BAT = "M0,-2 C2,-3 3,-2 4,-1 L13,-5 C11,-2 11,0 12,2 C10,0 8,0 6,2 C5,0 3,1 0,4 C-3,1 -5,0 -6,2 C-8,0 -10,0 -12,2 C-11,0 -11,-2 -13,-5 L-4,-1 C-3,-2 -2,-3 0,-2 Z";
let bats = "";
[[60, 9, 0, 1], [95, 12, -4, 0.8], [40, 14, -9, 0.65], [120, 10, -6, 0.9], [75, 16, -12, 0.55]].forEach(([y, dur, delay, s], i) => {
  bats += `<g class="bat" style="animation-duration:${dur}s;animation-delay:${delay}s"><g transform="translate(0 ${y}) scale(${(s * 1.7).toFixed(2)})"><g class="flap" style="animation-delay:-${(i * 0.13).toFixed(2)}s"><path d="${BAT}" fill="#000" stroke="#2a3346" stroke-width=".6"/></g></g></g>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Segoe UI',Helvetica,Arial,sans-serif">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050a"/><stop offset=".7" stop-color="#0f1626"/><stop offset="1" stop-color="#1c2438"/></linearGradient>
  <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe680" stop-opacity=".55"/><stop offset="1" stop-color="#ffe680" stop-opacity=".08"/></linearGradient>
  <radialGradient id="spot"><stop offset="0" stop-color="#ffe680" stop-opacity=".95"/><stop offset=".75" stop-color="#ffd84d" stop-opacity=".75"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient>
  <radialGradient id="moon"><stop offset="0" stop-color="#fff6d5"/><stop offset=".55" stop-color="#f3df9a" stop-opacity=".5"/><stop offset="1" stop-color="#f3df9a" stop-opacity="0"/></radialGradient>
  <radialGradient id="fog" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="#3a4560" stop-opacity=".45"/><stop offset="1" stop-color="#3a4560" stop-opacity="0"/></radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="textglow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<style>
.tw{animation:tw 3s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.blink{animation:blink 6s steps(1) infinite}
@keyframes blink{0%,60%{opacity:.8}61%,100%{opacity:.05}}
.bat{animation:bat 10s linear infinite;transform:translateX(-40px)}
@keyframes bat{from{transform:translateX(-40px)}to{transform:translateX(${W + 40}px)}}
.flap{animation:flap .3s ease-in-out infinite alternate}
@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(.45)}}
.sweep{animation:sweep 7s ease-in-out infinite alternate;transform-origin:150px ${GROUND - 120}px}
@keyframes sweep{from{transform:rotate(-6deg)}to{transform:rotate(8deg)}}
.pulse{animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:.85}50%{opacity:1}}
.rise{animation:rise 1.2s ease-out both}
.rise2{animation:rise 1.2s .5s ease-out both}
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.cursor{animation:cur 1s steps(1) infinite}
@keyframes cur{50%{opacity:0}}
</style>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${stars}
<circle cx="${W - 110}" cy="70" r="60" fill="url(#moon)"/>
<circle cx="${W - 110}" cy="70" r="28" fill="#fff1bd"/>
<circle cx="${W - 100}" cy="62" r="5" fill="#eedc9c" opacity=".6"/>
<circle cx="${W - 118}" cy="80" r="3.5" fill="#eedc9c" opacity=".6"/>

<!-- searchlight projecting a </> signal -->
<g class="sweep">
  <polygon points="144,${GROUND - 120} 156,${GROUND - 120} 250,70 90,70" fill="url(#beam)" filter="url(#soft)"/>
  <ellipse cx="170" cy="66" rx="64" ry="38" fill="url(#spot)" class="pulse"/>
  <text x="170" y="78" text-anchor="middle" font-family="Consolas,'Courier New',monospace" font-size="36" font-weight="700" fill="#06080d">&lt;/&gt;</text>
</g>

${bats}
<g>${back}</g>
<rect y="${GROUND - 90}" width="${W}" height="90" fill="url(#fog)"/>
<g>${front}</g>
<rect x="118" y="${GROUND - 116}" width="64" height="116" fill="#06080d"/><rect x="128" y="${GROUND - 128}" width="44" height="12" fill="#06080d"/><rect x="140" y="${GROUND - 126}" width="20" height="8" rx="2" fill="#2a3346"/>

<g class="rise" filter="url(#textglow)">
  <text x="${W / 2 + 60}" y="132" text-anchor="middle" font-size="54" font-weight="800" letter-spacing="8" fill="#ffd84d">DEVANSH OJHA</text>
</g>
<g class="rise2">
  <text x="${W / 2 + 60}" y="166" text-anchor="middle" font-size="15" letter-spacing="5" fill="#c9d1e0">FULL STACK DEVELOPER · PROBLEM SOLVER · BUILDER</text>
  <text x="${W / 2 + 60}" y="196" text-anchor="middle" font-family="Consolas,'Courier New',monospace" font-size="14" fill="#8b95a7">&gt; the city sleeps. the code ships.<tspan class="cursor" fill="#ffd84d">_</tspan></text>
</g>
</svg>`;

mkdirSync(dirname(out) || ".", { recursive: true });
writeFileSync(out, svg);
console.log("wrote " + out);

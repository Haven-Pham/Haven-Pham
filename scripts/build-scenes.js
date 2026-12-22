// Draws the animated scenes used at the top of every repository README and on the profile page.
// Run: node scripts/build-scenes.js   (writes assets/scenes/*.svg, no dependencies)
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "..", "assets", "scenes");

/* ---------------------------------------------------------------- isometric drawing */
const C = 0.866;
const n1 = (v) => +v.toFixed(1);
const P = (x, y, z = 0) => [n1((x - y) * C), n1((x + y) / 2 - z)];
const shade = (hex, k) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, "0")).join("");
const poly = (fill, ...p) => `<path d="M${p.map((q) => q.join(" ")).join("L")}Z" fill="${fill}"/>`;
const flat = (x, y, w, d, c, z = 0) => poly(c, P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z));
const box = (x, y, z, w, d, h, c) => {
  const t = z + h;
  return poly(shade(c, 0.84), P(x, y + d, t), P(x + w, y + d, t), P(x + w, y + d, z), P(x, y + d, z)) +
    poly(shade(c, 0.66), P(x + w, y, t), P(x + w, y + d, t), P(x + w, y + d, z), P(x + w, y, z)) + flat(x, y, w, d, c, t);
};
const cyl = (x, y, z, r, h, c) => {
  const [a, b] = P(x, y, z), rx = n1(r * 1.225), ry = n1(r * 0.707);
  return `<path d="M${n1(a - rx)} ${n1(b - h)}v${h}a${rx} ${ry} 0 0 0 ${n1(rx * 2)} 0v${-h}z" fill="${shade(c, 0.8)}"/><ellipse cx="${a}" cy="${n1(b - h)}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
};
const g = (cls, style, ...kids) => `<g class="${cls}"${style ? ` style="${style}"` : ""}>${kids.join("")}</g>`;
const line = (a, b, c = LIGHT, w = 1.6, cls = "") => `<path d="M${a.join(" ")}L${b.join(" ")}" class="line ${cls}" stroke="${c}" stroke-width="${w}"/>`;
// drawing area on a standing surface that faces the viewer (runs along x), and on the floor
const wall = (x, y, z, ...kids) => `<g transform="matrix(${C} .5 0 1 ${P(x, y, z).join(" ")})">${kids.join("")}</g>`;
const floor = (...kids) => `<g transform="matrix(${C} .5 ${-C} .5 0 0)">${kids.join("")}</g>`;
const along = (dx, dy, t = 4, d = 0) => `--x:${n1((dx - dy) * C)}px;--y:${n1((dx + dy) / 2)}px;--t:${t}s;--d:${d}s`;
const each = (list, f) => list.map(f).join("");
const range = (k) => [...Array(k).keys()];

const BLUE = "#3b82d0", TEAL = "#22b8a4", GOLD = "#f5b335", RED = "#ee6055", CARD = "#dda56b", GREY = "#9fb0c3", WHITE = "#eef4fa", DARK = "#4a6079", GREEN = "#3cc489", LIGHT = "#8fb6dc", INK = "#10243c", VIOLET = "#9b8cf0";
const MIX = [BLUE, TEAL, GOLD, RED, VIOLET];

const parcel = (x, y, z, w, d, h, c = CARD) => box(x, y, z, w, d, h, c) + flat(x + w * 0.42, y, w * 0.16, d, shade(c, 0.88), z + h);
const person = (x, y, z, c, s = 1) => {
  const [a, b] = P(x, y, z), k = (v) => n1(v * s);
  return `<path d="M${a - k(10)} ${b}q${k(1)} ${-k(27)} ${k(10)} ${-k(27)}t${k(10)} ${k(27)}a${k(10)} ${k(5.5)} 0 0 1 ${-k(20)} 0z" fill="${c}"/><circle cx="${a}" cy="${n1(b - k(33))}" r="${k(8)}" fill="${shade(c, 1.12)}"/>`;
};
const screen = (...kids) => box(25, 88, 0, 160, 26, 8, DARK) + box(28, 92, 8, 154, 10, 104, WHITE) + wall(28, 102, 112, `<rect x="7" y="7" width="140" height="90" rx="3" fill="${INK}"/>`, ...kids);

/* ---------------------------------------------------------------- one drawing per idea, on a 210 x 210 pad */
const ART = {
  tree() {
    const top = [98, 58, 112], mid = [[58, 58, 62], [138, 58, 62]], low = [[25, 95], [70, 95], [115, 95], [160, 95]];
    return each(low, ([x, y], i) => line(P(x + 11, y + 11, 20), P(mid[i >> 1][0] + 14, mid[i >> 1][1] + 14, 62))) +
      each(mid, (m) => line(P(m[0] + 14, m[1] + 14, 84), P(top[0] + 16, top[1] + 16, 112))) +
      g("bob", "", box(...top, 34, 34, 28, GOLD)) + each(mid, (m, i) => g("bob", `--d:-${0.8 + i}s`, box(...m, 28, 28, 22, TEAL))) +
      each(low, ([x, y], i) => g("bob", `--d:-${n1(i * 0.6)}s`, box(x, y, 6, 22, 22, 15, i === 2 ? RED : BLUE)));
  },
  racks() {
    let s = "";
    for (const y of [25, 85]) {
      for (const z of [0, 38, 76]) {
        s += box(20, y, z, 160, 34, 5, DARK);
        if (z < 76) s += each(range(4), (i) => ((i + z / 38 + y) % 5 === 1 ? "" : parcel(26 + i * 38, y + 5, z + 5, 28, 24, 20 + ((i * 7 + z) % 9), [CARD, BLUE, CARD, TEAL][(i + z / 38) % 4])));
      }
      for (const x of [20, 176]) s += box(x, y + 30, 0, 4, 4, 81, DARK);
    }
    return s + g("slide", along(130, 0, 5), parcel(10, 150, 2, 32, 32, 26, GOLD));
  },
  machine() {
    return box(40, 40, 0, 120, 80, 88, BLUE) + box(52, 52, 88, 96, 56, 7, DARK) + wall(40, 120, 88,
      `<rect x="10" y="10" width="62" height="40" rx="3" fill="${INK}"/>`,
      each(range(5), (i) => `<rect class="blink" style="--d:-${n1(i * 0.27)}s" x="16" y="${n1(16 + i * 6.4)}" width="${[44, 30, 50, 22, 38][i]}" height="3" fill="#5eead4"/>`),
      `<g class="spin" fill="${GOLD}"><circle cx="96" cy="32" r="13"/>${each([0, 45, 90, 135], (a) => `<rect x="93" y="14" width="6" height="36" transform="rotate(${a} 96 32)"/>`)}<circle cx="96" cy="32" r="5" fill="${INK}"/></g>`,
      `<text x="12" y="74" font-size="17" fill="#fff">MRP</text>`) + box(60, 120, 0, 60, 60, 14, DARK) +
      g("slide", along(0, 46, 3), flat(70, 122, 40, 28, "#ffffff", 16), each(range(3), (i) => flat(75, 127 + i * 7, 28, 2.5, GREY, 16)));
  },
  chips() {
    const board = (x, k) => box(x, 88, 18, 38, 40, 5, GREEN) + box(x + 5, 94, 23, 11, 11, 6, INK) + box(x + 22, 94, 23, 10, 10, 5, INK) + (k % 2 ? g("blink", "", flat(x + 11, 111, 13, 12, RED, 23.4)) : box(x + 11, 111, 23, 13, 12, 6, BLUE));
    return box(8, 80, 0, 190, 56, 18, DARK) + box(20, 22, 0, 26, 26, 92, GOLD) + each([12, 58, 104, 150], board) +
      g("arm", "", box(20, 22, 92, 90, 18, 14, GOLD), box(94, 22, 92, 16, 84, 12, GOLD), box(97, 90, 58, 10, 10, 34, GREY), box(94, 87, 50, 16, 16, 8, BLUE));
  },
  truck() {
    let t = "";
    for (const y of [66, 146]) t += box(62, y, 0, 80, 18, 12, "#1b2430");
    t += box(66, 52, 12, 72, 92, 66, TEAL) + box(66, 148, 12, 72, 34, 48, GOLD) + wall(66, 182, 60, `<rect x="8" y="7" width="56" height="18" rx="2" fill="#cfe6f5"/><circle cx="11" cy="37" r="4" fill="#fff"/><circle cx="61" cy="37" r="4" fill="#fff"/>`);
    return box(20, 12, 0, 160, 30, 80, WHITE) + wall(20, 42, 80, `<rect x="46" y="20" width="68" height="60" fill="${DARK}"/>`, each(range(4), (i) => `<rect x="46" y="${20 + i * 9}" width="68" height="2" fill="${GREY}"/>`)) + g("drive", "", t);
  },
  lanes() {
    return each([[18, GREEN, 95, 20], [78, GOLD, -95, 130], [138, RED, 0, 78]], ([y, c, dx, x0], i) => {
      let s = box(10, y, 0, 185, 42, 12, DARK);
      if (dx) s += each(range(6), (k) => { const a = 22 + k * 28, t = dx < 0 ? -9 : 9; return poly(c, P(a, y + 10, 12.5), P(a + t, y + 21, 12.5), P(a, y + 32, 12.5)); });
      return s + g(dx ? "slide" : "bob", dx ? along(dx, 0, 3.6, -i) : "", parcel(x0, y + 6, 12, 30, 30, 24, dx ? CARD : GREY),
        dx ? "" : line(P(x0, y + 6, 36.5), P(x0 + 30, y + 36, 36.5), RED, 3) + line(P(x0 + 30, y + 6, 36.5), P(x0, y + 36, 36.5), RED, 3));
    });
  },
  port() {
    let s = flat(-4, 106, 218, 108, "#1f6fb0") + each(range(5), (i) => g("drift", `--d:-${n1(i * 0.9)}s`, flat(14 + i * 38, 190 - (i % 2) * 70, 26, 3, "#7cc0ee", 0.5)));
    s += parcel(20, 30, 0, 50, 24, 22, TEAL) + parcel(20, 58, 0, 50, 24, 22, RED) + parcel(20, 44, 22, 50, 24, 22, BLUE) + box(140, 60, 0, 9, 9, 104, GOLD);
    const ship = box(18, 132, 0, 160, 46, 18, RED) + box(22, 138, 18, 22, 34, 40, WHITE) + each(range(3), (i) => box(52 + i * 40, 138, 18, 34, 16, 16, MIX[i]) + box(52 + i * 40, 156, 18, 34, 16, 16, MIX[(i + 2) % 5])) + box(52, 138, 34, 34, 16, 16, GOLD);
    s += g("bob", "", ship) + g("hoist", "", line(P(144, 152, 104), P(144, 152, 74), WHITE), box(126, 142, 56, 36, 18, 18, TEAL));
    return s + box(139, 30, 104, 11, 138, 9, GOLD);
  },
  network() {
    const hubs = [[35, 45], [145, 30], [55, 150], [160, 140]], links = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3]];
    const towns = [[95, 20], [20, 95], [105, 60], [190, 85], [105, 175], [15, 185], [195, 190], [80, 100]];
    return each(links, ([a, b]) => line(P(...hubs[a]), P(...hubs[b]), "#7cc0ee", 2.6, "flow")) + each(towns, ([x, y], i) => { const [a, b] = P(x, y); return `<ellipse class="blink" style="--d:-${n1(i * 0.35)}s" cx="${a}" cy="${b}" rx="7" ry="4" fill="${LIGHT}"/>`; }) +
      each(hubs, ([x, y], i) => box(x - 16, y - 16, 0, 32, 32, 26, MIX[i]) + box(x - 16, y - 16, 26, 32, 32, 5, WHITE) + (i === 0 ? g("slide", along(95, 78, 4), box(55, 55, 0, 18, 12, 11, GOLD)) : "") + (i === 1 ? g("bob", "", line(P(x, y, 60), P(x, y, 34), RED, 2), `<circle cx="${P(x, y, 66)[0]}" cy="${P(x, y, 66)[1]}" r="8" fill="${RED}"/>`) : ""));
  },
  wave() {
    return each(range(10), (i) => { const x = 8 + i * 19.5, a = n1(2 + i * i * 0.42); return flat(x, 84, 15, 40, "#1d3550", 0.3) + g("swing", `--a:${a}px;--d:-${n1(i * 0.28)}s`, box(x, 84, 40, 15, 40, 15, i < 3 ? GREEN : i < 7 ? GOLD : RED)); });
  },
  funnel() {
    const w = [150, 120, 94, 70, 48, 32];
    return each(w, (d, i) => box(8 + i * 32, 105 - d / 2, 0, 30, d, 56 - i * 8, [BLUE, "#3a90cb", "#2fa5b8", TEAL, GREEN, GOLD][i])) +
      each(range(3), (i) => g("slide", along(150, 0, 4.5, n1(-i * 1.5)), g("", "", box(14, 82 + i * 16, 58, 12, 12, 11, WHITE))));
  },
  people() {
    return each(range(12), (i) => { const x = 40 + (i % 4) * 44, y = 45 + ((i / 4) | 0) * 52; return flat(x - 13, y - 13, 26, 26, "#1d3550", 0.3) + g("bob", `--d:-${n1((i * 0.7) % 2.6)}s`, person(x, y, 0, MIX[(i * 7) % 5], 1.05)); });
  },
  podium() {
    return box(20, 80, 0, 56, 56, 40, TEAL) + box(78, 80, 0, 56, 56, 64, GOLD) + box(136, 80, 0, 56, 56, 24, BLUE) + each([[48, 40, TEAL], [106, 64, GOLD], [164, 24, BLUE]], ([x, z, c], i) => g("hop", `--d:-${n1(i * 0.5)}s`, person(x, 108, z, shade(c, 1.15), 1.15))) + wall(78, 136, 50, `<text x="21" y="22" font-size="26" fill="#fff">A</text>`) + wall(20, 136, 28, `<text x="20" y="18" font-size="20" fill="#fff">B</text>`) + wall(136, 136, 18, `<text x="21" y="14" font-size="17" fill="#fff">C</text>`);
  },
  cube() {
    let s = "";
    for (const z of range(3)) s += g("layer", `--a:${-z * 13}px`, each(range(9), (i) => { const x = i % 3, y = (i / 3) | 0; return box(48 + x * 38, 48 + y * 38, z * 30, 34, 34, 27, [BLUE, TEAL, GOLD, RED][Math.max(0, x + y + z - 2) % 4]); }));
    return s;
  },
  cohort() {
    let s = "";
    for (const r of range(6)) for (const c of range(6 - r)) s += g("grow", `--d:${n1((r + c) * 0.12)}s`, box(20 + c * 29, 20 + r * 29, 0, 25, 25, n1(34 - c * 5.4), ["#2f80d0", "#3b93d3", "#4aa6d3", "#5fb9d0", "#80cbcd", "#a5dccc"][c]));
    return s;
  },
  pareto() {
    const h = [98, 62, 38, 22, 14, 9];
    return each(h, (v, i) => g("grow", `--d:${n1(i * 0.12)}s`, box(14 + i * 31, 85, 0, 25, 40, v, i < 2 ? GOLD : BLUE)));
  },
  sankey() {
    const rib = (y0, y1, w, c, i) => { const d = `M30 ${y0}C100 ${y0} 100 ${y1} 175 ${y1}`; return `<path class="line" d="${d}" stroke="${c}" stroke-width="${w}" stroke-opacity=".55" style="stroke-linecap:butt"/><path class="line flow" d="${d}" stroke="#fff" stroke-width="2.4" stroke-opacity=".8" style="--d:-${i * 0.5}s"/>`; };
    return floor(rib(45, 60, 40, BLUE, 0), rib(80, 145, 20, BLUE, 1), rib(120, 80, 18, TEAL, 2), rib(145, 170, 24, GOLD, 3)) +
      box(14, 25, 0, 16, 66, 24, BLUE) + box(14, 108, 0, 16, 24, 24, TEAL) + box(14, 134, 0, 16, 24, 24, GOLD) + box(175, 38, 0, 16, 54, 34, GREEN) + box(175, 134, 0, 16, 50, 16, RED);
  },
  basket() {
    let s = flat(45, 60, 120, 90, "#1d3550", 0.3) + box(50, 65, 0, 110, 80, 6, DARK) + box(50, 65, 6, 110, 5, 46, GREY) + box(50, 65, 6, 5, 80, 46, GREY);
    s += parcel(60, 76, 6, 34, 30, 40, TEAL) + parcel(100, 76, 6, 46, 26, 30, CARD) + parcel(62, 110, 6, 40, 26, 26, RED) + box(110, 108, 6, 26, 26, 38, GOLD);
    s += g("drop", "", parcel(92, 86, 62, 28, 28, 24, BLUE));
    return s + `<g fill-opacity=".45">${box(50, 142, 6, 110, 4, 40, LIGHT)}${box(157, 65, 6, 4, 80, 40, LIGHT)}</g>`;
  },
  cinema() {
    return box(22, 24, 14, 166, 8, 96, WHITE) + wall(22, 32, 110, `<rect x="6" y="6" width="154" height="84" fill="#7f1d1d"/><path class="blink" d="M68 28l34 20l-34 20z" fill="#fff"/><rect x="16" y="78" width="134" height="4" fill="#fff" fill-opacity=".3"/><rect class="play" x="16" y="78" width="134" height="4" fill="${RED}"/>`) +
      each([88, 124, 160], (y, r) => each(range(5), (i) => box(26 + i * 33, y, 0, 26, 20, 12, RED) + box(26 + i * 33, y + 16, 0, 26, 6, 27, shade(RED, 0.8)) + ((i + r) % 2 ? "" : person(39 + i * 33, y + 9, 10, MIX[(i + r * 2) % 5], 0.7) )));
  },
  net() {
    const layers = [[25, [45, 85, 125, 165]], [105, [30, 75, 120, 165]], [185, [80, 130]]];
    const at = (l, i) => P(layers[l][0], layers[l][1][i], 34);
    let s = "";
    for (const l of [0, 1]) layers[l][1].forEach((_, i) => layers[l + 1][1].forEach((__, j) => { s += line(at(l, i), at(l + 1, j), (i + j) % 3 ? "#5d86ad" : "#7cc0ee", (i + j) % 3 ? 1.1 : 2, (i + j) % 3 ? "" : "flow"); }));
    return s + each(range(3), (l) => each(range(layers[l][1].length), (i) => { const [a, b] = at(l, i), c = [BLUE, VIOLET, GOLD][l]; return `<ellipse cx="${a}" cy="${n1(b + 34)}" rx="11" ry="6" fill="#1d3550"/>` + g("bob", `--d:-${n1((l * 0.8 + i * 0.5) % 2.6)}s`, `<circle cx="${a}" cy="${b}" r="12.5" fill="${c}"/><circle cx="${a - 4}" cy="${b - 4}" r="3.5" fill="#fff" fill-opacity=".6"/>`); }));
  },
  dash() {
    return screen(each(range(6), (i) => `<rect class="grow" style="--d:${n1(i * 0.12)}s" x="${15 + i * 12}" y="${86 - [22, 34, 28, 44, 38, 56][i]}" width="8" height="${[22, 34, 28, 44, 38, 56][i]}" fill="${i === 5 ? GOLD : BLUE}"/>`),
      `<circle cx="116" cy="38" r="17" fill="none" stroke="#28486b" stroke-width="8"/><circle class="ring" cx="116" cy="38" r="17" fill="none" stroke="${TEAL}" stroke-width="8" pathLength="1" stroke-dasharray=".72 1"/>`,
      each(range(3), (i) => `<rect class="blink" style="--d:-${n1(i * 0.4)}s" x="98" y="${66 + i * 8}" width="${[38, 28, 33][i]}" height="4" fill="${LIGHT}"/>`)) + person(150, 165, 0, GOLD, 1.1);
  },
  forecast() {
    return screen(`<path d="M80 52L98 42L120 30L140 14V52L120 58L98 60z" fill="${GOLD}" fill-opacity=".3"/><path class="line draw" pathLength="1" d="M13 76L26 62L38 70L52 48L66 60L80 52" stroke="${LIGHT}" stroke-width="3"/><path class="line flow" d="M80 52L98 50L120 42L140 32" stroke="${GOLD}" stroke-width="3"/><circle class="blink" cx="80" cy="52" r="4.5" fill="#fff"/>`,
      each(range(12), (i) => `<rect x="${13 + i * 11}" y="${88 - (i % 4) * 2}" width="7" height="${4 + (i % 4) * 2}" fill="${BLUE}"/>`)) + g("bob", "", box(60, 150, 0, 26, 26, 22, TEAL)) + g("bob", "--d:-1.3s", box(110, 150, 0, 26, 26, 22, BLUE));
  },
  clock() {
    const [a, b] = P(100, 108, 70);
    const face = (dx, dy, f, more = "") => `<g transform="matrix(${C} .5 0 1 ${n1(a + dx)} ${n1(b + dy)})"><circle r="55" fill="${f}"/>${more}</g>`;
    return box(62, 82, 0, 76, 44, 14, DARK) + face(9, -5, "#7e2f2b") + face(5, -3, "#a53f39") + face(0, 0, RED, `<circle r="46" fill="${WHITE}"/>${each(range(12), (i) => `<rect x="-1.5" y="-43" width="3" height="${i % 3 ? 5 : 9}" fill="${DARK}" transform="rotate(${i * 30})"/>`)}<g class="hand" style="--t:16s"><rect x="-2.5" y="-25" width="5" height="28" rx="2" fill="${INK}"/></g><g class="hand" style="--t:4s"><rect x="-1.8" y="-37" width="3.6" height="41" rx="1.8" fill="${RED}"/></g><circle r="4.5" fill="${INK}"/>`) +
      g("slide", along(120, 0, 5), parcel(20, 160, 0, 28, 28, 24));
  },
  stars() {
    const star = "M0-11L3.2-3.7L11-3.2L5-1.8L7 9L0 4.6L-7 9L-5 1.8L-11-3.2L-3.2-3.7Z";
    return each(range(5), (i) => { const h = 14 + i * 14, [a, b] = P(28 + i * 37, 110, h + 22); return g("grow", `--d:${n1(i * 0.12)}s`, box(12 + i * 37, 90, 0, 31, 40, h, i ? BLUE : RED)) + g("hop", `--d:-${n1(i * 0.3)}s`, `<path transform="translate(${a} ${b}) scale(1.35)" d="${star}" fill="${i ? GOLD : GREY}"/>`); });
  },
  db() {
    const stack = (x, y, c, k) => each(range(3), (i) => cyl(x, y, i * 24, 32, 20, c) + `<circle class="blink" style="--d:-${n1(i * 0.4 + k)}s" cx="${n1(P(x, y)[0] - 18)}" cy="${n1(P(x, y)[1] - i * 24 + 5)}" r="2.6" fill="#fff"/>`);
    return stack(60, 60, TEAL, 0) + stack(150, 50, BLUE, 0.3) + line(P(60, 92), P(112, 150), "#7cc0ee", 2.6, "flow") + line(P(150, 86), P(128, 146), "#7cc0ee", 2.6, "flow") + cyl(118, 162, 0, 30, 24, GOLD) + g("bob", "", box(106, 150, 36, 24, 24, 20, WHITE));
  },
  book() {
    const card = (x, y, z, t, c, d) => g("bob", `--d:-${d}s`, box(x, y, z, 40, 5, 46, c), wall(x, y + 5, z + 46, `<text x="8" y="33" font-size="24" fill="#fff">${t}</text>`));
    return box(28, 80, 0, 76, 100, 12, WHITE) + box(106, 80, 0, 76, 100, 12, WHITE) + each(range(6), (i) => flat(37, 92 + i * 14, 58 - (i % 3) * 9, 3, GREY, 12.3) + flat(115, 92 + i * 14, 58 - (i % 2) * 14, 3, GREY, 12.3)) + card(22, 44, 32, "學", BLUE, 0) + card(84, 44, 46, "習", TEAL, 0.9) + card(146, 44, 32, "字", RED, 1.7);
  },
  cards() {
    return each(range(8), (i) => { const x = 18 + (i % 4) * 46, y = 40 + ((i / 4) | 0) * 76; return flat(x, y, 36, 54, "#1d3550", 0.3) + g("bob", `--d:-${n1((i * 0.45) % 2.6)}s`, box(x, y, 12, 36, 54, 4, i % 2 ? GOLD : BLUE), each(range(3), (k) => flat(x + 6, y + 9 + k * 13, 24 - k * 5, 4, "#ffffff", 16.3))); });
  },
};

/* ---------------------------------------------------------------- frame shared by every scene */
const STYLE = `
text{font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Helvetica,Arial,'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;font-weight:700}
.iso path:not(.line),.iso ellipse{stroke:#081120;stroke-width:.9;stroke-linejoin:round}
.line{fill:none;stroke-linecap:round}
.bob{animation:bob 2.6s ease-in-out infinite alternate;animation-delay:var(--d,0s)}
.hop{animation:hop 1.8s ease-in-out infinite;animation-delay:var(--d,0s)}
.blink{animation:blink 1.4s steps(2) infinite;animation-delay:var(--d,0s)}
.spin{animation:spin 5s linear infinite;transform-box:fill-box;transform-origin:center}
.hand{animation:spin var(--t) linear infinite;transform-origin:0 0}
.slide{animation:slide var(--t,4s) ease-in-out infinite;animation-delay:var(--d,0s)}
.arm{animation:arm 2.4s ease-in-out infinite alternate}
.hoist{animation:hoist 3s ease-in-out infinite alternate}
.drive{animation:drive 7s cubic-bezier(.5,0,.4,1) infinite}
.drift{animation:drift 4s ease-in-out infinite;animation-delay:var(--d,0s)}
.swing{animation:swing 1.5s ease-in-out infinite alternate;animation-delay:var(--d,0s)}
.layer{animation:layer 3s ease-in-out infinite alternate}
.drop{animation:drop 3s cubic-bezier(.5,0,.8,.5) infinite}
.grow{animation:grow 7s cubic-bezier(.3,1.3,.6,1) infinite;animation-delay:var(--d,0s);transform-box:fill-box;transform-origin:bottom}
.draw{stroke-dasharray:1;animation:draw 7s ease-out infinite}
.ring{animation:ring 7s ease-out infinite}
.play{animation:play 6s linear infinite;transform-origin:16px 0}
.flow{stroke-dasharray:6 8;animation:flow 1.4s linear infinite;animation-delay:var(--d,0s)}
@keyframes bob{to{transform:translateY(-8px)}}
@keyframes hop{30%{transform:translateY(-12px)}60%{transform:none}}
@keyframes blink{50%{opacity:.2}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes slide{0%,10%{transform:none;opacity:1}75%,92%{transform:translate(var(--x),var(--y));opacity:1}100%{transform:translate(var(--x),var(--y));opacity:0}}
@keyframes arm{from{transform:translate(-22px,-12px)}to{transform:translate(24px,14px)}}
@keyframes hoist{from{transform:translateY(-14px)}to{transform:translateY(4px)}}
@keyframes drive{0%,35%{transform:none}65%,85%{transform:translate(-38px,22px)}100%{transform:none}}
@keyframes drift{50%{transform:translate(9px,5px)}}
@keyframes swing{from{transform:translateY(var(--a))}to{transform:translateY(calc(var(--a)*-1))}}
@keyframes layer{to{transform:translateY(var(--a))}}
@keyframes drop{0%{transform:translateY(-34px);opacity:0}20%{opacity:1}60%,85%{transform:translateY(16px);opacity:1}100%{transform:translateY(16px);opacity:0}}
@keyframes grow{0%{transform:scaleY(0)}10%,94%{transform:none}100%{transform:scaleY(0)}}
@keyframes draw{0%,8%{stroke-dashoffset:1}35%,100%{stroke-dashoffset:0}}
@keyframes ring{0%{stroke-dasharray:0 1}25%,100%{stroke-dasharray:.72 1}}
@keyframes play{from{transform:scaleX(0)}}
@keyframes flow{to{stroke-dashoffset:-28}}`;
const CALM = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const pad = (name) => box(-4, -4, -16, 218, 218, 16, "#2c4a69") + ART[name]();
const frame = (w, h, label, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06122a"/><stop offset="1" stop-color="#12345c"/></linearGradient></defs>
<style>${css}${CALM}</style>
<rect width="${w}" height="${h}" rx="18" fill="url(#bg)"/>
${body}
</svg>
`;

// wide strip: three stations, a drone that visits them, lamps that turn green behind it
const STEP = 384, X0 = 216, TOP = 116;
const banner = ({ title, stages }) => {
  const T = 14, stop = [8, 38, 68];               // percent of the loop when the drone reaches each station
  let css = STYLE + `
.drone{animation:drone ${T}s ease-in-out infinite}
.rotor{animation:rotor .18s linear infinite alternate}
@keyframes rotor{from{transform:scaleX(1)}to{transform:scaleX(.35)}}
@keyframes drone{0%{transform:translate(-300px,-10px)}${stop.map((s, i) => `${s}%{transform:translate(${i * STEP}px,0)}${s + 5}%{transform:translate(${i * STEP}px,16px)}${s + 10}%{transform:translate(${i * STEP}px,0)}`).join("")}100%{transform:translate(1160px,-20px)}}`;
  let body = "";
  stages.forEach(([art, text], i) => {
    const x = X0 + i * STEP;
    css += `\n.r${i}{opacity:.18;animation:r${i} ${T}s infinite}.g${i}{animation:g${i} ${T}s infinite}@keyframes r${i}{0%,${stop[i] + 5}%{opacity:1}${stop[i] + 6}%,100%{opacity:.18}}@keyframes g${i}{0%,${stop[i] + 5}%{opacity:.18}${stop[i] + 6}%,100%{opacity:1}}`;
    if (i) { const y = TOP + 105; body += `<path class="flow" d="M${x - STEP / 2 - 12} ${y}h26" stroke="${GOLD}" stroke-width="4" stroke-linecap="round" fill="none"/>`; }
    const lamp = box(202, 4, 0, 5, 5, 48, GREY) + `<g class="g${i}">${box(198, 0, 48, 13, 13, 12, GREEN)}</g><g class="r${i}">${box(198, 0, 61, 13, 13, 12, RED)}</g>`;
    body += `<g class="iso" transform="translate(${x} ${TOP})">${pad(art)}${lamp}</g><text x="${x}" y="${TOP + 258}" text-anchor="middle" font-size="22" fill="#fff">${text}</text>`;
  });
  const rotor = (x) => `<rect x="${x - 1}" y="-14" width="2" height="8" fill="${GREY}"/><ellipse class="rotor" style="transform-origin:${x}px -14px" cx="${x}" cy="-14" rx="15" ry="2.6" fill="#fff" fill-opacity=".8"/>`;
  body += `<g transform="translate(${X0} 38)"><g class="drone"><path d="M-26-6H26" stroke="${GREY}" stroke-width="4" stroke-linecap="round"/>${rotor(-26)}${rotor(26)}<rect x="-12" y="-11" width="24" height="12" rx="5" fill="${WHITE}"/><circle cx="0" cy="-5" r="3" fill="${RED}" class="blink"/><path d="M-7 1V8M7 1V8" stroke="${GREY}" stroke-width="1.5"/><g class="iso">${`<g transform="translate(0 6) scale(.75)">${parcel(0, 0, -22, 22, 22, 20)}</g>`}</g></g></g>`;
  return frame(1200, 400, title, css, body);
};
// one-station tile for the clickable map on the profile page
const tile = ({ name, stages, hero = 1 }) => frame(400, 382, name, STYLE, `<g class="iso" transform="translate(200 92)">${pad(stages[hero][0])}</g>` + `<text x="200" y="358" text-anchor="middle" font-size="28" fill="#fff">${name}</text>`);

const SCENES = {
  "taiwan-electronics-mrp-control-tower": { name: "MRP control tower", title: "Bill of materials, MRP run, shipment", stages: [["tree", "Bill of materials"], ["machine", "MRP run"], ["truck", "Ship on time"]] },
  "taiwan-semiconductor-supply-chain-bullwhip": { name: "Chip bullwhip", title: "Chip makers, a growing bullwhip wave, early warning", stages: [["chips", "Chip makers"], ["wave", "Bullwhip"], ["forecast", "Early warning"]] },
  "procurement-logistics-control-tower": { name: "Procurement and freight", title: "Shipments, regional warehouses, control tower", stages: [["port", "43 countries"], ["racks", "Regional warehouses"], ["dash", "Control tower"]], hero: 0 },
  "taiwan-distribution-network-optimization": { name: "Taiwan DC network", title: "Townships, distribution centres, truck routes", stages: [["people", "349 townships"], ["network", "Distribution centres"], ["truck", "Truck routes"]] },
  "taiwan-trade-supply-chain-analysis": { name: "Taiwan trade", title: "Ports, export products, live dashboard", stages: [["port", "Ports"], ["pareto", "Who really grows?"], ["dash", "Live dashboard"]], hero: 2 },
  "olist-delivery-analytics-dbt": { name: "Late deliveries", title: "dbt warehouse, late deliveries, customer reviews", stages: [["db", "dbt + DuckDB"], ["clock", "Late or on time?"], ["stars", "Reviews"]], hero: 2 },
  "demand-forecasting-inventory-optimization": { name: "Demand forecast", title: "Sales history, forecast, store shelves", stages: [["db", "3,049 products"], ["forecast", "Forecast"], ["racks", "Less stock"]] },
  "fnb-supply-chain-analytics": { name: "Food supply chain", title: "Suppliers, OTIF clock, Power BI dashboard", stages: [["racks", "8 suppliers"], ["clock", "On time, in full"], ["dash", "Power BI"]], hero: 0 },
  "transport-logistics-otif-analytics": { name: "Transport OTIF", title: "Truck trips, OTIF clock, early warning", stages: [["truck", "3,582 trips"], ["clock", "On time, in full"], ["forecast", "Early warning"]], hero: 0 },
  "otd-decline-issue-tree": { name: "OTD issue tree", title: "On-time delivery falls, issue tree, priorities", stages: [["clock", "Why late?"], ["tree", "Issue tree"], ["lanes", "What to do first"]], hero: 2 },
  "ecommerce-cohort-retention-analysis": { name: "Cohort retention", title: "Customers, cohorts, profit", stages: [["people", "Customers"], ["cohort", "Who comes back?"], ["pareto", "Profit"]] },
  "rfm-customer-segmentation": { name: "RFM segments", title: "Customers, RFM cube, segments", stages: [["people", "Customers"], ["cube", "Recency, frequency, money"], ["podium", "Segments"]] },
  "abc-customer-profit-analysis": { name: "ABC customers", title: "Customers, profit ranking, ABC classes", stages: [["people", "Customers"], ["pareto", "Profit ranking"], ["podium", "A, B, C"]], hero: 2 },
  "marketing-channel-pareto-analysis": { name: "Marketing Pareto", title: "Traffic, revenue Pareto, budget decision", stages: [["sankey", "Traffic"], ["pareto", "Few channels, most sales"], ["lanes", "Cut or keep?"]] },
  "product-funnel-conversion-analysis": { name: "Product funnel", title: "Visitors, purchase funnel, orders", stages: [["people", "Visitors"], ["funnel", "Six-step funnel"], ["basket", "Orders"]] },
  "customer-journey-sankey-analysis": { name: "Customer journey", title: "Visitors, customer journey, checkout", stages: [["people", "Click"], ["sankey", "Journey"], ["basket", "Checkout"]] },
  "market-basket-analysis": { name: "Market basket", title: "Shelves, baskets, product links", stages: [["racks", "Products"], ["basket", "25,728 orders"], ["net", "Real links?"]] },
  "netflix-content-eda": { name: "Netflix catalogue", title: "Films and series, catalogue mix, trend", stages: [["cinema", "8,807 titles"], ["cohort", "Catalogue mix"], ["forecast", "Trend"]], hero: 0 },
  "ProtoSetFit": { name: "Few-shot text AI", title: "Few examples, neural network, classes", stages: [["cards", "8 examples per class"], ["net", "SetFit"], ["podium", "Classes"]] },
  "Portfolio": { name: "Portfolio site", title: "Research, projects, four languages", stages: [["book", "Research"], ["dash", "Projects"], ["people", "Four languages"]] },
  "Learning-Mandarine-Chinese": { name: "Learn Chinese", title: "Chinese characters, daily review, TOCFL", stages: [["book", "Words"], ["cohort", "Daily review"], ["podium", "TOCFL"]], hero: 0 },
};
// projects on the clickable map, in reading order
const MAP = ["taiwan-electronics-mrp-control-tower", "taiwan-semiconductor-supply-chain-bullwhip", "taiwan-distribution-network-optimization", "procurement-logistics-control-tower",
  "demand-forecasting-inventory-optimization", "olist-delivery-analytics-dbt", "transport-logistics-otif-analytics", "fnb-supply-chain-analytics",
  "taiwan-trade-supply-chain-analysis", "ecommerce-cohort-retention-analysis", "ProtoSetFit", "Learning-Mandarine-Chinese"];

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [repo, scene] of Object.entries(SCENES)) fs.writeFileSync(path.join(OUT, `${repo}.svg`), banner(scene));
  for (const repo of MAP) fs.writeFileSync(path.join(OUT, `tile-${repo}.svg`), tile(SCENES[repo]));
  console.log(`Saved ${Object.keys(SCENES).length} scenes and ${MAP.length} tiles in assets/scenes`);
}
module.exports = { SCENES, MAP, ART };

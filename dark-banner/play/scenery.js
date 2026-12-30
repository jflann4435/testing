// The yellow sky, the black land and the company's banner. Pictures only.

const SKY = { plains: "#e8b734", forest: "#b3bd55", city: "#e59d55", mountains: "#b9d0d2", dark_city: "#a694be", underdark: "#7fb0a7" };
export const sky = (area) => SKY[area] ?? SKY.plains;

const esc = (n) => Math.round(n * 10) / 10;

// The same place always looks the same.
function dice(seed) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

function house(x, w, tall, lit, light, r) {
  const top = 200 - tall, peak = top - w * (0.35 + r() * 0.5);
  let out = `<path d="M${esc(x)} 200V${esc(top)}L${esc(x + w / 2)} ${esc(peak)}L${esc(x + w)} ${esc(top)}V200z"/>`;
  if (r() < lit) out += `<path fill="${light}" d="M${esc(x + w * 0.4)} ${esc(top + 10)}h${esc(w * 0.18)}v9h-${esc(w * 0.18)}z"/>`;
  return out;
}

const LANDS = {
  plains(r) {
    let out = `<path d="M0 200V165Q170 140 380 160T760 152T1200 168V200z"/>`;
    // The gibbet, and whoever is still on it.
    out += `<path d="M300 162V84h52v6h-34l-12 13v59zM340 90h2v14h-2z"/><path d="M334 104h14l3 26-5 14h-10l-5-14z"/>`;
    out += `<path d="M620 158q46-46 104 0z"/>`;
    for (let x = 6; x < 1200; x += 9 + r() * 22) out += `<path d="M${esc(x)} 172l${esc(r() * 6 - 3)} -${esc(12 + r() * 12)}l3 ${esc(16)}z"/>`;
    return out;
  },
  forest(r) {
    let out = `<path d="M0 200V172H1200V200z"/>`;
    for (let x = -10; x < 1200; x += 16 + r() * 26) {
      const tall = 60 + r() * 95, w = 13 + r() * 15;
      out += `<path d="M${esc(x)} 176L${esc(x + w)} ${esc(176 - tall)}L${esc(x + 2 * w)} 176z"/>`;
    }
    return out;
  },
  city(r, light) {
    let out = "";
    for (let x = -10; x < 1200; ) {
      const w = 24 + r() * 34;
      out += house(x, w, 30 + r() * 62, 0.4, light, r);
      x += w - 3;
    }
    return out;
  },
  mountains(r) {
    let d = "M0 200V130";
    for (let x = 0; x < 1200; ) {
      x += 35 + r() * 60;
      d += `L${esc(x)} ${esc(45 + r() * 50)}`;
      x += 30 + r() * 55;
      d += `L${esc(x)} ${esc(110 + r() * 50)}`;
    }
    return `<path d="${d}V200z"/>`;
  },
  dark_city(r, light) {
    let out = "";
    for (let x = -10; x < 1200; ) {
      const w = 14 + r() * 24;
      out += house(x, w, 40 + r() * 95, 0.12, light, r);
      x += w - 2;
    }
    return out;
  },
  underdark(r) {
    let up = "M0 200V165", down = "M0 0V30";
    for (let x = 0; x < 1200; ) {
      x += 18 + r() * 40;
      up += `L${esc(x)} ${esc(110 + r() * 45)}L${esc(x + 14)} 168`;
      down += `L${esc(x + 5)} ${esc(26 + r() * 55)}L${esc(x + 22)} 26`;
      x += 14;
    }
    return `<path d="${up}L1200 168V200z"/><path d="${down}L1200 26V0z"/>`;
  },
};

// One stitch for each contract, and a small cross for each of the dead.
const STITCH = {
  critical_success: '<path stroke="#e8b734" d="M-3 -4l6 8M3 -4l-6 8"/>',
  success: '<path stroke="#e8b734" d="M0 -4v8"/>',
  failure: '<path stroke="#8b8496" d="M0 -4v8"/>',
  critical_failure: '<path stroke="#d2574c" d="M-3 -4l6 8"/>',
  death: '<path stroke="#fff" d="M0 -5v10M-3 -2h6"/>',
};

function cloth(chronicle) {
  const marks = chronicle.filter((e) => e.kind === "death" || e.kind === "contract").slice(-54);
  const stitches = marks.map((e, i) =>
    `<g transform="translate(${20 + (i % 18) * 8.4} ${96 + Math.floor(i / 18) * 14})">${STITCH[e.kind === "death" ? "death" : e.band]}</g>`);
  return `<path fill="#1f1a29" d="M0 0h6v230H0zM6 6Q60 -4 110 6T214 4L190 70L214 140Q160 150 110 140T6 142z"/>
    <circle cx="92" cy="50" r="31" fill="#f7f6f1"/><path fill="none" stroke="#1f1a29" stroke-width="2.5" d="M92 25a25 25 0 1 0 .1 0z"/>
    <path fill="#1f1a29" d="M84 42h16v16H84zM104 10a11 11 0 0 0 1 19a10 10 0 0 0 8 13a11 11 0 0 0 17 6l8-34z"/>
    <g fill="none" stroke-width="2.6">${stitches.join("")}</g>`;
}

const svg = (attributes, inside) => {
  const holder = document.createElement("div");
  holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ${attributes}>${inside}</svg>`;
  return holder.firstChild;
};

export const banner = (chronicle) => svg('class="hung" viewBox="0 0 216 156"', cloth(chronicle));

export function landscape(area, chronicle) {
  const land = (LANDS[area] ?? LANDS.plains)(dice(area.length * 977), sky(area));
  return svg('class="land" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice"',
    `<g fill="#1f1a29">${land}</g><path fill="#1f1a29" d="M440 200q80-36 190 0z"/>
     <g transform="translate(520 20) scale(.72)">${cloth(chronicle)}</g>`);
}

// The screens. No rules live here: the engine says what is true and what is allowed.
import { loadPyodide } from "./pyodide/pyodide.mjs";
import { banner, landscape, sky } from "./scenery.js";

const DEBUG = location.hash === "#captain-death"; // a prepared campaign, kept apart from the real one
const KEY = DEBUG ? "dark-banner-camp-test-6" : "dark-banner-camp-save-6";
const LIBRARY = "/game"; // where the Python files go
const BANDS = ["critical_success", "success", "failure", "critical_failure"];
const BAND_NAMES = ["Critical success", "Success", "Failure", "Critical failure"];
const $ = (id) => document.getElementById(id);

let game, facts, view, save;
let place = "camp"; // the region being looked at
let screen = "work"; // what part of the camp: or company, town, chronicle
let job = null; // being staffed: { kind: "contract", id }, { kind: "scout" } or { kind: "scavenge" }
let team = [];
let last = null; // what just happened, as scenes, until the player moves on
let choosing = false; // picking who to be, before a new campaign
let level = null; // how hard the next company will have it
let making = null; // the Captain being made, for the company that lets you
let asked = null; // the merc who can't go, and is telling why
let who = null; // whose page is open, and where it was opened from: { id, from }
let sure = null; // the button waiting for a second press
let clock = { seconds: 0, from: 1 }; // real play time, and the day it was first measured
let remarks = ""; // the player's own, for the playtest notes

// ---------- small tools ----------

function h(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split(".");
  const node = document.createElement(name);
  if (classes.length) node.className = classes.join(" ");
  for (const [key, value] of Object.entries(props)) {
    if (key === "on") node.addEventListener("click", value);
    else if (key === "disabled") node.disabled = value;
    else if (value != null && value !== false) node.setAttribute(key, value);
  }
  node.append(...children.flat(3).filter((c) => c != null && c !== false && c !== ""));
  return node;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cap = (s) => s[0].toUpperCase() + s.slice(1).replaceAll("_", " ");
const merc = (id) => view.roster.find((m) => m.id === id);
const areaOf = (id) => view.areas.find((a) => a.id === id);
const here = () => (view.away ? view.away.area : last || place === "camp" ? view.base : place);
const names = (ids) => list(ids.map((id) => merc(id).name));
const idle = () => view.roster.filter((m) => !m.absent);
const people = ([low, high]) => (low === high ? plural(low, "merc") : `${low} to ${high} mercs`);

// Storage can be missing or full. The game goes on, and says so.
let storageWorks = true;
function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ save, last, clock, remarks }));
    storageWorks = true;
  } catch {
    storageWorks = false;
  }
}
function stored() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3500 + text.length * 45);
}

// Copying can be forbidden. The text is then left selected in its box.
async function copy(box, text, done) {
  box.value = text;
  box.select();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    if (!document.execCommand("copy")) return toast("Your browser won't let the game copy. Copy the text in the box yourself.");
  }
  toast(done);
}

// Time between two clicks counts as play, but nobody thinks for longer than this.
const LONGEST_THOUGHT = 180;
let clicked = Date.now();
document.addEventListener("click", () => {
  const now = Date.now();
  if (view && !view.ended && !choosing) clock.seconds += Math.min(LONGEST_THOUGHT, (now - clicked) / 1000);
  clicked = now;
}, true);

// ---------- playing ----------

function use(newSave) {
  const refused = JSON.parse(newSave.startsWith('{"error"') ? newSave : "{}").error;
  if (refused) return refused;
  const seen = JSON.parse(game.view(newSave));
  if (seen.error) return seen.error;
  save = newSave;
  view = seen;
  Object.assign(facts, seen.rules); // the numbers depend on the level
}

// Time passing opens the story of what happened. Everything else only says what changed.
function act(action) {
  const result = JSON.parse(game.act(save, JSON.stringify(action)));
  if (result.error) return toast(result.error);
  const was = view.day;
  const refused = use(result.save);
  if (refused) return toast(refused);
  team = [];
  if (action.type === "Wait" || action.type === "Choose" || view.ended) {
    const worth = result.told.some((s) => s.story.length || s.roll) || !view.choice;
    last = worth && (!view.ended || result.told.length) ? { days: view.day - was, scenes: result.told } : null;
    job = null;
    store();
    return show("work");
  }
  if (result.told.some((s) => s.page)) { // somebody new, or a new Captain
    last = { days: 0, scenes: result.told, back: screen };
    store();
    return show(screen);
  }
  store();
  const sent = ["TakeContract", "Scout", "Scavenge"].includes(action.type);
  if (sent) job = null;
  if (view.away) return show("work");
  if (action.type === "Scavenge") toast(`${names(action.team)} will be back on day ${view.trips.at(-1).due}.`);
  else toast(result.told.flatMap((s) => (s.story.length ? s.story : s.notes.map((n) => n.text + "."))).join(" "));
  draw();
  if (sent) scrollTo(0, 0);
}

// Nothing is lost until a company has been picked.
function newCompany() {
  if (DEBUG) return begin();
  choosing = true;
  making = null;
  level ??= facts.levels.find((l) => l.usual).key;
  show("work");
}

const luck = () => crypto.getRandomValues(new Uint32Array(1))[0];

function begin(company) {
  const problem = use(DEBUG ? game.captain_death() : game.new(luck(), company, making ? JSON.stringify(making) : undefined, level));
  if (problem) return toast(problem);
  choosing = false;
  making = null;
  last = { intro: true };
  clock = { seconds: 0, from: 1 };
  remarks = "";
  place = "camp";
  job = null;
  store();
  show("work");
}

function look(where) {
  place = where;
  show("work");
}

function show(name) {
  screen = name;
  sure = asked = who = null;
  $("toast").hidden = true;
  if (name !== "work") job = null;
  if (view?.away || view?.choice || name !== "work") place = "camp";
  draw();
  scrollTo(0, 0);
  $("main").querySelector("h1, h2")?.focus({ preventScroll: true });
}

// Asks once more before something that can't be taken back.
function risky(key, label, question, go, props = {}) {
  return h("button", { ...props, "data-key": key, on: () => {
    if (sure === key) { sure = null; go(); } else { sure = key; draw(); }
  } }, sure === key ? question : label);
}

// ---------- pieces ----------

// A better or worse tag counts as the plainer ones below it too, and for more.
const ladder = (name) => {
  const below = (facts.tags[name] ?? facts.gear[name])?.above;
  return below ? [name, ...ladder(below)] : [name];
};
const step = (name) => ladder(name).length > 1 && h("i.step", { title: `Step ${ladder(name).length}` }, "I".repeat(ladder(name).length));
const countsAs = (name) => [name, ...(facts.gear[name]?.counts_as ?? [])].flatMap(ladder);

const chip = (tag, kind = "") => {
  const about = facts.tags[tag] ?? facts.gear[tag], [, ...plainer] = ladder(tag);
  const as = about?.counts_as ? ` Counts as ${list(about.counts_as)}.`
    : plainer.length ? ` Counts as ${plainer.at(-1)}, for ${facts.tag_edge + facts.tier_edge * plainer.length} instead of ${facts.tag_edge}.` : "";
  return h(`button.chip${kind && "." + kind}`, { type: "button", on: () => toast(`${tag}. ${about?.flavor ?? ""}${as}`) }, tag, step(tag));
};

// The few tags that say most about somebody. Their own page has the rest.
function tagsOf(m) {
  const more = m.tags.length - m.key.length;
  return h("div.chips", {},
    m.key.map((t) => chip(t)), m.gear.map((t) => chip(t, "gear")), m.injuries.map((i) => chip(i.tag, "wound")),
    more > 0 && h("span.more", {}, `and ${more} more`));
}
const page = (m) => h("button", { "data-key": `about-${m.id}`, on: () => { who = { id: m.id, from: scrollY }; sure = null; draw(); scrollTo(0, 0); $("main").querySelector("h1").focus({ preventScroll: true }); } }, `About ${m.name}`);

// For a job, only the tags that count for or against it. The sums below show who is likelier to be hurt.
function tagsFor(m, j) {
  const counts = j.matters ? j.matters[m.id] : m.tags.filter((t) => facts.tags[t].forager);
  const mark = (tag) => {
    const also = countsAs(tag);
    return also.some((t) => j.hazards.includes(t)) ? "hurts" : also.some((t) => j.advantages.includes(t)) ? "helps" : facts.gear[tag] ? "gear" : "";
  };
  const plain = (t, k) => h(`span.chip${k && "." + k}`, {}, t, step(t));
  const others = m.tags.length + m.gear.length - counts.length;
  return h("span.chips", {}, counts.map((t) => plain(t, mark(t))), m.injuries.map((i) => plain(i.tag, "wound")),
    others > 0 && h("span.more", {}, counts.length ? `and ${plural(others, "other")}` : "No tags this job asks about"));
}

const rank = (m) => (m.id === view.captain ? ", Captain" : m.id === view.lieutenant ? ", Lieutenant" : "");
const treated = (m) => Math.max(0, ...m.injuries.map((i) => i.days_left ?? 0));

function pays(r) {
  const parts = [];
  if (r.coin) parts.push(`${r.coin} Coin`);
  if (r.supplies) parts.push(`${r.supplies} Supplies`);
  if (r.gear) parts.push(r.gear);
  if (r.recruit) parts.push("someone who will join you");
  else if (r.recruit_chance) parts.push("maybe a new merc");
  if (r.leads) parts.push("a lead on more work");
  if (r.next_mission) parts.push("something further");
  if (r.rare_scouts) parts.push("better scouting");
  return `Pays ${list(parts)}`;
}

const lasts = (c) => (c.days_left == null ? "No hurry" : c.days_left < 1 ? "Set out today or lose it" : `Set out within ${plural(c.days_left, "day")}`);
const walk = (a) => (a.distance ? `${plural(a.distance, "day")} away` : "Around the camp");
const takes = (a, work) => (a.distance ? `${2 * a.distance + work} days: ${2 * a.distance} walking, ${work} working` : `${plural(work, "day")} of work`);

function header() {
  if (choosing) {
    $("sky").className = "";
    for (const node of [$("sky"), document.documentElement]) node.style.setProperty("--sky", sky("plains"));
    return $("sky").replaceChildren(h("div.stats", {}, h("p.where", {}, "A new company")), landscape("plains", []));
  }
  const away = view.away;
  const foodDays = view.eats ? Math.floor(view.supplies / view.eats) : 99;
  const wages = view.payday_in === 0 ? "tonight" : view.payday_in === 1 ? "tomorrow" : `in ${view.payday_in} days`;
  const due = view.payroll + view.owed;
  const stat = (n, name, note, low) => h(`div.stat${low ? ".low" : ""}`, {}, h("b", {}, n), name, h("small", {}, note));
  const colour = sky(here());
  $("sky").style.setProperty("--sky", colour);
  document.documentElement.style.setProperty("--sky", colour);
  $("sky").className = job || (last && !last.intro && !view.ended) ? "compact" : "";
  const where = away ? `on the road, ${areaOf(away.area).name}` : last || place === "camp" ? "in camp" : areaOf(place).name;
  $("sky").replaceChildren(
    h("div.stats", {},
      h("p.where", {}, view.ended ? `Day ${view.day}, the last` : `Day ${view.day}, ${where}`), !view.ended && [
      stat(view.coin, "Coin", away ? "When you left camp" : `Wages of ${due} due ${wages}`, !away && view.coin < due),
      stat(view.supplies, "Supplies", away ? "When you left camp" : foodDays > 90 ? "Nobody in camp to feed" : foodDays ? `${plural(foodDays, "day")} of food in camp` : "Not enough for tonight", !away && foodDays < 2),
      stat(view.morale, "Morale", cap(view.band) + (view.band_edge ? `, ${signed(view.band_edge)} to every job` : ""), view.band_edge < 0)]),
    landscape(here(), view.chronicle));
}

function tabs() {
  if (choosing) return void ($("tabs").hidden = true);
  const all = view.away ? { work: "The road", chronicle: "Chronicle" }
    : { work: "Camp", company: "Company", town: "Town", chronicle: "Chronicle" };
  $("tabs").hidden = !!last || !!job || (!!view.choice && !view.away) || view.ended || place !== "camp";
  $("tabs").replaceChildren(...Object.entries(all).map(([key, name]) =>
    h("button", { "data-key": key, "aria-current": screen === key && "page", on: () => show(key) }, name)));
}

// The corner that is always there: where to look, and letting time pass.
function dock() {
  const hidden = choosing || !!who || !!last || !!job || !!view.choice || view.ended || !!view.away;
  $("dock").hidden = hidden;
  document.body.classList.toggle("docked", !hidden);
  if (hidden) return $("dock").replaceChildren();
  const free = idle().length;
  const region = (id, name, note, busy) => h("button", { "data-key": `region-${id}`, "aria-current": place === id && "true", on: () => look(id) },
    h("b", {}, name), h("small", {}, note), busy > 0 && h("i", { title: `${plural(busy, "contract")} worth a look` }, String(busy)));
  $("dock").replaceChildren(
    h("div.wait", {},
      h("button.main", { "data-key": "wait", on: () => act({ type: "Wait" }) }, view.trips.length ? "Wait for news" : "Let time pass"),
      h("p", {}, free ? `${free === 1 ? "1 merc is" : `${free} mercs are`} idle` : "Everyone is busy")),
    h("div.regions", { role: "group", "aria-label": "Regions" },
      region("camp", "Camp", "Home", 0),
      view.areas.map((a) => region(a.id, a.name, a.distance ? plural(a.distance, "day") : "Here", a.contracts.filter((c) => c.rarity !== "always").length))));
}

// ---------- screens ----------

const heading = (text, tag = "h2") => h(tag, { tabindex: -1 }, text);

function starts() {
  const pick = (s) => () => {
    if (s.key !== facts.captain.company) return begin(s.key);
    making = structuredClone(facts.captain.written);
    show("work");
    scrollTo(0, 0);
    $("main").querySelector("h1").focus({ preventScroll: true });
  };
  const card = (s) => h("button.card.start", { "data-key": `start-${s.key}`, on: pick(s) },
    h("h3", {}, s.title), h("p", {}, h("b", {}, s.grade)), h("p", {}, s.about),
    h("p.foot", {}, `${s.area}. ${plural(s.names.length, "merc")}, ${s.coin} Coin, ${s.supplies} Supplies. ${s.retire_at} Coin to retire.`));
  return [
    h("section.sheet.opening", {}, heading("Dark Banner", "h1"),
      h("p.words", {}, "You're the Captain of a free company. The rest depends on which one."),
      save && !view.ended && h("p.bad", {}, "Picking one ends the company you have now.")),
    h("section.sheet.opening", {}, h("h2", {}, "How hard should it be?"),
      h("div.choices", {}, facts.levels.map((l) => h("button.choice", { "data-key": `level-${l.key}`, "aria-pressed": String(level === l.key), on: () => { level = l.key; draw(); } }, l.title))),
      h("p", {}, facts.levels.find((l) => l.key === level).about),
      h("p.quiet", {}, "This stays the same for the whole campaign.")),
    h("div.pair", {}, facts.starts.map(card)),
    save && h("button.link", { "data-key": "keep", on: () => { choosing = false; show(view.ended ? "work" : "chronicle"); } }, view.ended ? "Back to the ending" : "Back to the company you have"),
  ];
}

// Making your own Captain. The page opens with the one the company already had.
function maker() {
  const c = facts.captain, set = (part, value) => () => { making[part] = value; draw(); };
  const option = (part, value, label, on, press) => h("button.choice", { "data-key": `${part}-${value}`, "aria-pressed": String(on), on: press }, label);
  const one = (part, values, label = (v) => v) => h("div.choices", {}, values.map((v) => option(part, v, label(v), making[part] === v, set(part, v))));
  const says = (name) => h("p", {}, h("b", {}, `${name}. `), (facts.tags[name] ?? facts.gear[name]).flavor);
  // A third good tag takes the place of the older of the two.
  const good = (t) => () => { making.good = making.good.includes(t) ? making.good.filter((g) => g !== t) : [...making.good, t].slice(-2); draw(); };
  const part = (title, ...rest) => h("section.sheet", {}, h("h2", {}, title), ...rest);
  const was = c.before[making.before];
  const name = h("input", { id: "name", maxlength: c.longest, autocomplete: "off", spellcheck: "false", value: making.name });
  name.addEventListener("input", () => { making.name = name.value; $("called").textContent = name.value || "Nobody yet"; });
  return [
    h("button.link", { "data-key": "back", on: () => { making = null; show("work"); } }, "Back to the companies"),
    h("div.job", {},
      h("div", {},
        h("section.sheet", {}, heading("Who are you?", "h1"),
          h("p.words", {}, `You're the Captain. Change what you like, or begin as ${c.written.name}.`),
          h("label.demand", { for: "name" }, h("b", {}, "Your name"), name)),
        part("What did you do before?", one("before", Object.keys(c.before), (k) => c.before[k].label), h("p.words", {}, was.told)),
        part("What are you?", one("race", c.races), says(making.race)),
        part("Two things you're good at", h("p.quiet", {}, `${list(was.suits)} would suit you. Pick any two.`),
          h("div.choices", {}, c.good.map((t) => option("good", t, t, making.good.includes(t), good(t)))), making.good.map(says)),
        part("One bad habit", one("bad", c.bad), says(making.bad)),
        part("What do you bring?", one("gear", c.gear), says(making.gear))),
      h("div", {},
        h("section.decide", {},
          h("h2", { id: "called" }, making.name || "Nobody yet"),
          h("div.chips", {}, [making.race, ...making.good, making.bad].map((t) => h("span.chip", {}, t)), h("span.chip.gear", {}, making.gear)),
          h("div.row.ends", {},
            h("button", { "data-key": "surprise", on: () => { making = JSON.parse(game.surprise(luck())); draw(); } }, "Surprise me"),
            h("button.main", { "data-key": "begin", on: () => begin(c.company) }, "Begin"))))),
  ];
}

const levelName = () => `${facts.levels.find((l) => l.key === view.level).title} difficulty`;

function intro() {
  const others = view.roster.filter((m) => m.id !== view.captain), story = facts.starts.find((s) => s.key === view.start) ?? facts.starts[0];
  return [
    h("section.sheet.opening", {}, heading(story.title, "h1"),
      h("p.quiet", {}, `You are ${merc(view.captain).name}, the Captain. ${levelName()}.`),
      merc(view.captain).before && h("p.words", {}, facts.captain.before[merc(view.captain).before]?.told ?? ""),
      story.story.split("\n\n").map((p) => h("p.words", {}, p))),
    h("section.sheet.opening", {}, h("h2", {}, "The company"),
      [merc(view.captain), ...others].map((m) => h("div.demand", {}, h("h3", {}, m.name + rank(m)), tagsOf(m), h("div.row", {}, page(m))))),
    h("section.sheet.opening", {}, h("h2", {}, "How it works"),
      h("p.words", {}, "There are no levels here. Everyone is a handful of tags, and every contract wants some of them and punishes others. Read the job, pick who goes, look at the odds, and live with what happens. A good tag gets stronger by being used, and a bad habit gets worse."),
      h("p.words", {}, "The camp stays put, unless something drives it out or somebody finds you a better spot. The work doesn't. Teams walk there, do the job and walk home, and you hear how it went when they are back. Go along yourself and you'll see it happen, but your Lieutenant runs the camp until you return."),
      h("p.words", {}, `Everyone eats daily and is paid weekly. Save ${view.retire_at} Coin and you can retire. If you die first, your Lieutenant takes the banner and the company goes on.`)),
    h("button.main.onward", { "data-key": "raise", on: () => { last = null; store(); show("work"); } }, "Raise the banner"),
  ];
}

const staff = (kind, id) => () => { job = { kind, id }; team = []; show("work"); };

function trips() {
  const line = (t) => {
    const left = t.days_left;
    const when = left > 0 ? `back in ${plural(left, "day")}, on day ${t.due}` : left === 0 ? "due today" : `${plural(-left, "day")} overdue`;
    return h("li", {}, h("b", {}, names(t.team)), h("span", {}, t.title), h(`span${left < 0 ? ".bad" : ".quiet"}`, {}, cap(when)));
  };
  return h("section.sheet", {}, h("h2", {}, "Out of camp"),
    view.trips.length ? h("ul.trips", {}, view.trips.map(line)) : h("p.quiet", {}, "Nobody. Pick a region to see what work there is."));
}

function camp() {
  const { scavenge, feast } = facts, free = idle();
  const eaters = view.feast.cost / feast.supplies;
  return [
    heading("The camp"),
    h("div.pair", {},
      trips(),
      h("section.sheet", {}, h("h2", {}, "In camp"),
        view.roster.filter((m) => !m.trip).map((m) => h("div.row.between", {}, h("b", {}, m.name + rank(m)), h("span.quiet", {}, m.fit ? (m.injuries.length ? "Hurt" : "Idle") : `Infirmary, ${plural(treated(m), "day")}`))),
        view.roster.every((m) => m.trip) && h("p.quiet", {}, "Nobody. The fire is out."))),
    h("div.pair", {},
      h("button.card", { "data-key": "scavenge", disabled: !free.length, on: staff("scavenge") },
        h("h3", {}, "Scavenge for food"),
        h("p", {}, "Hedges, ponds, and other people's orchards. It never makes anyone rich, and nobody gets hurt."),
        h("p.foot", {}, `${cap(people(scavenge.party_size))}, ${plural(scavenge.days, "day")}. Each finds ${view.ground.finds[0]} to ${view.ground.finds[1]} Supplies.`)),
      h("button.card", { "data-key": "feast", disabled: !view.feast.can, on: () => act({ type: "Feast" }) },
        h("h3", {}, "Hold a feast"), h("p", {}, "Open a barrel. Tell lies. Only those in camp get any, but everybody hears about it."),
        h("p.foot", {}, `${view.feast.cost} Supplies for the ${eaters} in camp. ${signed(facts.feast_morale)} Morale. Once every ${feast.every} days.`))),
    h("p.aside", {}, `The camp stands in the ${areaOf(view.base).name}. ${view.ground.about}`),
    !view.lieutenant && view.roster.length > 1 && h("p.aside", {}, "You have no Lieutenant. Pick one on their own page, under Company: they run the camp when you go out, and take the banner if you don't come back."),
  ];
}

function region() {
  const a = areaOf(place);
  const contract = (c) => h("button.card", { "data-key": c.id, on: staff("contract", c.id) },
    h("h3", {}, c.title), h("p", {}, c.briefing),
    h("p", {}, h("b", {}, pays(c.rewards))),
    h("p.foot", {}, h(`span.rarity.${c.rarity}`, {}, { always: "Odd job", unique: "Unique" }[c.rarity] ?? cap(c.rarity)), `, ${people(c.party_size)}. ${takes(a, c.days)}. ${lasts(c)}.`));
  const order = ["unique", "rare", "uncommon", "common", "always"];
  const contracts = a.contracts.toSorted((x, y) => order.indexOf(x.rarity) - order.indexOf(y.rarity));
  return [
    h("section.sheet", {},
      heading(a.name), h("p.words", {}, a.flavor),
      h("p", {}, h("b", {}, `${walk(a)}. `), a.difficulty ? `Difficulty −${a.difficulty}. ` : "No added difficulty. ", a.favors.length ? `${list(a.favors)} mercs are on home ground: +10 on every job.` : ""),
      a.peril && h("p.bad", {}, `${a.peril.name}: dangerous for anyone without ${a.peril.unless}.`),
      a.clues > 0 && a.clues < facts.clues_to_reveal && h("p", {}, `Rumors of somewhere hidden: ${a.clues} of ${facts.clues_to_reveal}.`)),
    h("div.pair", {},
      contracts.map(contract),
      h("button.card", { "data-key": "scout", on: staff("scout") },
        h("h3", {}, a.scout.title),
        h("p", {}, "Send people to look around. This is how better contracts turn up, and how people get hurt finding them."),
        h("p.foot", {}, `${cap(people(a.scout.party_size))}. ${takes(a, a.scout.days)}. ${facts.scout_supplies} Supplies on top of food.`))),
  ];
}

const work = () => (view.choice ? (view.away ? choice() : upheaval()) : view.away ? onTheRoad() : place === "camp" ? camp() : region());

const jobData = () => (job.kind === "contract" ? areaOf(place).contracts.find((c) => c.id === job.id)
  : job.kind === "scout" ? areaOf(place).scout
  : { title: "Scavenge for food", party_size: facts.scavenge.party_size, advantages: [], hazards: [], days: facts.scavenge.days });

// ---------- the Captain's own trips ----------

function onTheRoad() {
  const t = view.away, stage = { out: "On the way there", work: "At work", back: "On the way home" }[t.stage];
  const lt = merc(view.lieutenant), keeper = lt && !lt.trip ? lt.name : "Whoever is left";
  return [h("section.sheet.opening", {},
    heading(stage), h("p.quiet", {}, t.title),
    h("p.words", {}, `${names(t.team)}, with ${t.food >= t.team.length ? `food for ${plural(Math.floor(t.food / t.team.length), "more day")}` : "no food left"}. Home in ${plural(t.days_left, "day")}, if nothing else happens.`),
    h("p", {}, `${keeper} is looking after the camp. You'll hear how it went when you are back.`),
    h("button.main", { "data-key": "wait", on: () => act({ type: "Wait" }) }, t.stage === "back" ? "Walk home" : t.stage === "work" ? "Get on with it" : "Walk on"))];
}

function effectsOf(e = {}, food = "food") {
  const parts = [];
  if (e.coin) parts.push(`${signed(e.coin)} Coin`);
  if (e.edge) parts.push(`${signed(e.edge)} to the job`);
  if (e.days) parts.push(e.days > 0 ? `${plural(e.days, "day")} longer, which you haven't packed for` : `up to ${plural(-e.days, "day")} shorter`);
  if (e.supplies) parts.push(`${signed(e.supplies)} ${food}`);
  if (e.morale) parts.push(`${signed(e.morale)} Morale`);
  if (e.hurt) parts.push(`${e.hurt}% chance somebody is hurt`);
  return parts.length ? cap(parts.join(", ")) + "." : "Nothing gained, nothing lost.";
}

// A disaster in camp, or a better place to put it.
function upheaval() {
  const c = view.choice, out = view.trips.filter((t) => t.kind !== "scavenge"), foragers = view.trips.length - out.length;
  const ground = (p, from = "there") => [h("p", {}, `Foragers find ${p.finds[0]} to ${p.finds[1]} Supplies each. The peddler deals in ${p.cart} a week. ${p.wage > 100 ? `Mercs ask ${p.wage - 100}% more to live there.` : "Wages are the ordinary ones."}`),
    h("p", {}, `On foot from ${from}: ${list(p.walks.map(([name, days]) => `${name} ${plural(days, "day")}`))}.`)];
  const option = (o, n) => h("button.card.option", { "data-key": `opt-${n}`, disabled: !o.open, on: () => act({ type: "Choose", option: n }) },
    h("h3", {}, o.label), h("p", {}, h("b", {}, o.open ? effectsOf(o.effects, "Supplies") : `Needs ${o.lacks}.`)),
    o.place && [h("p", {}, `${plural(o.days, "day")} to walk there with everything you own.`), ground(o.place)],
    o.open && o.needs && h("p.foot", {}, `Because you have ${o.needs}.`));
  const all = c.options.map((o, n) => [o, n]), home = areaOf(view.base).name;
  return [
    h("section.sheet.opening", {}, heading(c.title, "h1"), h("p.words", {}, c.text)),
    h("section.sheet", {}, h("h2", {}, `Stay in the ${home}`), ground(view.ground, "here")),
    h("div.pair.options", {}, all.filter(([o]) => !o.to).map(([o, n]) => option(o, n))),
    h("section.sheet", {}, h("h2", {}, "Move the camp"),
      h("p", {}, "The days of the walk pass at once, and nobody can be sent out until you arrive."),
      out.length > 0 && h("p", {}, `${cap(plural(out.length, "team"))} still out will come home to the new camp. That can take longer than the food they packed.`),
      foragers > 0 && h("p", {}, "Anyone scavenging will drop it and come along.")),
    h("div.pair.options", {}, all.filter(([o]) => o.to).map(([o, n]) => option(o, n))),
  ];
}

function choice() {
  const c = view.choice, t = view.away;
  const option = (o, n, note) => h("button.card.option", { "data-key": `opt-${n}`, disabled: !o.open, on: () => act({ type: "Choose", option: n }) },
    h("h3", {}, o.label), h("p", {}, o.open ? note : `Needs ${o.needs}.`), o.open && o.needs && h("p.foot", {}, `Because you brought ${o.needs}.`));
  const press = c.kind === "press";
  const worst = press && c.harm.map((x) => `${merc(x.merc_id).name} ${x.death_on_critical}% dead`).join(", ");
  return [
    h("section.sheet.opening", {}, heading(press ? "One more thing" : "On the road"),
      h("p.quiet", {}, `${t.title}. ${names(t.team)}.`), h("p.words", {}, c.text),
      press && [h("h3", {}, `If you ${c.band === "success" ? "go on" : "try again"}`), oddsBar(c.odds), c.odds.critical_failure > 0 && h("p.quiet", {}, `On a critical failure: ${worst}.`)]),
    h("div.pair.options", {}, press
      ? [option(c.options[0], 0, c.band === "success" ? "Keep the success, and start for home." : "Settle for the failure. Nobody is hurt."),
         option(c.options[1], 1, c.band === "success" ? "Roll again. The new result is the one that counts, better or worse." : "Roll again. It ends in a success or a critical failure.")]
      : c.options.map((o, n) => option(o, n, effectsOf(o.effects)))),
  ];
}

// ---------- picking a team ----------

function oddsBar(odds) {
  return h("div.odds", {},
    h("div.bar", { "aria-hidden": "true" }, BANDS.map((b, i) => {
      const part = h(`i.b${i}`);
      part.style.flexGrow = odds[b];
      if (!odds[b]) part.style.display = "none";
      return part;
    })),
    h("div.key", {}, BANDS.map((b, i) => h("span", {}, h("b", {}, `${odds[b]}%`), BAND_NAMES[i]))));
}

function sum(p) {
  const who = (ids) => (ids.length ? ` (${list(ids.map((id) => merc(id).name))})` : "");
  const kinds = { pair: (l) => { const r = facts.pair_rules[l]; return r ? `${cap(l)}: ${r.flavor ?? ""}` : cap(l); }, morale: (l) => `Morale: ${l}` };
  const rows = p.lines.map((l) => h("li", {}, h("span", {}, (kinds[l.kind]?.(l.label) ?? l.label.replaceAll("_", " ")) + who(l.kind === "captain" ? [] : l.merc_ids)),
    h(`b${l.edge < 0 ? ".bad" : l.edge ? ".good" : ""}`, {}, signed(l.edge))));
  return h("ul.sum", {},
    rows.length ? rows : h("li.quiet", {}, "Nothing about this team helps or hurts."),
    p.wasted > 0 && h("li.quiet", {}, `The team adds up to ${signed(p.raw_edge)}, but only ${signed(facts.edge_cap)} can count.`),
    p.difficulty_lines.map(([why, n]) => h("li", {}, `Difficulty: ${why}`, h("b.bad", {}, signed(-n)))),
    h("li.total", {}, "Added to the roll", h("b", {}, signed(p.edge - p.difficulty))));
}

function harm(p) {
  const pc = (n) => (n > 0 && n < 1 ? "under 1%" : `${Math.round(n)}%`);
  return [
    h("ul.sum", {}, p.risk.map((x) => h("li", {}, merc(x.merc_id).name,
      h("span", {}, `hurt ${pc(x.injury)}, `, h("b.bad", {}, `dead ${pc(x.death)}`))))),
    h("details", { "data-key": "harm" }, h("summary", {}, "If it does go wrong"),
      h("ul.sum", {}, p.harm.map((x) => h("li", {}, merc(x.merc_id).name,
        h("span.quiet", {}, `Failure: ${x.injury_on_failure}% hurt. Critical failure: ${x.death_on_critical}% dead, and survivors ${x.injury_on_critical}% hurt.`))))),
  ];
}

function staffing() {
  const j = jobData();
  const has = (tag) => view.roster.filter((m) => [...m.tags, ...m.gear].flatMap(countsAs).includes(tag)).map((m) => m.name);
  const wants = (tags, kind) => h("div.chips", {}, tags.map((t) => {
    const who = has(t), c = chip(t, who.length ? kind : "");
    if (who.length) c.append(` (${list(who)})`);
    return c;
  }));
  const [low, high] = j.party_size;
  const foraging = job.kind === "scavenge";
  const p = team.length && !foraging ? JSON.parse(game.preview(save, place, job.id ?? null, JSON.stringify(team))) : null;
  const known = p && !p.error, ready = foraging ? team.length > 0 : known && p.plan.enough;
  const absent = view.roster.filter((m) => m.absent);
  const toggle = (m) => {
    team = team.includes(m.id) ? team.filter((id) => id !== m.id) : high === 1 ? [m.id] : [...team, m.id];
    draw();
  };
  const send = () => act({ contract: { type: "TakeContract", mission_id: job.id, team }, scout: { type: "Scout", area: place, team }, scavenge: { type: "Scavenge", team } }[job.kind]);
  return [
    h("button.link", { "data-key": "back", on: () => { job = null; show("work"); } }, `Back to ${place === "camp" ? "camp" : areaOf(place).name}`),
    h("div.job", {},
      h("div", {},
        h("section.sheet", {},
          heading(j.title),
          h("p.words", {}, j.briefing ?? (foraging ? "Whoever goes is home for supper, and has less of it to complain about." : areaOf(place).flavor)),
          j.rewards && h("p", {}, h("b", {}, pays(j.rewards)), `. ${takes(areaOf(place), j.days)}. ${lasts(j)}. One attempt, whatever happens.`),
          !foraging && h("div.demand", {}, h("h3", {}, `Helps, +${facts.tag_edge} each, more for better tags`), wants(j.advantages, "helps")),
          !foraging && h("div.demand", {}, h("h3", {}, `Hurts, −${facts.tag_edge} each, more for worse tags`), wants(j.hazards, "hurts")),
          j.peril && h("p.bad", {}, `${j.peril.name}: anyone without ${j.peril.unless} is likelier to be hurt or killed here.`)),
        h("section.sheet", {},
          h("h3", {}, `Who goes? ${cap(people(j.party_size))}.`),
          idle().map((m) => h("div.who", {}, h("button.pick", { "data-key": `pick-${m.id}`, "aria-pressed": String(team.includes(m.id)), disabled: !team.includes(m.id) && team.length >= high && high > 1, on: () => toggle(m) },
            h("span", {}, h("b", {}, m.name + rank(m)), tagsFor(m, j))), page(m))),
          absent.length > 0 && h("div.absent", {}, h("p.quiet", {}, "Not available. Pick a name to see why."),
            absent.map((m) => h("button", { "data-key": `why-${m.id}`, "aria-expanded": String(asked === m.id), on: () => { asked = asked === m.id ? null : m.id; draw(); } },
              h("s", {}, m.name + rank(m)), asked === m.id && h("span", {}, m.absent)))))),
      h("div", {},
        known && journey(p.plan),
        known && h("section.sheet", {}, h("h3", {}, "How it adds up"), sum(p), h("h3", {}, "Chance of coming home hurt, or not at all"), harm(p)),
        h("section.decide", {},
          known ? oddsBar(p.odds) : h("p", {}, p?.error ?? (foraging ? `Back in ${plural(j.days, "day")}. Trackers and Halflings find more.` : "Pick a team to see the odds and what to pack.")),
          h("button.main", { "data-key": "send", disabled: !ready, on: send }, known && !p.plan.enough ? `Needs ${p.plan.food} Supplies` : !ready ? "Send them" : team.includes(view.captain) && !foraging ? `Go${team.length > 1 ? ` with ${names(team.filter((id) => id !== view.captain))}` : " alone"}` : `Send ${names(team)}`)))),
  ];
}

function journey(plan) {
  const lt = merc(view.lieutenant), going = team.includes(view.captain);
  const stays = view.roster.filter((m) => !team.includes(m.id) && (!m.trip || view.trips.find((t) => t.id === m.trip).kind === "scavenge"));
  const keeper = stays.includes(lt) ? lt : stays.toSorted((a, b) => a.joined_day - b.joined_day)[0];
  const ways = { feast: "likes a feast", sell: "tends to sell the stores", careful: "keeps the stores well filled" };
  const habit = keeper && list(keeper.tags.map((t) => ways[facts.tags[t].steward]).filter(Boolean));
  return h("section.sheet", {},
    h("h3", {}, `${plural(plan.days, "day")}, home on day ${view.day + plan.days}`),
    h("ul.sum", {},
      plan.out + plan.back > 0 && h("li", {}, "Walking there and back", h("b", {}, plural(plan.out + plan.back, "day"))),
      h("li", {}, "The work", h("b", {}, plural(plan.work, "day"))),
      h("li", {}, "To pack", h(`b${plan.enough ? "" : ".bad"}`, {}, `${plan.food} of ${view.supplies} Supplies`))),
    plan.pace === "swift" && h("p.good", {}, "Everyone here is quick, so the walk takes half as long."),
    plan.pace === "slow" && h("p.bad", {}, "Somebody is limping. The walk takes a day longer."),
    plan.paydays > 0 && team.some((id) => id !== view.captain) && h("p", {}, "They'll be out on payday, and will want their back pay when they return."),
    going && h("p", {}, keeper ? `You are going yourself. ${keeper.name} runs the camp until you are back${habit ? `, and ${habit}` : ""}.` : "You are going yourself, and nobody is left to mind the camp."));
}

function track(roll) {
  const from = -50, to = 140, at = (n) => (100 * (Math.min(to, Math.max(from, n)) - from)) / (to - from);
  const cuts = [from, facts.bands.failure, facts.bands.success, facts.bands.critical_success, to];
  const marker = h("span", {}, String(roll.total).replace("-", "−"));
  marker.style.left = `${at(roll.total)}%`;
  return h("div.track", { "aria-hidden": "true" }, [3, 2, 1, 0].map((b, i) => {
    const part = h(`i.b${b}`);
    part.style.width = `${at(cuts[i + 1]) - at(cuts[i])}%`;
    return part;
  }), marker);
}

// The numbers matter, but the story comes first.
function rolled(roll) {
  const bonus = roll.bonus ? ` ${signed(roll.bonus)} from the road,` : "";
  return [track(roll), h("p.quiet", {}, `Rolled ${roll.roll}. ${signed(roll.edge)} for the team,${bonus} ${signed(-roll.difficulty)} for difficulty. That makes ${String(roll.total).replace("-", "−")}. ${facts.bands.success} or more is a success.`)];
}

const prose = (story) => h("div.story", {}, story.map((x) => h("p.words", {}, x)));
const results = (notes) => h("ul.notes", {}, notes.map((n) => h(`li.${n.tone}`, {}, n.text, n.wound && nurse(n.wound))));

// Straight from the road to the infirmary, for as long as the wound is there and somebody is in camp to treat it.
function nurse({ merc: id, tag }) {
  const m = merc(id), wound = m?.injuries.find((i) => i.tag === tag);
  if (!wound || m.trip || view.away || view.choice || view.ended) return null;
  if (wound.days_left != null) return h("p.quiet", {}, `In the infirmary, ${plural(wound.days_left, "day")}.`);
  const { coin, supplies, days } = facts.heal, poor = view.coin < coin || view.supplies < supplies;
  return h("div.nurse", {},
    h("button", { "data-key": `treat-${id}-${tag}`, disabled: poor, "aria-label": `Send ${m.name} to the infirmary for ${tag}`, on: () => act({ type: "Treat", merc_id: id, injury: tag }) }, "Send to the infirmary"),
    h("span.quiet", {}, `${coin} Coin, ${supplies} Supplies, ${plural(days, "day")}.${poor ? ` You have ${view.coin} Coin and ${view.supplies} Supplies.` : ""}`));
}

// One trip: what happened at length, and what it came to beside it.
function report(s) {
  const t = s.trip ?? { title: s.roll.title };
  return h("article.sheet.report", {},
    h("header", {}, heading(BAND_NAMES[BANDS.indexOf(s.roll.band)], "h1"), h("p", {}, h("b", {}, t.title)),
      t.names && h("p.quiet", {}, `${t.names}, ${t.area}, ${plural(t.days, "day")}`)),
    prose(s.story),
    h("aside", {},
      s.notes.length > 0 && [h("h3", {}, "What came of it"), results(s.notes)],
      h("h3", {}, "The dice"), rolled(s.roll),
      t.briefing && h("details", {}, h("summary", {}, "What the job was"), h("p", {}, t.briefing))));
}

const brief = (s, first) => h("section.sheet.opening", {},
  heading(s.title, first ? "h1" : "h2"), s.story.length > 0 && prose(s.story), s.stones?.map((x) => h("p.stone", {}, x)), s.notes.length > 0 && results(s.notes));

// Every trip and every big moment gets a page to itself. Smaller news shares one.
function pagesOf(scenes) {
  const pages = [];
  for (const s of scenes) {
    if (s.roll || s.page || !pages.length || pages.at(-1)[0].roll || pages.at(-1)[0].page) pages.push([s]);
    else pages.at(-1).push(s);
  }
  return pages;
}

function day() {
  const pages = pagesOf(last.scenes.length ? last.scenes : [{ title: "Nothing happened", story: ["It was quiet. Everyone found this suspicious."], notes: [] }]);
  const at = Math.min(last.page ?? 0, pages.length - 1), more = at < pages.length - 1;
  const back = last.back ?? "work";
  const on = () => {
    if (more) last.page = at + 1;
    else last = null;
    store();
    show(back);
  };
  const later = !last.days ? "" : last.days === 1 ? "A day later" : `${last.days} days later`;
  const count = pages.length > 1 ? `${at + 1} of ${pages.length}` : "";
  return [
    (later || count) && h("p.aside.center", {}, [later, count].filter(Boolean).join(", ")),
    pages[at].map((s, i) => (s.roll ? report(s) : brief(s, i === 0))),
    h("button.main.onward", { "data-key": "on", on }, more ? "Next" : view.ended ? "How it ended" : view.choice ? "Decide" : view.away || last.back ? "Go on" : `On with day ${view.day}`),
  ].flat();
}

// The last page of a campaign.
function ending() {
  const e = view.ending, held = (c) => `Day ${c.from} to ${c.to}`;
  const sums = [[e.days, "days"], [`${e.won} of ${e.contracts}`, "contracts won"], [e.graves.length, plural(e.graves.length, "grave").replace(/^\d+ /, "")], [e.coin, "Coin in the box"]];
  return [
    h("section.sheet.report.finale", {},
      h("header", {}, h("p.quiet", {}, e.how === "wipe" ? "The company is gone" : `Captain ${e.captains.at(-1).name} has retired`, `. ${levelName()}.`), h("h1", { tabindex: "-1" }, e.title)),
      h("div.story", {}, e.story.map((p) => h("p.words", {}, p))),
      h("aside", {}, banner(view.chronicle),
        h("ul.tally", {}, sums.map(([n, what]) => h("li", {}, h("b", {}, n), " ", what))))),
    h("div.pair", {},
      e.fates.length > 0 && h("section.sheet", {}, h("h2", {}, e.how === "wipe" ? "Never found" : "What became of them"), h("ul.fates", {}, e.fates.map((f) => h("li", {}, f.text)))),
      h("section.sheet", {}, h("h2", {}, "Who carried the banner"), h("ol.years.wide", {}, e.captains.map((c) => h("li", {}, h("span.quiet", {}, held(c)), h("span", {}, c.name))))),
      e.graves.length > 0 && h("section.sheet", {}, h("h2", {}, "The stones"), h("ol.years", {}, e.graves.map((g) => h("li", {}, h("span.quiet", {}, `Day ${g.day}`), h("span", {}, h("b", {}, `${g.captain ? "Captain " : ""}${g.name}`), `, ${g.cause}`)))))),
    h("section.sheet", {}, h("h2", {}, "The Chronicle"), years()),
    playtest(),
    h("button.main.onward", { "data-key": "new", on: newCompany }, "Raise a new banner"),
  ];
}

const readNotes = () => JSON.parse(game.notes(save, Math.round(clock.seconds), clock.from, remarks));
window.PLAYTEST = { game: "Dark Banner", build: "4", notes: () => { const r = readNotes(); return r.text ?? r.error; } };

// Numbers for whoever is tuning the game, with room for what numbers can't say.
function playtest() {
  const said = h("textarea", { id: "remarks", rows: 4, placeholder: "What was fun, what was confusing, what felt unfair?" });
  said.value = remarks;
  said.addEventListener("input", () => { remarks = said.value; store(); });
  const box = h("textarea", { id: "notes", rows: 8, readonly: "", hidden: "", "aria-label": "Playtest notes" });
  return h("section.sheet", {}, h("h2", {}, "Playtest notes"),
    h("p", {}, "Send feedback asks a few questions and sends them with a summary of this campaign: results, odds, deaths, Coin, Supplies, tags, gear and your remarks. ",
      view.ended ? "Send it before you raise a new banner, because the new campaign replaces this one." : "You can send it now, when the campaign ends, or both."),
    h("label", { for: "remarks" }, "Your own remarks"),
    said,
    h("div.row", {}, h("button.main", { "data-key": "feedback", on: () => window.Playtest.open() }, "Send feedback"), h("button", { "data-key": "notes", on: () => {
      const result = readNotes();
      if (result.error) return toast(result.error);
      box.hidden = false;
      copy(box, result.text, "Playtest notes copied.");
    } }, "Copy playtest notes")),
    box);
}

const years = () => h("ol.years", {}, view.chronicle.map((e) => h(`li.${e.kind}`, {}, h("span.quiet", {}, `Day ${e.day}`), h("span", {}, e.text))));

const treatment = (m) => m.injuries.map((i) => h("div.row.between", {}, h("span.bad", {}, `${i.tag}: −10 to every job`),
  i.days_left == null
    ? h("button", { "data-key": `treat-${m.id}-${i.tag}`, disabled: !!m.trip || view.coin < facts.heal.coin || view.supplies < facts.heal.supplies, on: () => act({ type: "Treat", merc_id: m.id, injury: i.tag }) }, `Treat for ${facts.heal.coin} Coin, ${facts.heal.supplies} Supplies, ${facts.heal.days} days`)
    : h("span", {}, `${plural(i.days_left, "day")} left in the infirmary`)));
const pay = (m) => (m.id === view.captain ? "Draws no wage" : `${m.wage} Coin a week${m.owed ? `, owed ${m.owed}` : ""}`);

function company() {
  const card = (m) => h("section.sheet", {},
    h("div.row.between", {}, h("h2", {}, m.name + rank(m)), h("span.quiet", {}, pay(m))),
    m.absent && h("p", {}, m.absent),
    tagsOf(m), treatment(m), h("div.row", {}, page(m)));
  const fill = h("i");
  fill.style.width = `${Math.min(100, (100 * view.coin) / view.retire_at)}%`;
  const rich = view.coin >= view.retire_at;
  return [
    heading("The company"),
    !view.lieutenant && view.roster.length > 1 && h("p.aside", {}, "You have no Lieutenant. They run the camp when you go out, and take the banner if you die. You can pick one on anybody's own page."),
    h("div.pair", {}, view.roster.map(card)),
    h("section.sheet", {}, h("h2", {}, "Retiring in comfort"),
      h("p", {}, `${view.coin} of ${view.retire_at} Coin saved. Retiring ends the campaign well.`),
      h("div.meter", { "aria-hidden": "true" }, fill),
      rich && risky("end", "Retire", "Press again to end the campaign here", () => act({ type: "RetireCaptain", end_campaign: true }))),
  ];
}

function hiring(o) {
  const full = view.roster.length >= facts.roster_cap;
  return h("button", { "data-key": `hire-${o.id}`, disabled: full || view.coin < o.cost, on: () => act({ type: "Hire", merc_id: o.id }) },
    full ? "The company is full" : view.coin < o.cost ? `Costs ${o.cost} Coin` : o.cost ? `Hire for ${o.cost} Coin` : "Take them in for nothing");
}

function town() {
  const hire = (o) => h("section.sheet", {},
    h("div.row.between", {}, h("h2", {}, o.name), h("span.quiet", {}, `${o.wage} Coin a week`)),
    o.about && h("p", {}, `${o.about} Waiting for you, for as long as it takes.`), tagsOf(o),
    h("div.row", {}, hiring(o), page(o)));
  const buy = (g) => {
    const cost = facts.gear[g].cost, room = view.roster.filter((m) => !m.trip && m.gear.length < facts.gear_cap && !m.gear.includes(g));
    return h("div.row.between", {}, h("div", {}, h("h3", {}, g), h("p.quiet", {}, facts.gear[g].flavor ?? "")),
      view.supplies < cost ? h("span.quiet", {}, `${cost} Supplies`)
        : !room.length ? h("span.quiet", {}, "Nobody has room for it")
        : h("select", { "aria-label": `Buy the ${g} for`, id: `buy-${g}` }, h("option", { value: "" }, `Buy for ${cost} Supplies…`), room.map((m) => h("option", { value: m.id }, `for ${m.name}`))));
  };
  const deal = (n, way) => {
    const coin = n * facts.trade[way === "supplies" ? "buy" : "sell"];
    const can = n <= view.peddler && (way === "supplies" ? view.coin >= coin : view.supplies >= n);
    return h("button", { "data-key": `trade-${way}-${n}`, disabled: !can, on: () => act({ type: "Trade", buy: way, supplies: n }) },
      way === "supplies" ? `Buy ${n} for ${coin} Coin` : `Sell ${n} for ${coin} Coin`);
  };
  return [
    heading("The tavern"),
    h("div.pair", {}, view.tavern.map(hire)),
    !view.tavern.length && h("p.aside", {}, "Nobody left worth hiring. New faces come every payday, and after a contract is done."),
    view.talk.length > 0 && h("section.sheet", {}, h("h2", {}, "Talk in town"),
      h("p.quiet", {}, "Some people and some work only come to a company that has earned them. The talk changes every payday."),
      h("ul.fates", {}, view.talk.map((t) => h("li.words", {}, t)))),
    h("div.pair", {},
      h("section.sheet", {}, h("h2", {}, "Quartermaster"), h("p.quiet", {}, `Gear counts as a tag. Each merc can carry ${facts.gear_cap}.`), facts.stock.map(buy)),
      h("section.sheet", {}, h("h2", {}, "The peddler"), h("p", {}, `The rates are bad in both directions, and there's only one cart: ${view.peddler} more Supplies can change hands before payday.`),
        h("h3", {}, "Buy Supplies"), h("div.row", {}, [5, 10, 20].map((n) => deal(n, "supplies"))),
        h("h3", {}, "Sell Supplies"), h("div.row", {}, [5, 10, 20].map((n) => deal(n, "coin"))))),
  ];
}

function chronicle() {
  const box = h("textarea", { id: "code", rows: 3, "aria-label": "Save code", autocomplete: "off", spellcheck: "false", placeholder: "Paste a save code here to load it" });
  return [
    heading("The Chronicle"),
    h("section.sheet", {}, banner(view.chronicle),
      h("p.quiet", {}, "One stitch for every contract, and a white cross for every grave."),
      view.chronicle.length ? years() : h("p", {}, "Nothing worth writing down yet.")),
    h("section.sheet", {}, h("h2", {}, "Your campaign"),
      h("p", {}, `${levelName()}.`),
      h("p", {}, storageWorks ? "The game saves itself in this browser after everything you do. To carry on somewhere else, copy the save code and paste it there." : "This browser won't keep saves. Copy the save code before you close the page."),
      box,
      h("div.row", {},
        h("button", { on: () => copy(box, save, "Save code copied.") }, "Copy save code"),
        h("button", { on: () => {
          const error = use(box.value.trim());
          if (error) return toast(error);
          last = null; place = "camp"; clock = { seconds: 0, from: view.day }; remarks = ""; store(); show("work"); toast("Campaign loaded.");
        } }, "Load the code in the box"),
        risky("anew", "Start a new company", "Press again to see who else you could be", newCompany))),
    playtest(),
  ];
}

// ---------- one merc ----------

const person = (id) => merc(id) ?? view.tavern.find((o) => o.id === id);

// What a tag does besides matching jobs, in words.
function does(name) {
  const t = facts.tags[name] ?? facts.gear[name], [, ...plainer] = ladder(name), parts = [];
  const { injury = 0, death = 0 } = t.harm ?? {};
  if (plainer.length) parts.push(`Counts as ${plainer.at(-1)}, for ${facts.tag_edge + facts.tier_edge * plainer.length} instead of ${facts.tag_edge}`);
  if (t.counts_as) parts.push(`Counts as ${list(t.counts_as)}`);
  const risks = [injury && `${signed(injury)}% chance of a wound`, death && `${signed(death)}% chance of dying`].filter(Boolean);
  if (risks.length) parts.push(`On a bad day, ${risks.join(" and ")}`);
  if (t.swift) parts.push("Halves the walk, if the whole team is quick");
  if (t.slow) parts.push("Slows the team by a day");
  if (t.forager) parts.push("Finds more food");
  if (t.steward) parts.push({ feast: "Holds feasts when left in charge", sell: "Sells the stores when left in charge", careful: "Careful with the stores when left in charge" }[t.steward]);
  if (t.category === "injury") parts.push("−10 to every job until treated");
  return parts.length > 0 && h("p.quiet", {}, parts.join(". ") + ".");
}

function character() {
  const m = person(who.id), ours = !!merc(who.id), home = ours && !view.away && !last && !view.ended;
  const others = view.roster.filter((o) => o.id !== m.id && !o.trip);
  const back = () => { const { id, from } = who; who = sure = null; draw(); scrollTo(0, from); document.querySelector(`[data-key="about-${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); };
  const tag = (t, kind) => h("li", {}, h("h3", {}, h(`span.chip${kind}`, {}, t, step(t))), h("p", {}, (facts.tags[t] ?? facts.gear[t]).flavor ?? ""), does(t));
  const wounds = new Set(m.injuries.map((i) => i.tag));
  const group = (title, ...rest) => h("section.group", {}, h("h2", {}, title), ...rest);
  const gear = (g) => home && !m.trip && h("div.row", {},
    others.length > 0 && h("select", { "aria-label": `Give the ${g} to`, id: `give-${m.id}-${g}` }, h("option", { value: "" }, "Give to…"), others.map((o) => h("option", { value: o.id }, o.name))),
    risky(`sell-${m.id}-${g}`, `Sell for ${facts.sale[g]} Supplies`, "Press again to sell", () => act({ type: "SellGear", merc_id: m.id, item: g })));
  const orders = !home ? [] : m.id === view.captain
    ? [others.length > 0 && !m.trip && risky("retire", "Hand on the banner", "Press again: you leave, and the Lieutenant leads", () => act({ type: "RetireCaptain" }))]
    : [m.id !== view.lieutenant && h("button", { "data-key": `lt-${m.id}`, on: () => act({ type: "SetLieutenant", merc_id: m.id }) }, "Make Lieutenant"),
       !m.trip && risky(`go-${m.id}`, "Let go", `Press again to let ${m.name} go`, () => act({ type: "Dismiss", merc_id: m.id }))];
  return [
    h("button.link", { "data-key": "leave", on: back }, "Back"),
    h("article.sheet.person", {},
      h("header", {}, heading(m.name + rank(m), "h1"), h("p.quiet", {}, `${pay(m)}.`), ours && m.absent && h("p", {}, m.absent)),
      h("div.story", {}, m.about_them.map((p) => h("p.words", {}, p)),
        (m.run > 2 || m.run < -1) && h("p.quiet", {}, `${m.run < 0 ? `${-m.run} bad trips` : `${m.run} good trips`} in a row. That can change a person.`),
        m.past.length > 0 && [h("h2", {}, "How they changed"), h("ul.past", {}, m.past.map((p) => h("li", {}, h("span.quiet", {}, `Day ${p.day}`), " ", p.text)))]),
      h("div.groups", {},
        m.groups.map((g) => group(g.title, h("ul", {}, g.tags.map((t) => tag(t, wounds.has(t) ? ".wound" : ""))), g.tags.some((t) => wounds.has(t)) && home && treatment(m))),
        m.gear.length > 0 && group("Gear", h("ul", {}, m.gear.map((g) => { const item = tag(g, ".gear"); item.append(...[gear(g)].filter(Boolean)); return item; })))),
      (ours ? orders.some(Boolean) : true) && h("footer.row", {}, ours ? orders : hiring(m))),
  ];
}

// ---------- drawing ----------

const SCREENS = { company, town, chronicle };
function draw() {
  const key = document.activeElement?.dataset?.key, typed = $("code")?.value, open = $("main").querySelector("details")?.open;
  if (who && (!view || choosing || !person(who.id))) who = null;
  header();
  tabs();
  dock();
  const body = who ? character() : choosing ? (making ? maker() : starts()) : last?.intro ? intro() : last ? day() : view.ended ? ending() : job ? staffing() : view.away && screen !== "chronicle" ? work() : (SCREENS[screen] ?? work)();
  $("main").replaceChildren(...body.filter(Boolean));
  if (open) $("main").querySelector("details")?.setAttribute("open", "");
  if (typed && $("code")) $("code").value = typed;
  if (key) document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

// Two menus act as soon as something is chosen.
$("main").addEventListener("change", (e) => {
  const { id, value } = e.target;
  if (choosing || !value) return;
  const buying = view.roster.length && facts.stock.find((g) => id === `buy-${g}`);
  if (buying) return act({ type: "BuyGear", item: buying, merc_id: value });
  for (const m of view.roster)
    for (const g of m.gear) if (id === `give-${m.id}-${g}`) return act({ type: "MoveGear", item: g, from_id: m.id, to_id: value });
});

try {
  const get = async (path) => {
    const answer = await fetch(path);
    if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
    return answer;
  };
  const sources = get("python.json").then((r) => r.json());
  const [python, content] = await Promise.all([
    // The library comes from python.json (see web/build.py), so Pyodide's own zip isn't fetched.
    loadPyodide({
      env: { HOME: "/home/pyodide", PYTHONPATH: LIBRARY },
      stdLibURL: new URL("pyodide/no-library.txt", import.meta.url).href,
      fsInit: async (files) => {
        for (const [path, source] of Object.entries(await sources)) {
          files.mkdirTree(`${LIBRARY}/${path}`.replace(/\/[^/]*$/, ""));
          files.writeFile(`${LIBRARY}/${path}`, source);
        }
      },
    }),
    get("content.json").then((r) => r.text()),
  ]);
  game = python.pyimport("bridge").Game(content);
  facts = JSON.parse(game.facts());
  const kept = stored();
  const problem = kept?.save ? use(kept.save) : "none";
  if (problem) {
    newCompany();
    if (kept?.save) toast(`The old campaign couldn't be loaded. ${problem}`);
  } else {
    last = kept.last;
    clock = kept.clock ?? { seconds: 0, from: view.day };
    remarks = kept.remarks ?? "";
    show("work");
  }
  window.game = game; // for check.mjs
} catch (error) {
  $("status").textContent = `The game could not start in this browser. Reload to try again. (${error.message ?? error})`;
  throw error;
}

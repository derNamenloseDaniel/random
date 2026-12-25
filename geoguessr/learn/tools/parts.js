// The parts of every quiz for the overview, so "Continue" can lead to the next open one. Reads the pages, writes ../parts.js.
// node learn/tools/parts.js. Run it after a group was added or renamed (tests/data_check.js notices when it is out of date).
const fs = require("fs"), path = require("path"), vm = require("vm"), dir = path.join(__dirname, "..", ".."), file = f => fs.readFileSync(path.join(dir, f), "utf8");
const world = () => { const w = {}; w.window = w; vm.createContext(w); return w; }, run = (code, w) => vm.runInContext(code, w);
exports.build = (read = file) => { // read(name of a file) -> its text
  const cat = world(); run(read("learn/catalog.js"), cat); const out = {};
  for (const m of cat.LEARN_CATALOG.maps) {
    const w = world(), html = read(m.page); for (const x of html.matchAll(/src="(learn\/data\/[^"?]+)/g)) run(read(x[1]), w); const s = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]).find(x => /window\.LEARN\s*=/.test(x)); run(s, w); const C = w.LEARN, parts = {};
    if (m.quiz) for (const l of C.layers) parts[l.id] = Object.entries(l.groups).map(([g, v]) => [g, v.n]);
    else parts[3] = Object.entries(C.families).map(([f, v]) => [f, `${f}x ${v.n.split(":")[0]}`]);
    out[m.key] = {parts};
  }
  return "/* made by tools/parts.js */\nwindow.LEARN_PARTS = " + JSON.stringify(out).replace(/"},"/g, '"},\n"').replace(/},"(?=[a-z-]+":\{)/g, '},\n"') + ";\n";
};
if (require.main === module) { fs.writeFileSync(path.join(dir, "learn", "parts.js"), exports.build()); console.log("learn/parts.js written"); }

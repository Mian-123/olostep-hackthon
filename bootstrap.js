const fs = require("fs"), path = require("path");
const root = "c:/Users/ahmad/Downloads/tradetruth/server";
function w(rel, c) {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c);
  console.log("wrote", rel);
}

w("package.json", JSON.stringify({
  name: "tradetruth-server",
  version: "1.0.0",
  type: "module",
  scripts: {
    dev: "node --watch src/index.js",
    start: "node src/index.js",
    "test:olostep": "node scripts/testOlostep.js"
  },
  dependencies: {}
}, null, 2));

console.log("package.json done");

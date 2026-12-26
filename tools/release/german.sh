# german.sh: builds the German pages, tools/release/detext.py needs the list of missing texts it writes to tests/shots/missing.txt
cd "$(dirname "$0")/../.."; mkdir -p tests/shots; export NODE_PATH="$PWD/tests/node_modules"
node geoguessr/learn/tools/translate.js | tail -${1:-20} | cut -c1-220
for f in geoguessr/de/learn/*.js; do node --check "$f" 2>&1 | head -5; done
node -e 'const m=require("./geoguessr/learn/tools/translate.js").check("de");console.log(m.length,"problems");require("fs").writeFileSync("tests/shots/missing.txt",m.join("\n")+"\n")'

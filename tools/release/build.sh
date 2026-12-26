# build.sh: before every push. Quiz parts, ?v= of changed files, German pages, data check. Must end with ALL PASSED
cd "$(dirname "$0")/../.."; PY=$(command -v python3 || command -v python)
(cd geoguessr && node learn/tools/parts.js); $PY tools/release/bump.py; bash tools/release/german.sh 20; node tests/data_check.js

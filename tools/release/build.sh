# build.sh: before every push. Quiz parts, ?v= of changed files, list of sources, days of the quiz of the day, German pages, data check. Must end with ALL PASSED
cd "$(dirname "$0")/../.."; PY=$(command -v python3 || command -v python)
(cd geoguessr && node learn/tools/parts.js); node tools/plan/progress.js; node tools/release/unseen.js; $PY tools/release/bump.py; node geoguessr/learn/tools/sources.js; node geoguessr/learn/tools/daily.js; bash tools/release/german.sh 20; node tests/data_check.js

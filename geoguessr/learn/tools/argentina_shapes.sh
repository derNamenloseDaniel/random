# Argentina, between step 2 and 3: simpler outlines that still share their borders. bash argentina_shapes.sh <workdir>     needs mapshaper (npm i mapshaper)
MS="npx mapshaper"; W=$1
$MS $W/r3.geojson snap -simplify 16% weighted keep-shapes -clean -o format=geojson precision=0.001 $W/s3.json 2>&1 | tail -1
$MS $W/s3.json snap -dissolve2 f -o format=geojson precision=0.001 $W/s2.json 2>&1 | tail -1
$MS $W/s2.json -simplify 45% weighted keep-shapes -clean -o format=geojson precision=0.01 $W/c2.json 2>&1 | tail -1
$MS $W/r4.geojson snap -simplify 16% weighted keep-shapes -clean -o format=geojson precision=0.001 $W/s4.json 2>&1 | tail -1

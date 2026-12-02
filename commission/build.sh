#!/bin/sh
# 需要先在这个文件夹执行 npm i three@0.170 esbuild
cd "$(dirname "$0")"
npx esbuild src/nanoka3d.js --bundle --minify --format=iife --outfile=/tmp/nanoka3d.bundle.js --log-level=warning &&
python3 - <<'PY'
s=open('src/shell.html',encoding='utf-8').read()
b=open('/tmp/nanoka3d.bundle.js',encoding='utf-8').read().replace('</script','<\\/script')
open('nanoka-3d.html','w',encoding='utf-8').write(s.replace('/*BUNDLE*/',b))
PY

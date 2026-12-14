cd /home/claude/demo && npx esbuild src/elder/main.js --bundle --minify --format=iife --loader:.jpg=dataurl --loader:.json=json --outfile=dist/kk.js --log-level=warning && python3 - <<'P'
h=open('src/elder/index.html').read(); b=open('dist/kk.js').read()
open('dist/karadakaeru.html','w').write(h.replace('<script>/*BUNDLE*/</script>','<script>'+b.replace('</script','<\\/script')+'</script>'))
P

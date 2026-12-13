const fs = require('fs')
fs.mkdirSync('../dist', { recursive: true })
const js = require('esbuild').buildSync({
  entryPoints: ['app.js'],
  minify: true,
  write: false,
  bundle: true,
  format: 'iife',
  target: 'es2020',
}).outputFiles[0].text
let html = fs
  .readFileSync('template.html', 'utf8')
  .replace(
    '/*APP*/',
    () => '/*\n' + fs.readFileSync('../node_modules/three/LICENSE', 'utf8') + '*/\n' + js,
  )
fs.writeFileSync('../dist/index.html', html)

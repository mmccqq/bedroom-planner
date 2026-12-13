const sharp = require('sharp'),
  fs = require('fs')
let seed = 213,
  rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
let out = {}
async function png(name, img) {
  out[name] = (await img.png().toBuffer()).toString('base64')
}
async function tex(name, w, h, fn) {
  let a = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let c = fn(x, y)
      if (typeof c === 'number') c = [c, c, c]
      for (let i = 0; i < 4; i++)
        a[(x + w * y) * 4 + i] = Math.max(0, Math.min(255, Math.round(c[i] ?? 255)))
    }
  await png(name, sharp(a, { raw: { width: w, height: h, channels: 4 } }))
}
async function run() {
  let s = Array.from({ length: 1024 }, () => rand()),
    grain = (x, y) => {
      let a = (x / 512) * Math.PI * 2,
        j =
          y +
          3 * Math.sin(a + 0.02 * y) +
          1.3 * Math.cos(a * 3 + 0.07 * y) +
          0.48 * Math.sin(7 * a + y * 0.17)
      return (
        11 * Math.sin(j * 0.15) +
        6 * Math.sin(j * 0.37 + 0.9 * Math.sin(a)) +
        6 * Math.sin(j * 1.7) +
        16 * (s[(Math.floor(j) + 1024) % 1024] - 0.5) +
        9 * (rand() - 0.5)
      )
    }
  await tex('wood', 512, 256, (x, y) => 224 + grain(x, y) * 0.61)
  let b = Array.from({ length: 16 }, () => [rand() * 40, (rand() * 1024) | 0, rand() * 14])
  await tex('floor', 1024, 1024, (x, y) => {
    let [tone, offset, warm] = b[Math.floor(y / 64)],
      X = (x + offset) % 1024
    let q =
      177 +
      tone +
      grain(x / 2, y) * 0.75 -
      (y % 64 == 0 || X % 512 == 0 ? 51 : y % 64 == 1 ? 14 : 0) +
      (X >= 512 ? 8 : -5)
    return [q + warm * 0.5 - 7, q - 15, q - 25 - warm * 0.3]
  })
  await tex('linen', 256, 256, (x, y) => 231 + rand() * 21 - (x % 3 == 1 || y % 3 == 1 ? 18 : 0))
  await tex('floral', 256, 256, (x, y) => {
    let u = (x * Math.PI) / 128,
      v = (y * Math.PI) / 128,
      w = 2 * u + 1.2 * Math.sin(2 * v)
    let k =
      Math.sin(v * 3 + 0.8 * Math.sin(w)) * Math.cos(w * 2 + Math.sin(3 * v)) +
      0.2 * Math.sin(5 * v + 4 * u)
    let m = k > 0.57 ? [160, 133, 119] : k < -0.55 ? [163, 156, 126] : [226, 206, 182]
    return m.map((i) => i + rand() * 15)
  })
  let petals = ''
  for (let i = 0; i < 32; i++) {
    let a = 137.5 * i,
      r = 138 * Math.pow(0.925, i),
      y = -r * 0.47
    petals +=
      '<g transform="rotate(' +
      a +
      ') translate(0 ' +
      y +
      ') rotate(' +
      (((i * 19) % 36) - 18) +
      ') scale(' +
      r / 100 +
      ')"><path fill="url(#p)" d="M-9 91 Q-122 17 -78 -57 Q-67 -89 -24 -88 Q80 -112 91 -39 Q108 16 -9 91Z"/></g>'
  }
  await png(
    'rose',
    sharp(
      Buffer.from(
        `<svg width="384" height="320" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="p" x2=".1" y2="1"><stop stop-color="#fffdf1"/><stop offset=".4" stop-color="#ebd6ae"/><stop offset=".85" stop-color="#906234"/></linearGradient><radialGradient id="b"><stop stop-color="#b49b77"/><stop offset="1" stop-color="#384654"/></radialGradient></defs><rect fill="url(#b)" width="100%" height="100%"/><g transform="translate(190 157) scale(.85 .77)">${petals}</g></svg>`,
      ),
    ),
  )
  await png(
    'wallpaper',
    sharp(
      Buffer.from(`<svg width="640" height="360" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1f5a94"/><stop offset=".44" stop-color="#94dae1"/><stop offset=".7" stop-color="#ffd2a6"/></linearGradient>
      <linearGradient id="lake" x2="0" y2="1"><stop stop-color="#ffc394"/><stop offset=".33" stop-color="#80c5c0"/><stop offset="1" stop-color="#176480"/></linearGradient>
    </defs>
    <path fill="url(#sky)" d="M0 0H640V360H0Z"/>
    <circle cx="410" cy="137" r="52" fill="#fff4cc"/>
    <path fill="#6594ab" d="M0 181L76 105L101 118L186 54L278 156L316 128L414 189L510 114L560 146L640 92V240H0Z"/>
    <path fill="#e0eff1" d="M132 95L186 54L234 108L190 83L174 94L176 82Z"/>
    <path fill="#2b6a81" d="M0 125L102 165L177 150L312 208L381 227L503 190L599 155L640 161V247H0Z"/>
    <path fill="url(#lake)" d="M0 226H640V360H0Z"/>
    <path fill="#123f56" d="M0 164Q88 178 172 216L272 244L0 267ZM640 124L589 138L539 194L436 238L640 252Z"/>
    <path fill="#082d42" d="M0 259L96 277L253 360H0ZM640 260L576 284L530 289L400 360H640Z"/>
    <path stroke="#ffdeaf" stroke-width="4" d="M384 233H433M371 241H424M400 252H445M370 267H420"/>
  </svg>`),
    ),
  )
  fs.writeFileSync('maps.json', JSON.stringify(out))
}
run()

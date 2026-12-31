// Original low-resolution artwork for the course. Regenerate with npm run art.
import { crc32, deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('public/art', { recursive: true })
const u32 = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name), data])
  return Buffer.concat([u32(data.length), body, u32(crc32(body))])
}
let w, h, pixels
function canvas(width, height = width) {
  w = width
  h = height
  pixels = Buffer.alloc((4 * w + 1) * h)
}
function save(name) {
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(w), u32(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
  writeFileSync('public/art/' + name + '.png', png)
}
const rgb = (c) => (typeof c === 'number' ? c : parseInt(c, 16))
const mix = (a, b, t) =>
  [16, 8, 0].reduce(
    (v, shift) =>
      v + (Math.round(((rgb(a) >> shift) & 255) * (1 - t) + ((rgb(b) >> shift) & 255) * t) << shift),
    0,
  )
function dot(x, y, c) {
  x = Math.round(x)
  y = Math.round(y)
  if (x >= 0 && x < w && y >= 0 && y < h)
    pixels.writeUInt32BE(rgb(c) * 256 + 255, y * (4 * w + 1) + x * 4 + 1)
}
function rect(x, y, dx, dy, c) {
  for (let i = 0; i < dx; i++) for (let j = 0; j < dy; j++) dot(x + i, y + j, c)
}
function line(x, y, X, Y, c) {
  const n = Math.max(Math.abs(x - X), Math.abs(y - Y)) || 1
  for (let i = 0; i <= n; i++) dot(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, c)
}
function box(x, y, dx, dy, c, r = 1) {
  for (let i = 0; i < dy; i++) {
    const a = Math.max(0, r - Math.min(i, dy - i - 1))
    rect(x + a, y + i, dx - a * 2, 1, c)
  }
}
function oval(x, y, rx, ry, c) {
  for (let i = -ry; i <= ry; i++) {
    const a = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2))
    rect(x - a, y + i, a * 2 + 1, 1, c)
  }
}
function sparkle(x, y, c = 'ffffff', n = 2) {
  line(x - n, y, x + n, y, c)
  line(x, y - n - 1, x, y + n + 1, c)
  if (n >= 3) rect(x - 1, y - 1, 3, 3, c)
}
let seed = 917
const rnd = (n) => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor((seed / 4294967296) * n)
}
const ink = '273767',
  white = 'fffdf1',
  light = 'fff4d8',
  tan = 'efceaa',
  shade = 'b78788',
  navy = '15274c'
function monitor(x, y) {
  // Extruded enamel shell
  for (let i = 15; i >= 0; i--) box(x + i, y - Math.floor(i / 4), 70, 61, ink, 5)
  for (let i = 14; i >= 0; i--)
    box(x + i + 1, y - Math.floor(i / 4) + 1, 67, 58, i < 9 ? 'a38392' : '826986', 4)
  for (let i = 14; i >= 0; i--) box(x + i + 1, y - Math.floor(i / 4) + 1, 65, 53, 'cf9e96', 4)
  for (let i = 14; i >= 0; i--) box(x + i + 2, y - Math.floor(i / 4) + 1, 64, 48, 'eab497', 3)
  for (let i = 13; i >= 0; i--) box(x + i + 2, y - Math.floor(i / 4) + 1, 63, 4, white, 3)
  for (let j = 0; j < 6; j++) {
    rect(x + 73, y + 11 + j * 3, 7, 1, '98687a')
    rect(x + 76, y + 10 + j * 3, 4, 1, '98687a')
  }
  rect(x + 74, y + 42, 5, 7, shade)
  rect(x + 75, y + 42, 3, 5, '825a6e')
  box(x, y, 70, 61, ink, 4)
  box(x + 2, y + 2, 66, 57, tan, 3)
  box(x + 2, y + 2, 65, 55, light, 3)
  box(x + 3, y + 2, 62, 3, white, 2)
  rect(x + 2, y + 5, 2, 47, white)
  rect(x + 5, y + 57, 60, 1, 'dfaf93')
  // Bezel, glass, reflected light and face
  box(x + 5, y + 6, 59, 44, 'c28d82', 5)
  box(x + 6, y + 7, 58, 43, 'fffef3', 5)
  box(x + 7, y + 8, 56, 41, ink, 4)
  box(x + 9, y + 10, 52, 37, navy, 4)
  box(x + 10, y + 12, 50, 34, '1a4771', 4)
  box(x + 11, y + 14, 48, 30, '22668a', 5)
  box(x + 13, y + 16, 44, 27, '28799a', 6)
  for (let i = 0; i < 11; i++) rect(x + 15, y + 18 + i * 2, 40, 1, '23688c')
  rect(x + 14, y + 14, 12, 2, '68c9da')
  rect(x + 12, y + 16, 3, 4, '68c9da')
  rect(x + 27, y + 14, 2, 2, '68c9da')
  for (const i of [22, 43]) {
    box(x + i, y + 23, 5, 10, '4ae3e1')
    rect(x + i + 1, y + 23, 3, 8, 'c6fff5')
    rect(x + i, y + 24, 2, 3, white)
  }
  for (const i of [17, 47]) rect(x + i, y + 34, 6, 2, 'ff94a6')
  rect(x + 30, y + 32, 2, 3, '98fff0')
  rect(x + 32, y + 35, 6, 2, '98fff0')
  rect(x + 38, y + 32, 2, 3, '98fff0')
  rect(x + 9, y + 52, 4, 3, '41a79d')
  rect(x + 10, y + 52, 2, 1, 'a3ffe8')
  for (let j = 0; j < 4; j++) rect(x + 48 + j * 4, y + 52, 2, 3, shade)
  // Drive
  for (let j = 11; j >= 0; j--) box(x + 1 + j, y + 59 - Math.floor(j / 3), 72, 16, ink, 2)
  for (let j = 10; j >= 0; j--) box(x + 3 + j, y + 61 - Math.floor(j / 3), 68, 12, 'b5787f', 1)
  box(x + 1, y + 59, 72, 16, ink, 2)
  box(x + 3, y + 61, 68, 12, tan)
  rect(x + 3, y + 61, 67, 9, light)
  rect(x + 4, y + 61, 66, 2, white)
  box(x + 36, y + 64, 29, 5, 'd69783')
  rect(x + 38, y + 65, 25, 2, ink)
  rect(x + 8, y + 64, 10, 5, 'bf857e')
  rect(x + 9, y + 64, 8, 4, 'ffa055')
  rect(x + 9, y + 64, 8, 1, 'ffe789')
  // Keyboard and coiled mouse cable
  for (let k = 0; k < 10; k++) {
    rect(x - 2 - k, y + 74 + k, 63 + k, 4, ink)
    rect(x - k, y + 75 + k, 60 + k, 2, k === 9 ? 'ca8883' : light)
  }
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 11; i++) {
      const a = x + 2 - k * 3 + i * (5 + k * 0.26)
      rect(a, y + 76 + k * 3, 4, 2, 'ae8188')
      rect(a, y + 76 + k * 3, 4, 1, i === 0 && k === 0 ? 'ff8462' : white)
    }
  rect(x + 12, y + 82, 25, 1, white)
  for (let k = 0; k < 2; k++) {
    line(x + 81, y + 67 + k, x + 92, y + 68 + k, ink)
    line(x + 92, y + 68 + k, x + 95, y + 72 + k, ink)
    line(x + 95, y + 72 + k, x + 91, y + 76 + k, ink)
    line(x + 91, y + 76 + k, x + 81, y + 76 + k, ink)
  }
  box(x + 69, y + 74, 17, 10, ink, 3)
  box(x + 71, y + 75, 13, 7, tan, 3)
  box(x + 72, y + 75, 11, 5, white, 2)
  rect(x + 77, y + 75, 1, 3, shade)
}
function books(x, y) {
  const stack = [
    ['4860b2', '698be5', 'b1d9ff'],
    ['bd5845', 'ff824e', 'ffbd66'],
    ['197385', '39b494', '93edd4'],
  ]
  for (let j = 0; j < 3; j++) {
    const [dark, color, shine] = stack[j],
      a = x + [0, 4, 1][j],
      b = y - 10 * j
    for (let k = 7; k >= 0; k--) box(a + k, b - Math.floor(k / 2), 41, 12, ink, 2)
    for (let k = 6; k >= 0; k--) box(a + k + 1, b + 1 - Math.floor(k / 2), 39, 10, dark)
    for (let k = 6; k >= 0; k--) rect(a + k + 2, b + 1 - Math.floor(k / 2), 36, 3, color)
    box(a, b, 41, 12, ink, 2)
    box(a + 1, b + 1, 39, 10, color)
    rect(a + 2, b + 1, 37, 1, shine)
    rect(a + 2, b + 9, 37, 2, dark)
    rect(a + 4, b + 3, 34, 6, shade)
    rect(a + 5, b + 3, 33, 5, light)
    rect(a + 10, b + 5, 26, 1, tan)
    if (j === 1) {
      rect(a + 26, b + 4, 4, 8, 'ee5365')
      dot(a + 28, b + 11, dark)
    }
  }
}
function cloud(x, y, n) {
  for (const [dx, dy, rx, ry] of [
    [-22, 1, 9, 4],
    [-12, -2, 10, 8],
    [0, -6, 11, 12],
    [10, -2, 10, 8],
    [20, 0, 7, 5],
    [26, 3, 7, 2],
  ]) {
    oval(
      x + Math.round(dx * n),
      y + Math.round(dy * n),
      Math.max(2, Math.round(rx * n)),
      Math.max(1, Math.round(ry * n)),
      'e0efff',
    )
    oval(
      x + Math.round(dx * n),
      y + Math.round((dy - 2) * n),
      Math.max(2, Math.round(rx * n)),
      Math.max(1, Math.round(ry * n)),
      'ffffff',
    )
  }
  rect(x - Math.round(38 * n), y + Math.round(5 * n), Math.round(59 * n), 1, 'f1faff')
}
function pine(x, y, n, colors) {
  const [a, b, c] = colors
  rect(x - 1, y - n, 3, n, '35557c')
  for (let k = 0; k < 4; k++) {
    const top = y - n + Math.floor(k * n * 0.16)
    for (let j = 0; j < n * 0.38; j++) {
      const r = Math.floor((j + 1) * (0.37 + k * 0.065))
      rect(x - r, top + j, 2 * r + 1, 1, a)
      if (j < n * 0.32) rect(x - r, top + j, r + Math.floor(r * 0.46), 1, b)
      if (j < n * 0.24) rect(x - r, top + j, r, 1, c)
      if (j % 4 === 3) rect(x - r, top + j, Math.floor(r * 0.7), 2, c)
    }
  }
}
function bush(x, y, r, a, b, c) {
  oval(x, y, r, r, a)
  oval(x - 1, y - 2, r - 1, r - 2, b)
  oval(x - 2, y - 4, r - 2, r - 3, c)
  for (let i = 0; i < r; i++) rect(x + rnd(r * 1.45) - r * 0.8, y + rnd(r) - r, 2, 2, rnd(2) ? b : c)
}
function panorama() {
  canvas(600, 124)
  for (let y = 0; y < h; y++) rect(0, y, w, 1, mix('82c3ff', 'e8faff', Math.min(1, y / 95)))
  for (const args of [
    [250, 31, 1.04],
    [361, 17, 0.54],
    [533, 30, 1.35],
    [570, 43, 0.65],
    [289, 54, 0.52],
    [411, 45, 1.3],
    [327, 55, 0.8],
  ])
    cloud(...args)
  for (let i = 0; i < 50; i++) rect(230 + rnd(370), 35 + rnd(30), rnd(15), 1, 'e0f3ff')
  for (let i = 0; i < 4; i++) {
    const peaks = [
      [212, 77],
      [249, 64],
      [272, 78],
      [327, 38],
      [351, 60],
      [369, 50],
      [419, 83],
      [453, 44],
      [475, 69],
      [528, 46],
      [540, 54],
      [568, 34],
      [620, 64],
    ]
    for (let j = 0; j < peaks.length - 1; j++) {
      const [x, y] = peaks[j],
        [X, Y] = peaks[j + 1]
      for (let a = x; a < X; a++) {
        const b = Math.round(
          y + ((Y - y) * (a - x)) / (X - x) + Math.sin(a * 0.4) * 1.4 + Math.cos(a * 0.15) * 1.6,
        )
        if (i === 0) {
          rect(a, b, 1, 110 - b, Y < y ? '9fcafb' : '88b4f3')
          if (b < 50)
            rect(
              a,
              b,
              1,
              Math.max(0, 48 - b + Math.round(3 * Math.sin(a * 0.66))),
              Y < y ? 'e7f8ff' : 'bfddff',
            )
        }
      }
    }
    if (i === 0) continue
    for (let x = 195; x < 600; x++) {
      const y = Math.floor(
        68 + i * 9 + 11 * Math.sin(x * 0.035 + i * 1.7) + 3 * Math.sin(x * 0.103) + Math.cos(x * 0.6),
      )
      rect(x, y, 1, 124 - y, ['', '82b6ef', '66aeda', '4898bf'][i])
      if (rnd(4) === 0) rect(x, y - rnd(4), 2, 5, ['', '82b6ef', '66aeda', '4898bf'][i])
    }
  }
  rect(220, 96, 380, 28, '7ed9f1')
  for (let i = 0; i < 115; i++) rect(240 + rnd(360), 96 + rnd(28), rnd(19), 1, rnd(3) ? 'b2f3ed' : 'f4ffea')
  for (let x = 220; x < 600; x++) {
    const y = Math.round(104 - 12 * Math.cos(x * 0.025 + 1) + 4 * Math.sin(x * 0.06))
    rect(x, y, 1, 30, '4fa7a3')
    if (rnd(5) === 0) pine(x, y + 4, rnd(16) + 7, ['498eac', '55b3b4', '71cdc2'])
  }
  for (const [x, n] of [
    [306, 28],
    [326, 19],
    [359, 40],
    [380, 27],
    [555, 43],
    [575, 68],
    [597, 48],
    [530, 29],
  ])
    pine(x, 106, n, ['265785', '218598', '42b7ad'])
  for (let x = 360; x < 625; x += 5 + rnd(6))
    bush(x, 101 + rnd(7), rnd(10) + 7, '266884', '2faaa1', '64d8aa')
  for (let x = 200; x < 600; x++) {
    const y = Math.floor(98 + Math.max(0, 360 - x) * 0.21 + 3 * Math.sin(x * 0.06))
    rect(x, y, 1, 124 - y, '83ce68')
    rect(x, y, 1, 3, 'cef686')
    if (rnd(3) === 1) rect(x, y - rnd(4), 1, 4, '9fdf73')
  }
  for (let i = 0; i < 490; i++) {
    const x = 281 + rnd(330),
      y = Math.floor(103 + Math.max(0, 360 - x) * 0.21) + rnd(25)
    rect(x, y, rnd(5) + 1, 1, ['5dc472', '9fe472', 'cff783', '61b967'][rnd(4)])
  }
  for (let i = 0; i < 20; i++) {
    const x = 323 + rnd(282),
      y = 98 + rnd(25)
    rect(x, y, 1, 5, '3d9c65')
    rect(x + 1, y + 2, 2, 1, '42ae6a')
    rect(x - 1, y, 3, 1, 'ffdb4d')
    rect(x, y - 1, 1, 2, white)
  }
  oval(461, 107, 90, 8, '4ca876')
  oval(468, 108, 73, 6, '3e847c')
  books(376, 94)
  monitor(432, 23)
  for (const [x, y] of [
    [351, 108],
    [362, 116],
    [548, 110],
    [563, 113],
    [574, 102],
    [595, 95],
    [606, 105],
    [340, 119],
    [550, 122],
    [587, 119],
    [330, 126],
  ])
    bush(x, y, 10 + rnd(9), '216480', '219582', '51c974')
  for (let i = 0; i < 47; i++) {
    const x = rnd(2) ? 542 + rnd(64) : 310 + rnd(68),
      y = 101 + rnd(28)
    if (rnd(3) === 0) {
      rect(x - 2, y, 5, 2, 'fffedd')
      rect(x, y - 2, 2, 5, 'fffedd')
      rect(x, y, 2, 2, 'ffb531')
    } else rect(x, y, 2, 2, rnd(2) ? 'fe9592' : 'fbec78')
  }
  for (const [x, y] of [
    [301, 32],
    [391, 31],
    [414, 51],
    [519, 11],
    [539, 52],
    [280, 78],
    [355, 65],
  ])
    sparkle(x, y, white, 2)
  for (const [x, y] of [
    [331, 21],
    [340, 16],
    [367, 39],
    [294, 61],
    [540, 35],
  ]) {
    line(x - 3, y - 2, x, y, '5174a5')
    line(x, y, x + 3, y - 2, '5174a5')
  }
  for (let x = 0; x < 355; x++) {
    const t = Math.max(0, Math.min(1, (x - 193) / 156))
    for (let y = 0; y < h; y++) {
      const c = pixels.readUInt32BE(y * (w * 4 + 1) + x * 4 + 1) >>> 8
      dot(x, y, mix(mix('dfedff', 'e4f3ff', y / h), c, t * t * (3 - 2 * t)))
    }
  }
  save('valley')
}
panorama()
function emblem() {
  canvas(32)
  box(1, 2, 30, 24, '223d98', 3)
  box(2, 3, 28, 21, '476cf9', 3)
  rect(5, 3, 22, 1, '809cfb')
  box(5, 6, 22, 15, '1c347b', 2)
  box(6, 7, 20, 13, '2544be', 2)
  rect(11, 11, 2, 5, 'ffffff')
  rect(19, 11, 2, 5, 'ffffff')
  rect(14, 16, 4, 1, 'a7ffff')
  rect(13, 15, 1, 1, white)
  rect(18, 15, 1, 1, white)
  rect(23, 22, 3, 1, '7fffff')
  rect(12, 26, 8, 2, '243e92')
  rect(8, 28, 16, 2, '3759ea')
  save('logo')
}
emblem()
function badges() {
  canvas(36)
  for (let i = 6; i <= 27; i += 5)
    for (const j of [0, 1]) {
      rect(i, 1 + j * 26, 4, 8, '253d85')
      rect(i + 1, 2 + j * 26, 2, 6, '9ac1ff')
      rect(1 + j * 26, i, 8, 4, '253d85')
      rect(2 + j * 26, i + 1, 6, 2, '9ac1ff')
    }
  box(4, 4, 28, 28, '223977', 2)
  box(5, 5, 26, 25, '4d6ce2', 2)
  box(6, 6, 24, 22, '839fff', 2)
  rect(7, 6, 21, 2, 'b7ddff')
  rect(6, 8, 2, 19, 'afd8ff')
  box(9, 9, 18, 18, '243776', 2)
  box(10, 10, 16, 15, '3562dc', 1)
  rect(12, 11, 12, 2, '669aff')
  rect(11, 13, 2, 9, '669aff')
  for (let i = 0; i < 3; i++) {
    rect(14 + 2 * i, 14 + 2 * i, 2, 2, white)
    rect(14 + 2 * i, 22 - 2 * i, 2, 2, white)
  }
  rect(19, 21, 5, 2, 'b9ffff')
  dot(28, 27, 'ffffff')
  save('process')

  canvas(36)
  function bubble(x, y, inverted) {
    const base = inverted ? '2781a1' : '157973',
      fill = inverted ? '6fc7ef' : '4ae1ba',
      top = inverted ? 'c0f1ff' : 'bcffde'
    box(x, y, 25, 19, '174765', 3)
    box(x + 1, y + 1, 23, 17, base, 3)
    box(x + 2, y + 1, 21, 15, fill, 2)
    rect(x + 4, y + 2, 16, 2, top)
    rect(x + 2, y + 4, 2, 9, top)
    for (let i = 0; i < 6; i++) {
      const a = x + (inverted ? 12 + i : 5)
      rect(a, y + 18 + i, 8 - i, 1, '174765')
      if (i < 5) rect(a + 1, y + 17 + i, 6 - i, 1, base)
    }
    for (let i = 0; i < 3; i++) rect(x + 6 + i * 5, y + 8, 3, 3, '184365')
  }
  bubble(10, 10, true)
  bubble(1, 2, false)
  save('sync')

  canvas(36)
  for (let i = 0; i < 2; i++) {
    const x = 2 + i * 21
    box(x, 2, 11, 9, '71365c', 3)
    box(x + 1, 3, 9, 7, 'ff7b46', 2)
    rect(x + 3, 3, 5, 2, 'ffce75')
    rect(7 + i * 19, 27, 4, 6, '693455')
    rect(8 + i * 19, 28, 2, 4, 'ef6536')
  }
  rect(16, 1, 4, 7, '693455')
  rect(14, 1, 8, 3, '80394c')
  oval(18, 18, 14, 14, '713251')
  oval(18, 18, 13, 13, 'df5543')
  oval(18, 17, 13, 12, 'ff9b38')
  oval(18, 17, 11, 11, 'bc4c39')
  oval(18, 17, 10, 10, 'ffefc0')
  oval(17, 16, 9, 9, white)
  for (let i = 0; i < 4; i++) rect(17 + Math.cos(i * 1.57) * 8, 16 + Math.sin(i * 1.57) * 8, 2, 2, 'f7a245')
  rect(17, 10, 2, 8, '693551')
  line(18, 17, 23, 20, '693551')
  line(18, 18, 23, 21, '693551')
  rect(17, 16, 3, 3, 'fb6244')
  save('schedule')

  canvas(36)
  for (let k = 0; k < 2; k++) {
    const y = 4 + k * 12
    for (let i = 0; i < 31; i++) {
      const x = 2 + i,
        b = y + 4 - Math.floor(i / 4)
      rect(x, b, 1, 14, '432569')
      if (i === 0 || i === 30) continue
      rect(x, b + 1, 1, 10, '9052df')
      rect(x, b + 1, 1, 2, 'ceb2ff')
      if (i % 3 !== 0 && i !== 16) rect(x, b + 11, 1, 2, 'ffcd61')
      if (i > 2 && i < 28 && (i - 3) % 7 < 5) {
        rect(x, b + 4, 1, 6, '32285d')
        rect(x, b + 4, 1, 1, '504484')
      }
      if (i === 2 || i === 29) dot(x, b + 5, 'ffffff')
    }
  }
  save('memory')

  canvas(36)
  for (let i = 0; i < 5; i++) box(4, 6 + i, 28, 24, '763053', 3)
  box(5, 10, 26, 22, 'd75883', 2)
  box(4, 4, 28, 24, '6d3559', 3)
  box(5, 5, 26, 22, 'fd88ad', 3)
  rect(8, 5, 20, 2, 'ffc0cd')
  oval(17, 15, 9, 9, '98466a')
  oval(17, 15, 8, 8, 'ffe2ec')
  oval(17, 15, 6, 6, 'f8b8d6')
  for (let i = 1; i <= 7; i++) {
    line(17 - i, 15 - i / 2, 17 - i * 0.55, 15 - i, 'fff7ea')
    line(17 + i, 15 + i / 2, 17 + i * 0.55, 15 + i, 'fff7ea')
  }
  oval(17, 15, 3, 3, '82355c')
  oval(17, 15, 1, 1, 'fd95ab')
  for (let j = 0; j < 4; j++) line(26, 20 + j, 20, 16 + j, '6d315e')
  line(26, 22, 20, 17, 'fff8df')
  box(24, 20, 5, 5, '78365a')
  rect(25, 21, 3, 3, 'ffcf87')
  rect(8, 29, 9, 2, '6c3453')
  rect(25, 29, 3, 2, 'fff6bb')
  save('device')

  canvas(36)
  box(2, 5, 14, 9, '8f512c', 2)
  box(3, 6, 12, 7, 'ffbf35', 2)
  box(2, 9, 30, 22, '8f512c', 2)
  rect(3, 10, 28, 18, 'ffb928')
  box(6, 7, 23, 20, '996434', 2)
  rect(7, 8, 21, 18, 'fffefa')
  rect(10, 10, 12, 1, '98bafb')
  for (let i = 0; i < 17; i++) {
    const x = 1 + Math.floor(i / 6)
    rect(x, 14 + i, 32, 1, '8f512c')
    if (i > 0 && i < 16) rect(x + 1, 14 + i, 30, 1, i < 3 ? 'fff68a' : i < 14 ? 'ffda51' : 'fea12e')
  }
  rect(8, 20, 11, 5, 'eda63a')
  rect(8, 19, 11, 5, 'fffce2')
  rect(10, 21, 7, 1, 'ffbb4a')
  save('files')
}
badges()

// 补充章节沿用 36 × 36 的像素图标。
function courseBadges() {
  canvas(36)
  box(1, 6, 34, 25, '22406b', 3)
  box(2, 7, 32, 22, '388fcf', 2)
  for (const x of [4, 18]) {
    box(x, 4, 14, 23, '234e7e', 2)
    box(x + 1, 5, 12, 21, 'bbdefa', 2)
    rect(x + 2, 5, 10, 18, 'fffbea')
    for (let i = 0; i < 4; i++) rect(x + 3, 10 + i * 3, i === 3 ? 5 : 8, 1, '6485cc')
  }
  rect(22, 5, 4, 9, 'e76248')
  dot(23, 13, 'fffbea')
  dot(24, 13, 'fffbea')
  save('foundation')

  canvas(36)
  for (const j of [1, 0]) {
    const x = 1 + j * 7,
      y = 3 + j * 7
    box(x, y, 27, 22, '36316d', 2)
    box(x + 1, y + 1, 25, 20, j ? '7173d0' : '9a9cff', 1)
    rect(x + 2, y + 6, 23, 14, j ? 'b0c4ff' : '293564')
    for (let i = 0; i < 3; i++) rect(x + 3 + i * 4, y + 2, 2, 2, 'e6f6ff')
    if (!j) {
      for (let i = 0; i < 4; i++) {
        rect(x + 5 + i, y + 9 + i, 2, 2, '61f3dc')
        rect(x + 5 + i, y + 15 - i, 2, 2, '61f3dc')
      }
      rect(x + 12, y + 15, 7, 2, 'ffffff')
    }
  }
  save('systems')
}
courseBadges()

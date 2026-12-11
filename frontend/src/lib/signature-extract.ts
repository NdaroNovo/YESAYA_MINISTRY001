/**
 * Inatoa sahihi kutoka kwenye picha (mf. picha ya simu ya sahihi kwenye karatasi).
 *
 * 1. Rangi ya karatasi inakadiriwa kwa kila eneo dogo la picha (hivyo kivuli na mwanga usio sawa havihesabiwi kama wino).
 * 2. Kila pikseli inalinganishwa na karatasi iliyo chini yake: karatasi inakuwa wazi (transparent), wino unabaki.
 * 3. Mwanga wa picha unasawazishwa (wino unapata rangi yake halisi iliyokolea), bila kubadilisha umbo la sahihi.
 * 4. Nukta ndogo za uchafu zinaondolewa, kisha picha inakatwa kuzunguka sahihi.
 */

const MAX_INPUT_SIDE = 1600
const MAX_OUTPUT_WIDTH = 800
const PADDING = 12
/** Pikseli yenye mwangaza wa zaidi ya 85% ya karatasi iliyo chini yake ni karatasi (wazi kabisa) */
const PAPER_RATIO = 0.85
/** Pikseli yenye mwangaza wa 55% ya karatasi au chini ni wino kamili; katikati ni ukingo laini */
const INK_RATIO = 0.55
const ALPHA_VISIBLE = 40

export class SignatureNotFoundError extends Error {}

export async function extractSignature(file: Blob): Promise<string> {
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_INPUT_SIDE / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.drawImage(image, 0, 0, width, height)
  const pixels = context.getImageData(0, 0, width, height)

  if (!hasTransparency(pixels.data)) {
    removeBackground(pixels.data, width, height)
    removeSpecks(pixels.data, width, height)
  }
  context.putImageData(pixels, 0, 0)

  const box = inkBounds(pixels.data, width, height)
  if (!box) throw new SignatureNotFoundError()
  return crop(canvas, box)
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new SignatureNotFoundError())
    }
    image.src = url
  })
}

/** PNG ambayo tayari ina sehemu wazi (sahihi iliyokwisha kuandaliwa) haibadilishwi, inakatwa tu. */
function hasTransparency(data: Uint8ClampedArray): boolean {
  let transparent = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) transparent++
  return transparent > data.length / 4 / 10
}

const luminanceAt = (data: Uint8ClampedArray, i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]

/** Mwangaza wa karatasi kwa kila kizuizi (block): asilimia 90 ya juu ya mwangaza, ili wino usiuathiri. */
function paperGrid(data: Uint8ClampedArray, width: number, height: number, block: number) {
  const cols = Math.ceil(width / block)
  const rows = Math.ceil(height / block)
  const grid = new Float32Array(cols * rows)
  const histogram = new Uint32Array(256)
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      histogram.fill(0)
      let count = 0
      for (let y = gy * block; y < Math.min(height, (gy + 1) * block); y++) {
        for (let x = gx * block; x < Math.min(width, (gx + 1) * block); x++) {
          histogram[Math.round(luminanceAt(data, (y * width + x) * 4))]++
          count++
        }
      }
      let seen = 0
      let level = 255
      for (; level > 0; level--) {
        seen += histogram[level]
        if (seen >= count * 0.1) break
      }
      grid[gy * cols + gx] = level
    }
  }
  // Kizuizi kilichojaa wino kinachukua mwangaza wa karatasi ya jirani (max), kisha gridi inalainishwa (wastani).
  const smooth = (source: Float32Array, pick: (values: number[]) => number) => {
    const out = new Float32Array(source.length)
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const values: number[] = []
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const x = gx + dx
            const y = gy + dy
            if (x >= 0 && y >= 0 && x < cols && y < rows) values.push(source[y * cols + x])
          }
        out[gy * cols + gx] = pick(values)
      }
    }
    return out
  }
  const maxed = smooth(grid, (values) => Math.max(...values))
  return { grid: smooth(maxed, (values) => values.reduce((a, b) => a + b, 0) / values.length), cols, rows }
}

function removeBackground(data: Uint8ClampedArray, width: number, height: number): void {
  const block = Math.max(12, Math.round(Math.max(width, height) / 50))
  const { grid, cols, rows } = paperGrid(data, width, height, block)

  // Mwangaza wa karatasi kwenye pikseli yoyote (bilinear kati ya vituo vya vizuizi)
  const paperAt = (x: number, y: number) => {
    const fx = Math.min(cols - 1, Math.max(0, (x + 0.5) / block - 0.5))
    const fy = Math.min(rows - 1, Math.max(0, (y + 0.5) / block - 0.5))
    const x0 = Math.floor(fx)
    const y0 = Math.floor(fy)
    const x1 = Math.min(cols - 1, x0 + 1)
    const y1 = Math.min(rows - 1, y0 + 1)
    const tx = fx - x0
    const ty = fy - y0
    const top = grid[y0 * cols + x0] * (1 - tx) + grid[y0 * cols + x1] * tx
    const bottom = grid[y1 * cols + x0] * (1 - tx) + grid[y1 * cols + x1] * tx
    return Math.max(40, top * (1 - ty) + bottom * ty)
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const paper = paperAt(x, y)
      const ratio = luminanceAt(data, i) / paper
      const ink = Math.min(1, Math.max(0, (PAPER_RATIO - ratio) / (PAPER_RATIO - INK_RATIO)))
      if (ink === 0) {
        data[i + 3] = 0
        continue
      }
      // Sawazisha mwanga: rangi ya wino kana kwamba karatasi ingekuwa nyeupe kabisa
      const gain = 255 / paper
      data[i] = Math.min(255, data[i] * gain)
      data[i + 1] = Math.min(255, data[i + 1] * gain)
      data[i + 2] = Math.min(255, data[i + 2] * gain)
      data[i + 3] = Math.round(255 * Math.min(1, ink * 1.25))
    }
  }
}

/** Ondoa vipande vidogo vilivyojitenga (uchafu, chembe za karatasi) visivyo sehemu ya sahihi. */
function removeSpecks(data: Uint8ClampedArray, width: number, height: number): void {
  const minSize = Math.max(8, Math.round(width * height * 0.00003))
  const seen = new Uint8Array(width * height)
  const stack: number[] = []
  const members: number[] = []
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || data[start * 4 + 3] <= ALPHA_VISIBLE) continue
    seen[start] = 1
    stack.push(start)
    members.length = 0
    while (stack.length) {
      const p = stack.pop()!
      members.push(p)
      const x = p % width
      const y = (p - x) / width
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const n = ny * width + nx
          if (!seen[n] && data[n * 4 + 3] > ALPHA_VISIBLE) {
            seen[n] = 1
            stack.push(n)
          }
        }
      }
    }
    if (members.length < minSize) for (const p of members) data[p * 4 + 3] = 0
  }
  // Pikseli hafifu zisizogusa mstari wa sahihi ni uchafu; zinazogusa ni ukingo laini wa mwandiko (zinabaki).
  const faint: number[] = []
  for (let p = 0; p < seen.length; p++) {
    if (seen[p] || data[p * 4 + 3] === 0) continue
    const x = p % width
    const y = (p - x) / width
    let touchesInk = false
    for (let dy = -1; dy <= 1 && !touchesInk; dy++)
      for (let dx = -1; dx <= 1 && !touchesInk; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) touchesInk = data[(ny * width + nx) * 4 + 3] > ALPHA_VISIBLE
      }
    if (!touchesInk) faint.push(p)
  }
  for (const p of faint) data[p * 4 + 3] = 0
}

function inkBounds(data: Uint8ClampedArray, width: number, height: number) {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  let count = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > ALPHA_VISIBLE) {
        count++
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (count < 30 || right < left) return null
  const x = Math.max(0, left - PADDING)
  const y = Math.max(0, top - PADDING)
  return { x, y, width: Math.min(width, right + PADDING + 1) - x, height: Math.min(height, bottom + PADDING + 1) - y }
}

function crop(source: HTMLCanvasElement, box: { x: number; y: number; width: number; height: number }): string {
  const scale = Math.min(1, MAX_OUTPUT_WIDTH / box.width)
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(box.width * scale))
  canvas.height = Math.max(1, Math.round(box.height * scale))
  const context = canvas.getContext("2d")!
  context.imageSmoothingQuality = "high"
  context.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/png")
}

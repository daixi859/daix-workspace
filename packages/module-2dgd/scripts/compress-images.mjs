/*
 * 2D 游戏开发模块 · 插图像素压缩
 *
 * 顺序：SVG 先跑 SVGO；较大的 SVG 和大 PNG 再转 WebP（sharp 栅格化/编码），
 * 只有当 WebP 真的更小时才替换，并返回 .webp 重命名表给 sync-content 改 Markdown。
 * 只在本包 content/images 的副本上做；源仓库 2dgd-study 的图保持原样，
 * 每次 sync 都从原图重来，不会累积多次有损压缩。
 *
 * 用法：node scripts/compress-images.mjs [目录]
 */
import { readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { optimize } from 'svgo'

const pkgRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const defaultRoot = join(pkgRoot, 'src/renderer/book/content/images')

/** 超过这个体积的 SVG 才值得放弃矢量、栅格化成 WebP。 */
const SVG_WEBP_MIN = 100 * 1024
/** 栅格化 SVG 的渲染倍率：2 倍宽度，最多 1600px，阅读页足够清晰。 */
const SVG_DENSITY = 144
const SVG_MAX_W = 1600
const WEBP_QUALITY = 82

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

const MB = (bytes) => (bytes / 1048576).toFixed(2) + ' MB'
const pct = (before, after) => (before === 0 ? '0%' : (((before - after) / before) * 100).toFixed(1) + '%')

async function pngBuffer(file) {
  return sharp(file, { failOn: 'none' })
    .rotate()
    .png({ palette: true, quality: 82, effort: 10, compressionLevel: 9, dither: 1 })
    .toBuffer()
}

async function webpBuffer(file) {
  return sharp(file, { failOn: 'none' })
    .rotate()
    .webp({ quality: WEBP_QUALITY, alphaQuality: 95, effort: 6, smartSubsample: true })
    .toBuffer()
}

async function svgWebpBuffer(file) {
  return sharp(file, { density: SVG_DENSITY, failOn: 'none' })
    .resize({ width: SVG_MAX_W, height: SVG_MAX_W, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, alphaQuality: 95, effort: 6 })
    .toBuffer()
}

/** 先写临时文件再替换：Windows 上 sharp 可能仍持有源文件句柄。 */
function replaceFile(file, buffer) {
  const temp = file + '.compress-tmp'
  try {
    writeFileSync(temp, buffer)
    renameSync(temp, file)
  } catch (error) {
    try {
      unlinkSync(temp)
    } catch {
      // 临时文件没能写成功时，清理失败也不用盖住原错误。
    }
    throw error
  }
}

/**
 * 压缩一个目录下的 PNG/JPG/SVG；较大的 SVG/PNG 转 WebP。
 * @returns {{before:number, after:number, files:number, converted:number,
 *   renames:Record<string,string>, records:Array<{file:string,before:number,after:number,webp:boolean}>}}
 */
export async function compressImages(root = defaultRoot) {
  const files = walk(root).filter((file) => /\.(png|jpe?g|svg)$/i.test(file))
  const records = []
  const renames = {}
  const typeStats = new Map()
  let beforeAll = 0
  let afterAll = 0

  for (const file of files) {
    const before = statSync(file).size
    const rel = relative(root, file).replace(/\\/g, '/')
    const ext = extname(file).toLowerCase()
    let output = null
    let target = file
    let webp = false

    try {
      if (ext === '.png') {
        const png = await pngBuffer(file)
        const lossy = await webpBuffer(file)
        if (lossy.length < Math.min(before, png.length)) {
          output = lossy
          target = file.replace(/\.png$/i, '.webp')
          webp = true
        } else if (png.length < before) {
          output = png
        }
      } else if (ext === '.jpg' || ext === '.jpeg') {
        const jpeg = await sharp(file, { failOn: 'none' })
          .rotate()
          .jpeg({ quality: 82, mozjpeg: true, chromaSubsampling: '4:2:0' })
          .toBuffer()
        if (jpeg.length < before) output = jpeg
      } else {
        let optimized = null
        try {
          optimized = Buffer.from(
            optimize(readFileSync(file, 'utf8'), {
              multipass: true,
              plugins: [
                {
                  name: 'preset-default',
                  params: { overrides: { convertPathData: { floatPrecision: 2 } } },
                },
              ],
            }).data,
          )
        } catch (error) {
          console.warn('SVG 无法用 SVGO 优化，按原图处理：' + rel + '（' + error.message + '）')
        }

        // 大 SVG 才值得栅格化；小图保留矢量，缩放与打印都更稳。
        if (before >= SVG_WEBP_MIN) {
          const lossy = await svgWebpBuffer(file)
          const bestSvg = optimized && optimized.length < before ? optimized.length : before
          if (lossy.length < bestSvg) {
            output = lossy
            target = file.replace(/\.svg$/i, '.webp')
            webp = true
          } else if (optimized && optimized.length < before) {
            output = optimized
          }
        } else if (optimized && optimized.length < before) {
          output = optimized
        }
      }
    } catch (error) {
      console.warn('跳过 ' + rel + '：' + error.message)
    }

    const after = output && output.length < before ? output.length : before
    if (after < before) {
      replaceFile(target, output)
      if (webp) {
        unlinkSync(file)
        renames[rel] = relative(root, target).replace(/\\/g, '/')
      }
    }

    const type = typeStats.get(ext) ?? { files: 0, before: 0, after: 0 }
    type.files += 1
    type.before += before
    type.after += after
    typeStats.set(ext, type)

    beforeAll += before
    afterAll += after
    records.push({ file: rel, before, after, webp })
  }

  const rows = [...typeStats.entries()]
    .map(([type, value]) => [type, value.files, value.before, value.after])
    .sort((a, b) => b[2] - a[2])
  const converted = records.filter((record) => record.webp).length

  console.log('\n插图像素压缩：')
  console.log('格式\t文件\t压缩前\t压缩后\t节省')
  for (const [type, count, before, after] of rows) {
    console.log(`${type}\t${count}\t${MB(before)}\t${MB(after)}\t${pct(before, after)}`)
  }
  console.log(`合计\t${files.length}\t${MB(beforeAll)}\t${MB(afterAll)}\t${pct(beforeAll, afterAll)}`)
  console.log(`转 WebP：${converted} 个（仅当比原格式更小）`)

  const top = records
    .filter((record) => record.after < record.before)
    .sort((a, b) => b.before - b.after - (a.before - a.after))
    .slice(0, 8)
  if (top.length) {
    console.log('\n省得最多的文件：')
    for (const record of top) {
      const suffix = record.webp ? ' → webp' : ''
      console.log(
        `- ${record.file}  ${MB(record.before)} → ${MB(record.after)}  （-${pct(record.before, record.after)}${suffix}）`,
      )
    }
  }

  return { before: beforeAll, after: afterAll, files: files.length, converted, renames, records }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : defaultRoot
  await compressImages(root)
}

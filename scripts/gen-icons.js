// Generate branded favicon.ico + apple-touch-icon.png from app/icon.svg
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

async function main() {
  const svg = fs.readFileSync(path.join(__dirname, '..', 'app', 'icon.svg'))

  // PNG buffers at needed sizes
  const png32 = await sharp(svg, { density: 300 }).resize(32, 32).png().toBuffer()
  const png180 = await sharp(svg, { density: 300 }).resize(180, 180).png().toBuffer()
  const png512 = await sharp(svg, { density: 300 }).resize(512, 512).png().toBuffer()

  // Build .ico container embedding the 32px PNG (supported by all modern browsers)
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)          // reserved
  header.writeUInt16LE(1, 2)          // type: icon
  header.writeUInt16LE(1, 4)          // count: 1 image

  const entry = Buffer.alloc(16)
  entry.writeUInt8(32, 0)             // width
  entry.writeUInt8(32, 1)             // height
  entry.writeUInt8(0, 2)              // colors
  entry.writeUInt8(0, 3)              // reserved
  entry.writeUInt16LE(1, 4)           // planes
  entry.writeUInt16LE(32, 6)          // bpp
  entry.writeUInt32LE(png32.length, 8)      // size of image data
  entry.writeUInt32LE(6 + 16, 12)           // offset to image data

  fs.writeFileSync(path.join(__dirname, '..', 'app', 'favicon.ico'), Buffer.concat([header, entry, png32]))
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'apple-touch-icon.png'), png180)
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'icon-512.png'), png512)

  console.log('Generated favicon.ico, apple-touch-icon.png, icon-512.png')
}

main().catch(e => { console.error(e); process.exit(1) })

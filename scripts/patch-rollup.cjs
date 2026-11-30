// Workaround for machines where an Application Control policy blocks
// unsigned native (.node) addons: swap Rollup's native binding package
// for the pure-WASM implementation (@rollup/wasm-node).
const fs = require('fs')
const path = require('path')

const rollupDir = path.join(__dirname, '..', 'node_modules', '@rollup')
if (!fs.existsSync(rollupDir)) process.exit(0)

for (const pkg of fs.readdirSync(rollupDir)) {
  if (!pkg.startsWith('rollup-')) continue
  const dir = path.join(rollupDir, pkg)
  const pkgJsonPath = path.join(dir, 'package.json')
  if (!fs.existsSync(pkgJsonPath)) continue
  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
  if (!pkgJson.main || !pkgJson.main.endsWith('.node')) continue

  try {
    require(path.join(dir, pkgJson.main))
    continue // native binding works, nothing to do
  } catch (e) {
    if (e.code !== 'ERR_DLOPEN_FAILED') continue
  }

  const shim = path.join(dir, 'wasm-shim.cjs')
  fs.writeFileSync(
    shim,
    `module.exports = require('@rollup/wasm-node/dist/native.js')\n`
  )
  pkgJson.main = './wasm-shim.cjs'
  fs.writeFileSync(pkgJsonPath, JSON.stringify(pkgJson, null, 2))
  console.log(`[patch-rollup] ${pkg}: native binding blocked, using WASM fallback`)
}

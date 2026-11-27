const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const sourceDirectory = path.join(root, 'asset-inbox')
const modelPath = path.join(sourceDirectory, 'tesla roadster 2020.fbx')
const textureDirectory = path.join(sourceDirectory, 'textures')
const outputPath = path.join(root, 'public', 'models', 'tesla-roadster-2020.glb')

function textureName(filePath) {
  return path.basename(filePath.replace(/\\/g, '/')).toLowerCase()
}

async function optimizeRoadster() {
  const texturePaths = new Map(
    fs.readdirSync(textureDirectory).map((name) => [
      name.toLowerCase(),
      path.join(textureDirectory, name),
    ]),
  )
  const missingTextures = new Set()
  const assimpjs = require('assimpjs')
  const assimp = await assimpjs()
  const result = assimp.ConvertFile(
    path.basename(modelPath),
    'glb2',
    fs.readFileSync(modelPath),
    (filePath) => {
      const name = textureName(filePath)
      const exists = texturePaths.has(name)
      if (!exists) missingTextures.add(name)
      return exists
    },
    (filePath) => {
      const name = textureName(filePath)
      const resolvedPath = texturePaths.get(name)
      if (!resolvedPath) throw new Error(`Missing source texture: ${filePath}`)
      return fs.readFileSync(resolvedPath)
    },
  )

  if (!result.IsSuccess() || result.FileCount() === 0) {
    throw new Error(`FBX conversion failed with Assimp error ${result.GetErrorCode()}.`)
  }

  if (missingTextures.size > 0) {
    throw new Error(`Unresolved FBX texture references: ${[...missingTextures].join(', ')}`)
  }

  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'roadster-glb-'))

  try {
    const convertedFile = result.GetFile(0)
    const intermediatePath = path.resolve(temporaryDirectory, convertedFile.GetPath())
    if (!intermediatePath.startsWith(`${temporaryDirectory}${path.sep}`)) {
      throw new Error(`Assimp returned an unsafe output path: ${convertedFile.GetPath()}`)
    }
    fs.mkdirSync(path.dirname(intermediatePath), { recursive: true })
    fs.writeFileSync(intermediatePath, Buffer.from(convertedFile.GetContent()))

    const intermediateTextureDirectory = path.join(temporaryDirectory, 'textures')
    fs.mkdirSync(intermediateTextureDirectory, { recursive: true })
    for (const [name, sourcePath] of texturePaths) {
      fs.copyFileSync(sourcePath, path.join(intermediateTextureDirectory, name))
    }

    const [core, extensions, functions, meshoptimizer, sharpModule] = await Promise.all([
      import('@gltf-transform/core'),
      import('@gltf-transform/extensions'),
      import('@gltf-transform/functions'),
      import('meshoptimizer'),
      import('sharp'),
    ])
    const encoder = meshoptimizer.MeshoptEncoder
    await encoder.ready

    const io = new core.NodeIO()
      .registerExtensions([
        ...extensions.KHRONOS_EXTENSIONS,
        extensions.EXTMeshoptCompression,
        extensions.EXTTextureWebP,
      ])
      .registerDependencies({ 'meshopt.encoder': encoder })
    const document = await io.read(intermediatePath)
    await document.transform(
      functions.dedup(),
      functions.weld(),
      functions.prune(),
      functions.textureCompress({
        encoder: sharpModule.default,
        targetFormat: 'webp',
        resize: [2048, 2048],
      }),
      functions.meshopt({ encoder, level: 'high' }),
    )
    await io.write(outputPath, document)

    const inputBytes =
      fs.statSync(modelPath).size +
      [...texturePaths.values()].reduce((total, filePath) => total + fs.statSync(filePath).size, 0)
    const outputBytes = fs.statSync(outputPath).size
    const reduction = Math.round((1 - outputBytes / inputBytes) * 100)
    console.log(
      `Roadster model: ${inputBytes.toLocaleString()} bytes -> ${outputBytes.toLocaleString()} bytes (${reduction}% smaller).`,
    )
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true })
  }
}

optimizeRoadster().catch((error) => {
  console.error('Roadster optimization failed.', error)
  process.exitCode = 1
})

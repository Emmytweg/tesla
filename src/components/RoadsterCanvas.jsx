import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const MODEL_URL = `${import.meta.env.BASE_URL}models/tesla-roadster-2020.fbx`
const ARRIVAL_SECONDS = 7.4
const START_Z = -42
const PARK_Z = 0
const BRAKING_START = 0.54
const STEERING_START = 0.5
function prepareMaterials(root, paintColor, paintMaterials) {
  root.traverse((child) => {
    if (!child.isMesh) return

    child.castShadow = true
    child.receiveShadow = true
    const replacePaint = (source) => {
      if (!source?.name?.toLowerCase().includes('car main paint')) return source

      const paint = new THREE.MeshPhysicalMaterial({
        color: paintColor,
        roughness: 0.24,
        metalness: 0.76,
        clearcoat: 0.9,
        clearcoatRoughness: 0.16,
        normalMap: source.normalMap || null,
        normalScale: source.normalScale || new THREE.Vector2(1, 1),
        side: source.side,
      })
      paint.name = source.name
      paintMaterials.push(paint)
      source.dispose()
      return paint
    }

    const tailLightMesh = /tail[_\s.-]*lights?/i.test(child.name)
    const headlightMesh = /headlights?/i.test(child.name)
    const replaceMaterial = (source) => {
      if (!source) return source
      const sourceName = source?.name || ''
      if (tailLightMesh || headlightMesh || /headlights?|tail[_\s.-]*lights?/i.test(sourceName)) {
        const tailLight = tailLightMesh || /tail[_\s.-]*lights?/i.test(sourceName)
        const light = new THREE.MeshStandardMaterial({
          color: tailLight ? '#781021' : '#eef4ff',
          emissive: tailLight ? '#f00d32' : '#e5f1ff',
          emissiveIntensity: tailLight ? 1.8 : 2.3,
          roughness: 0.22,
          metalness: 0.04,
          side: source.side,
        })
        light.name = source.name
        source.dispose()
        return light
      }

      return replacePaint(source)
    }

    child.material = Array.isArray(child.material)
      ? child.material.map(replaceMaterial)
      : replaceMaterial(child.material)
  })
}

function disposeModel(root) {
  const geometries = new Set()
  const materials = new Set()
  const textures = new Set()

  root.traverse((child) => {
    if (child.geometry) geometries.add(child.geometry)
    const meshMaterials = Array.isArray(child.material) ? child.material : [child.material]
    meshMaterials.forEach((material) => {
      if (!material) return
      materials.add(material)
      Object.values(material).forEach((value) => {
        if (value?.isTexture) textures.add(value)
      })
    })
  })

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  textures.forEach((texture) => texture.dispose())
}

function RoadsterAsset({ onLoaded, onError, wheelPivots, paintColor }) {
  const [model, setModel] = useState(null)
  const rootRef = useRef(null)
  const paintMaterials = useRef([])
  const latestPaintColor = useRef(paintColor)
  const callbacks = useRef({ onLoaded, onError })

  useEffect(() => {
    callbacks.current = { onLoaded, onError }
  }, [onError, onLoaded])

  useEffect(() => {
    latestPaintColor.current = paintColor
    paintMaterials.current.forEach((material) => material.color.set(paintColor))
  }, [paintColor])

  useEffect(() => {
    let disposed = false
    const manager = new THREE.LoadingManager()
    const textureRoot = new URL(
      `${import.meta.env.BASE_URL}models/textures/`,
      window.location.href,
    ).href

    manager.setURLModifier((url) => {
      if (url.startsWith('data:') || url.startsWith('blob:')) return url
      const fileName = decodeURIComponent(url.replace(/\\/g, '/').split('/').pop() || '')
      if (fileName.toLowerCase().endsWith('.fbx')) return url
      return `${textureRoot}${encodeURIComponent(fileName)}`
    })
    manager.onError = (url) => console.error(`Roadster asset request failed: ${url}`)

    const loader = new FBXLoader(manager)
    loader.load(
      MODEL_URL,
      (root) => {
        if (disposed) {
          disposeModel(root)
          return
        }

        const bounds = new THREE.Box3().setFromObject(root)
        const size = bounds.getSize(new THREE.Vector3())
        root.scale.multiplyScalar(7.2 / Math.max(size.x, size.y, size.z))
        root.updateMatrixWorld(true)
        root.position.sub(new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3()))
        root.updateMatrixWorld(true)
        paintMaterials.current = []
        prepareMaterials(root, latestPaintColor.current, paintMaterials.current)

        wheelPivots.current = []
        root.traverse((node) => {
          const isWheel = /wheel/i.test(node.name)
          const parentIsWheel = /wheel/i.test(node.parent?.name || '')
          if (isWheel && !parentIsWheel) wheelPivots.current.push(node)
        })

        rootRef.current = root
        setModel(root)
        callbacks.current.onLoaded()
      },
      undefined,
      (error) => {
        if (!disposed) {
          console.error('Roadster FBX failed to load.', error)
          callbacks.current.onError(
            'The Roadster model could not be loaded. The rest of the experience remains available.',
          )
        }
      },
    )

    return () => {
      disposed = true
      wheelPivots.current = []
      paintMaterials.current = []
      if (rootRef.current) disposeModel(rootRef.current)
    }
  }, [wheelPivots])

  if (!model) return null
  return <primitive object={model} dispose={null} />
}

function RoadMark({ position, size, color = '#3b3f46', opacity = 0.62 }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function roadProfile(mobile) {
  return mobile
    ? {
        halfWidth: 6.2,
        laneLines: [-3, -1, 1],
        shoulderLine: 3.2,
        driveX: 2.1,
        parkX: 4.65,
        bayOuter: 6,
      }
    : {
        halfWidth: 9.6,
        laneLines: [-6, -2, 2],
        shoulderLine: 6.1,
        driveX: 4.1,
        parkX: 7.7,
        bayOuter: 9.3,
      }
}

function ParkingGuides({ inner, outer }) {
  const lights = useRef([])
  const positions = [
    [inner, -4.6],
    [outer, -4.6],
    [inner, 4.6],
    [outer, 4.6],
  ]

  useFrame(({ clock }) => {
    const pulse = 0.2 + ((Math.sin(clock.elapsedTime * 2.8) + 1) / 2) * 0.65
    lights.current.forEach((light) => {
      if (light?.material) light.material.emissiveIntensity = pulse
    })
  })

  return positions.map(([x, z], index) => (
    <mesh key={`${x}-${z}`} ref={(node) => { lights.current[index] = node }} position={[x, -0.91, z]}>
      <boxGeometry args={[0.1, 0.025, 0.1]} />
      <meshStandardMaterial
        color="#59101d"
        emissive="#d11637"
        emissiveIntensity={0.35}
        toneMapped={false}
      />
    </mesh>
  ))
}

function Roadway({ profile }) {
  const dashes = Array.from({ length: 22 }, (_, index) => -94 + index * 4.8)
  const bayInner = profile.shoulderLine + (profile.bayOuter - profile.shoulderLine) * 0.08
  const bayCenter = (bayInner + profile.bayOuter) / 2
  const roadBack = -40

  return (
    <>
      <group position={[0, -0.94, roadBack]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[profile.halfWidth * 2, 110]} />
          <meshStandardMaterial
            color="#080a0e"
            metalness={0.04}
            roughness={0.96}
            envMapIntensity={0.025}
          />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`barrier-${side}`}
            position={[side * (profile.halfWidth - 0.1), 0.25, 0]}
          >
            <boxGeometry args={[0.12, 0.48, 110]} />
            <meshStandardMaterial color="#15191f" metalness={0.48} roughness={0.58} />
          </mesh>
        ))}

        <RoadMark
          position={[-profile.halfWidth + 0.35, 0.01, 0]}
          size={[0.06, 110]}
          opacity={0.55}
        />
        <RoadMark
          position={[profile.halfWidth - 0.35, 0.01, 0]}
          size={[0.06, 110]}
          opacity={0.55}
        />
        {profile.laneLines.map((x) =>
          dashes.map((z) => (
            <RoadMark
              key={`${x}-${z}`}
              position={[x, 0.012, z - roadBack]}
              size={[0.065, 2.5]}
              opacity={0.52}
            />
          )),
        )}

        <RoadMark
          position={[profile.shoulderLine, 0.014, -roadBack]}
          size={[0.08, 110]}
          opacity={0.78}
        />
        <RoadMark
          position={[profile.bayOuter, 0.014, -roadBack]}
          size={[0.06, 110]}
          opacity={0.56}
        />
        <RoadMark position={[bayCenter, 0.016, 35.2]} size={[profile.bayOuter - bayInner, 0.07]} opacity={0.68} />
        <RoadMark position={[bayCenter, 0.016, 44.8]} size={[profile.bayOuter - bayInner, 0.07]} opacity={0.78} />
        <RoadMark position={[bayInner, 0.016, 40]} size={[0.065, 9.6]} opacity={0.7} />
        <RoadMark position={[profile.bayOuter, 0.016, 40]} size={[0.065, 9.6]} opacity={0.7} />
      </group>
      <ParkingGuides inner={bayInner} outer={profile.bayOuter} />
    </>
  )
}

function HeadlightPair() {
  const leftTarget = useMemo(() => new THREE.Object3D(), [])
  const rightTarget = useMemo(() => new THREE.Object3D(), [])

  return (
    <>
      <spotLight
        position={[-0.72, 0.12, 3.18]}
        target={leftTarget}
        color="#eaf2ff"
        intensity={22}
        distance={44}
        angle={0.26}
        penumbra={0.72}
        decay={2}
      />
      <primitive object={leftTarget} position={[-0.72, -0.18, 24]} />
      <spotLight
        position={[0.72, 0.12, 3.18]}
        target={rightTarget}
        color="#eaf2ff"
        intensity={22}
        distance={44}
        angle={0.27}
        penumbra={0.72}
        decay={2}
      />
      <primitive object={rightTarget} position={[0.72, -0.18, 24]} />
      <pointLight position={[-0.72, 0.12, 3.2]} color="#eaf2ff" intensity={1.2} distance={5} />
      <pointLight position={[0.72, 0.12, 3.2]} color="#eaf2ff" intensity={1.2} distance={5} />
      <pointLight position={[0, 0.18, -3.1]} color="#d41435" intensity={0.65} distance={4} />
    </>
  )
}

function StudioLighting() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl)
    const environment = new RoomEnvironment()
    const target = generator.fromScene(environment, 0.04)
    // oxlint-disable-next-line react/immutability -- R3F owns the scene; this generated environment is attached imperatively.
    scene.environment = target.texture
    // R3F owns the scene; this generated environment is attached and disposed imperatively.
    // oxlint-disable-next-line react/immutability
    scene.environmentIntensity = 0.12

    return () => {
      scene.environment = null
      scene.environmentIntensity = 1
      target.dispose()
      generator.dispose()
      environment.dispose()
    }
  }, [gl, scene])

  return (
    <>
      <ambientLight intensity={0.25} color="#cbd2df" />
      <hemisphereLight args={['#9aa7bf', '#08090b', 0.24]} />
      <spotLight
        position={[3.5, 7, 5]}
        angle={0.58}
        penumbra={0.75}
        intensity={11}
        color="#f0f3ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <spotLight
        position={[-5, 3, -3]}
        angle={0.68}
        penumbra={0.85}
        intensity={8}
        color="#9d1830"
      />
      <pointLight position={[5, 1.5, -4]} intensity={3} color="#f5f7ff" />
      <pointLight position={[-4, 2.5, 4]} intensity={2} color="#b4c0d7" />
    </>
  )
}

function StudioScene({
  introPlaying,
  introComplete,
  sequenceKey,
  resetSignal,
  paintColor,
  visionOpen,
  onLoaded,
  onError,
}) {
  const vehicle = useRef(null)
  const wheelPivots = useRef([])
  const elapsed = useRef(0)
  const previousZ = useRef(START_Z)
  const targetRotation = useRef(0.28)
  const cameraAimY = useRef(-0.08)
  const pointerStartX = useRef(null)
  const previousSequence = useRef(sequenceKey)
  const { camera, pointer, viewport } = useThree()
  const mobile = viewport.width < 6
  const profile = roadProfile(mobile)
  const vehicleScale = mobile ? 0.72 : 0.9

  useEffect(() => {
    if (sequenceKey !== previousSequence.current || introPlaying) {
      elapsed.current = 0
      previousZ.current = START_Z
      previousSequence.current = sequenceKey
    }
    if (introComplete) {
      elapsed.current = ARRIVAL_SECONDS
      previousZ.current = PARK_Z
    }
  }, [introComplete, introPlaying, sequenceKey])

  useEffect(() => {
    targetRotation.current = 0.28
  }, [resetSignal])

  useFrame((_, delta) => {
    if (introPlaying) elapsed.current = Math.min(ARRIVAL_SECONDS, elapsed.current + delta)
    const progress = introComplete
      ? 1
      : introPlaying
        ? Math.min(1, elapsed.current / ARRIVAL_SECONDS)
        : 0
    const brakingProgress = THREE.MathUtils.clamp(
      (progress - BRAKING_START) / (1 - BRAKING_START),
      0,
      1,
    )
    const travel =
      progress < BRAKING_START
        ? BRAKING_START * Math.pow(progress / BRAKING_START, 2)
        : BRAKING_START +
          (1 - BRAKING_START) * (2 * brakingProgress - brakingProgress * brakingProgress)
    const steering = THREE.MathUtils.clamp(
      (progress - STEERING_START) / (1 - STEERING_START),
      0,
      1,
    )
    const steeringEase = steering * steering * (3 - 2 * steering)
    const z = START_Z + (PARK_Z - START_Z) * travel
    const x = THREE.MathUtils.lerp(profile.driveX, profile.parkX, steeringEase)

    if (vehicle.current) {
      vehicle.current.position.x = x
      vehicle.current.position.y = mobile ? 0.05 : 0
      vehicle.current.position.z = z
      vehicle.current.rotation.y = THREE.MathUtils.damp(
        vehicle.current.rotation.y,
        targetRotation.current + Math.sin(steering * Math.PI) * 0.15,
        3.5,
        delta,
      )
      vehicle.current.scale.setScalar(vehicleScale)
    }

    const distance = z - previousZ.current
    if (distance > 0) {
      wheelPivots.current.forEach((wheel) => {
        wheel.rotation.x += distance / 0.48
      })
    }
    previousZ.current = z

    const cameraX = (vehicle.current?.position.x || 0) * (mobile ? 0.84 : 0.67) + pointer.x * 0.24
    const cameraY = 2.35 + pointer.y * 0.16
    // oxlint-disable-next-line react/immutability -- Camera parallax belongs in the R3F frame loop.
    camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraX, 2.2, delta)
    // oxlint-disable-next-line react/immutability -- Camera parallax belongs in the R3F frame loop.
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraY, 2.2, delta)
    const cameraTargetX = mobile
      ? vehicle.current?.position.x || 0
      : camera.position.x * 0.74 + (vehicle.current?.position.x || 0) * 0.26
    const targetAimY = mobile && visionOpen ? -1.8 : -0.08
    cameraAimY.current = THREE.MathUtils.damp(cameraAimY.current, targetAimY, 3.2, delta)
    camera.lookAt(cameraTargetX, cameraAimY.current, -1.5)
  })

  const handlePointerDown = (event) => {
    pointerStartX.current = event.clientX
    event.stopPropagation()
    event.target.setPointerCapture?.(event.pointerId)
  }

  const handlePointerMove = (event) => {
    if (pointerStartX.current === null) return
    targetRotation.current += (event.clientX - pointerStartX.current) * 0.008
    pointerStartX.current = event.clientX
    event.stopPropagation()
  }

  const stopDrag = (event) => {
    pointerStartX.current = null
    event.stopPropagation()
  }

  return (
    <>
      <StudioLighting />
      <Roadway profile={profile} />

      <group
        ref={vehicle}
        position={[profile.driveX, mobile ? 0.05 : 0, START_Z]}
        scale={vehicleScale}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
      >
        <RoadsterAsset
          onLoaded={onLoaded}
          onError={onError}
          wheelPivots={wheelPivots}
          paintColor={paintColor}
        />
        <HeadlightPair />
      </group>
    </>
  )
}

function RoadsterCanvas(props) {
  return (
    <div className="roadster-canvas-shell" aria-label="Interactive 3D Tesla Roadster scene">
      <Canvas
        camera={{ position: [0, 2.35, 12], fov: 36, near: 0.1, far: 120 }}
        dpr={[1, 1.3]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        shadows
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.shadowMap.type = THREE.PCFShadowMap
        }}
        fallback={
          <div className="webgl-fallback" role="status">
            WebGL is unavailable in this browser. The concept remains available without the 3D scene.
          </div>
        }
      >
        <StudioScene {...props} />
      </Canvas>
    </div>
  )
}

export default RoadsterCanvas

import * as T from 'three'

// The same skinned vertices and camera as the portrait, without painted
// detail, lighting or a colour transform. Store linear eye distance in
// RGB and a mesh number in alpha. Alpha zero belongs to the background.
function capture(gl, scene, c, w, h) {
  const pixels = new Uint8Array(w * h * 4)
  const previous = gl.getRenderTarget(), face = gl.getActiveCubeFace(), level = gl.getActiveMipmapLevel()
  const clear = gl.getClearColor(new T.Color()), alpha = gl.getClearAlpha(), auto = gl.autoClear
  const background = scene.background, override = scene.overrideMaterial
  const ids = new Map()
  const target = new T.WebGLRenderTarget(w, h, { samples: 0, colorSpace: T.NoColorSpace })
  const mat = new T.ShaderMaterial({
    uniforms: { limit: { value: c.far }, part: { value: 1 } },
    blending: T.NoBlending, toneMapped: false,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying float eye;
      void main() {
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        eye = -mvPosition.z;
      }`,
    fragmentShader: `
      varying float eye;
      uniform float limit, part;
      void main() {
        float d = floor(clamp(eye / limit, 0., 1.) * 16777215.);
        vec3 digits = mod(floor(d / vec3(65536., 256., 1.)), 256.);
        gl_FragColor = vec4(digits, part) / 255.;
      }`
  })
  try {
    mat.onBeforeRender = (renderer, world, camera, geometry, mesh, group) => {
      if (!ids.has(mesh)) ids.set(mesh, 1 + ids.size % 255)
      mat.uniforms.part.value = ids.get(mesh)
      mat.uniformsNeedUpdate = true
      const source = group && Array.isArray(mesh.material) ? mesh.material[group.materialIndex] : mesh.material
      mat.side = source.side
    }
    scene.background = null
    scene.overrideMaterial = mat
    gl.autoClear = false
    gl.setRenderTarget(target)
    gl.setClearColor(0, 0)
    gl.clear(true, true, false)
    gl.render(scene, c)
    gl.readRenderTargetPixels(target, 0, 0, w, h, pixels)
  } finally {
    scene.overrideMaterial = override
    scene.background = background
    gl.autoClear = auto
    gl.setClearColor(clear, alpha)
    gl.setRenderTarget(previous, face, level)
    target.dispose()
    mat.dispose()
  }
  return pixels
}

const mask = 0xffffff
// A mesh boundary or a sharp step in depth. Compare slopes on either side
// so a smooth slanted surface does not turn into a broad dark stripe.
function line(center, a, b, threshold) {
  if ((a >>> 24) !== (center >>> 24) || (b >>> 24) !== (center >>> 24)) return true
  return Math.abs((center & mask) * 2 - (a & mask) - (b & mask)) > threshold
}

export function guideMap({ gl, scene, c, w, h, mode }) {
  if (mode !== 'depth' && mode !== 'edge') throw new RangeError('mode')
  const depth = mode === 'depth', raw = capture(gl, scene, c, w, h)
  // Reuse the readback buffer. Explicit packing works on either byte order.
  const samples = new Uint32Array(raw.buffer)
  let near = Infinity, far = -Infinity
  for (let i = 0, j = 0; i < samples.length; i++, j += 4) {
    const z = (raw[j] << 16) | (raw[j + 1] << 8) | raw[j + 2], part = raw[j + 3]
    samples[i] = part ? (part << 24) | z : 0
    if (part) { near = Math.min(near, z); far = Math.max(far, z) }
  }
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), dst = image.data
  const range = Math.max(1, far - near), pixel = 2 / (h * c.projectionMatrix.elements[5])
  for (let y = 0; y < h; y++) {
    let j = (h - 1 - y) * w * 4
    for (let x = 0, i = y * w; x < w; x++, i++, j += 4) {
      const sample = samples[i], z = sample & mask
      let tone
      if (depth) {
        // Reserve pure black for the background, even on the furthest tip.
        tone = sample ? 255 - 254 * (z - near) / range : 0
      } else {
        const step = Math.max(2, 4 * pixel * (c.isPerspectiveCamera ? z : mask / c.far))
        const edge = line(sample, x ? samples[i - 1] : 0, x + 1 < w ? samples[i + 1] : 0, step) ||
          line(sample, y ? samples[i - w] : 0, y + 1 < h ? samples[i + w] : 0, step)
        tone = edge ? 0 : 255
      }
      dst[j] = dst[j + 1] = dst[j + 2] = tone
      dst[j + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

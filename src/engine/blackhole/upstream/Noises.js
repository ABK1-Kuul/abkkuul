// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import noisesVertex from './shaders/noises/vertex'
import noisesFragment from './shaders/noises/fragment'

/**
 * Renders four octaves of periodic perlin noise into a float render target,
 * baked once at startup and reused by the disc and the jets.
 */
export default class Noises
{
    constructor(experience)
    {
        this.experience = experience

        this.scene = new THREE.Scene()
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
        this.camera.position.set(0, 0, 5)
        this.scene.add(this.camera)

        this.plane = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 2),
            new THREE.ShaderMaterial({
                vertexShader: noisesVertex,
                fragmentShader: noisesFragment
            })
        )
        this.scene.add(this.plane)

        this.renderTarget = new THREE.WebGLRenderTarget(
            256,
            256,
            {
                generateMipmaps: false,
                // CHANGED from upstream: the host may ask for half-float when
                // the GPU cannot filter 32-bit float textures
                type: experience.noiseTextureType ?? THREE.FloatType,
                wrapS: THREE.RepeatWrapping,
                wrapT: THREE.RepeatWrapping
            }
        )

        const renderer = this.experience.renderer
        renderer.setRenderTarget(this.renderTarget)
        renderer.render(this.scene, this.camera)
        renderer.setRenderTarget(null)

        this.texture = this.renderTarget.texture
    }
}

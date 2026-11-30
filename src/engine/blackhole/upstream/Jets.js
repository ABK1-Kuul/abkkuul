// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import jetVertex from './shaders/jet/vertex'
import jetFragment from './shaders/jet/fragment'

const _cameraDirection = new THREE.Vector3()

/**
 * Relativistic polar jets - collimated plasma launched along the spin axis,
 * rendered as two open cones of scrolling noise with a slow precession.
 */
export default class Jets
{
    constructor(experience)
    {
        this.experience = experience

        this.group = new THREE.Group()
        this.experience.scene.add(this.group)

        this.length = 11
        this.material = new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexShader: jetVertex,
            fragmentShader: jetFragment,
            uniforms: {
                uTime: { value: 0 },
                uNoisesTexture: { value: experience.noises.texture },
                uIntensity: { value: experience.params.jetIntensity }
            }

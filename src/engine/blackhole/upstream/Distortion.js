// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import distortionHoleVertex from './shaders/distortionHole/vertex'
import distortionHoleFragment from './shaders/distortionHole/fragment'
import distortionDiscVertex from './shaders/distortionDisc/vertex'
import distortionDiscFragment from './shaders/distortionDisc/fragment'

const _cameraDirection = new THREE.Vector3()

/**
 * Screen-space gravitational lensing mask. A camera-facing plane around the
 * hole and a plane lying in the disc encode a deflection-strength field that
 * the composition pass uses to bend the background toward the singularity,
 * approximating Schwarzschild light deflection (stronger for rays passing
 * closer to the photon sphere).
 */
export default class Distortion
{
    constructor(experience)
    {
        this.experience = experience

        this.scene = new THREE.Scene()

        // Spherically symmetric deflection around the hole
        this.hole = new THREE.Mesh(
            new THREE.PlaneGeometry(4, 4),
            new THREE.ShaderMaterial({
                vertexShader: distortionHoleVertex,
                fragmentShader: distortionHoleFragment
            })
        )
        this.scene.add(this.hole)


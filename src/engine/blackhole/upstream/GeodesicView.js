// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import geodesicVertex from './shaders/geodesic/vertex'
import geodesicFragment from './shaders/geodesic/fragment'

/**
 * Photo mode: a fullscreen quad whose fragment shader integrates real
 * Schwarzschild null geodesics backwards from the camera. It replaces the
 * raster scene + screen-space lensing when enabled; bloom and the film
 * pass still run on top, and supersampled screenshots capture it too.
 */
export default class GeodesicView
{
    constructor(experience)
    {
        this.experience = experience
        const physics = experience.physics

        this.scene = new THREE.Scene()
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
        this.camera.position.set(0, 0, 5)
        this.scene.add(this.camera)

        this.material = new THREE.ShaderMaterial({
            vertexShader: geodesicVertex,
            fragmentShader: geodesicFragment,
            uniforms: {
                uTime: { value: 0 },
                uCameraPosition: { value: new THREE.Vector3() },
                uCameraBasis: { value: new THREE.Matrix3() },
                uTanHalfFov: { value: 1 },
                uAspect: { value: 1 },
                uRs: { value: physics.schwarzschildRadius },
                uSpinA: { value: 0 },
                uInnerRadius: { value: physics.iscoRadius },
                uOuterRadius: { value: physics.discOuterRadius },
                uEscapeRadius: { value: 45 },
                uGradientTexture: { value: experience.disc.gradient.texture },
                uNoisesTexture: { value: experience.noises.texture },

// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import debrisVertex from './shaders/tdeDebris/vertex'
import debrisFragment from './shaders/tdeDebris/fragment'

const _stretchDirection = new THREE.Vector3()
const _xAxis = new THREE.Vector3(1, 0, 0)

/**
 * Tidal disruption event. A star falls in on a parabolic orbit; when it
 * crosses the tidal radius it is torn into a debris cloud whose particles
 * are integrated with real (Newtonian) gravity: roughly half gain energy
 * and escape, the rest rain back, circularize into the disc plane and are
 * swallowed - each absorbed particle feeding an accretion flare that
 * brightens the disc, the jets and the bloom before decaying away.
 *
 * Gravity for the event uses a cinematic GM (stronger than the disc's
 * geometric value) so the whole arc plays out in ~half a minute.
 */
export default class TidalDisruption
{
    constructor(experience)
    {
        this.experience = experience

        this.GM = 2.5
        this.spawnRadius = 8
        this.periapsis = 2.0
        this.tidalRadius = 3.4
        this.absorbRadius = experience.physics.shadowRadius * 1.05
        this.escapeRadius = 90
        this.count = 4500

        this.flare = 0
        this.active = false
        this.starAlive = false
        this.birthTime = 0

        // The doomed star: a plain bright sphere - the bloom pass gives it
        // its glow, tidal stretching gives it its death
        this.star = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 16, 16),
            new THREE.MeshBasicMaterial({ color: '#fff6e5' })
        )
        this.star.visible = false
        this.experience.scene.add(this.star)

        this.starPosition = new THREE.Vector3()
        this.starVelocity = new THREE.Vector3()

        // Debris cloud
        this.positions = new Float32Array(this.count * 3)
        this.velocities = new Float32Array(this.count * 3)
        this.alive = new Uint8Array(this.count)

        const seeds = new Float32Array(this.count)
        for(let i = 0; i < this.count; i++)
        {
            seeds[i] = Math.random()
            this.positions[i * 3 + 1] = 99999
        }

        this.geometry = new THREE.BufferGeometry()
        // BufferAttribute (not Float32BufferAttribute) wraps the array
        // without copying, so the physics loop writes straight into what
        // the GPU uploads
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
        this.geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))

        this.material = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexShader: debrisVertex,
            fragmentShader: debrisFragment,
            uniforms: {
                uTime: { value: 0 },
                uBirth: { value: 0 }
            }
        })

        this.points = new THREE.Points(this.geometry, this.material)
        this.points.frustumCulled = false
        this.points.visible = false
        this.experience.scene.add(this.points)
    }

    /**
     * Send a star in. Restarts the event if one is already running.
     */
    trigger()
    {
        const azimuth = Math.random() * Math.PI * 2
        const inclination = (0.55 + Math.random() * 0.3) * (Math.random() < 0.5 ? -1 : 1)

        const direction = new THREE.Vector3(
            Math.cos(inclination) * Math.cos(azimuth),
            Math.sin(inclination),
            Math.cos(inclination) * Math.sin(azimuth)
        )
        this.starPosition.copy(direction).multiplyScalar(this.spawnRadius)

        // Parabolic orbit with angular momentum chosen for the periapsis:
        // v = sqrt(2GM/r), L = sqrt(2 GM rp), prograde with the disc
        const speed = Math.sqrt(2 * this.GM / this.spawnRadius)
        const tangentialSpeed = Math.sqrt(2 * this.GM * this.periapsis) / this.spawnRadius
        const radialSpeed = -Math.sqrt(Math.max(0, speed * speed - tangentialSpeed * tangentialSpeed))

        const radial = this.starPosition.clone().normalize()
        const tangential = new THREE.Vector3(radial.z, 0, -radial.x).normalize()

        this.starVelocity
            .copy(radial).multiplyScalar(radialSpeed)
            .addScaledVector(tangential, tangentialSpeed)

        // Reset any previous debris
        for(let i = 0; i < this.count; i++)
        {
            this.alive[i] = 0
            this.positions[i * 3 + 0] = 0
            this.positions[i * 3 + 1] = 99999
            this.positions[i * 3 + 2] = 0
        }
        this.geometry.attributes.position.needsUpdate = true
        this.points.visible = false

        this.active = true
        this.starAlive = true
        this.star.visible = true
        this.star.scale.set(1, 1, 1)
    }

    /**
     * Spaghettification: the star becomes a debris cloud spread along its
     * velocity, with an energy spread that leaves about half of it bound
     */
    disrupt(time)
    {
        this.starAlive = false
        this.star.visible = false
        this.birthTime = time
        this.material.uniforms.uBirth.value = time
        this.points.visible = true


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


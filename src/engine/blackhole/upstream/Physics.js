// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
/**
 * Physical model of a Schwarzschild black hole.
 *
 * The scene is built in geometric units where the Schwarzschild radius
 * rs = 0.5 world units. Everything scale-dependent (shadow, photon sphere,
 * ISCO, lensing, orbital velocities) is derived from it, so the rendered
 * proportions stay physically consistent:
 *
 *   photon sphere      r_ph  = 1.5 rs
 *   shadow radius      r_sh  = sqrt(27)/2 rs ~ 2.598 rs
 *   ISCO (disc inner)  r_isco = 3 rs
 *
 * The mass slider does not rescale the scene (Schwarzschild geometry is
 * scale free) - it drives the real-unit readouts in the HUD.
 */

const G = 6.674e-11
const C = 299792458
const SOLAR_MASS = 1.989e30

export default class Physics
{
    constructor(params)
    {
        this.params = params

        // Geometric units (world space)
        this.schwarzschildRadius = 0.5
        this.photonSphereRadius = 1.5 * this.schwarzschildRadius
        this.discOuterRadius = 12 * this.schwarzschildRadius
    }

    /**
     * Prograde ISCO for a Kerr hole of spin a (Bardeen-Press-Teukolsky):
     * 6M at a = 0, shrinking toward M as a -> 1, in units M = rs / 2.
     * The disc inner edge follows it.
     */
    get iscoRadius()
    {
        const a = this.params.spin
        const M = this.schwarzschildRadius / 2
        const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
        const z2 = Math.sqrt(3 * a * a + z1 * z1)
        return M * (3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)))
    }

    /**
     * Inner edge of the raster disc mesh. Physically the ISCO, but clamped
     * to stay just outside the shadow sphere: at high spin the ISCO moves
     * inside the apparent shadow, and a flat mesh slicing through the
     * opaque sphere z-fights along the intersection circle. The geodesic
     * marcher keeps the true ISCO - it handles the geometry for real.
     */
    get discInnerRadius()
    {
        return Math.max(this.iscoRadius, this.shadowRadius * 1.05)
    }

// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import * as THREE from 'three'
import starsVertex from './shaders/stars/vertex'
import starsFragment from './shaders/stars/fragment'

/**
 * Celestial sphere of 12000 stars. Colors follow a blackbody temperature
 * distribution (2500K red dwarfs up to 25000K blue giants) instead of
 * arbitrary hues, and each star twinkles with its own phase.
 */
export default class Stars
{
    constructor(experience)
    {
        this.experience = experience
        this.count = 12000

        const positionsArray = new Float32Array(this.count * 3)
        const sizesArray = new Float32Array(this.count)
        const colorsArray = new Float32Array(this.count * 3)
        const twinklesArray = new Float32Array(this.count)

        for(let i = 0; i < this.count; i++)
        {
            const i3 = i * 3

            // Uniform distribution on the sphere
            const theta = 2 * Math.PI * Math.random()
            const phi = Math.acos(2 * Math.random() - 1.0)

            positionsArray[i3 + 0] = Math.cos(theta) * Math.sin(phi) * 400
            positionsArray[i3 + 1] = Math.sin(theta) * Math.sin(phi) * 400
            positionsArray[i3 + 2] = Math.cos(phi) * 400

            // Power-law sizes: many faint stars, few bright ones
            sizesArray[i] = 0.5 + Math.pow(Math.random(), 3.0) * 30

            // Blackbody temperature, weighted toward cool stars like a real
            // stellar population
            const temperature = 2500 + Math.pow(Math.random(), 2.5) * 22500
            const color = Stars.blackbodyColor(temperature)

            colorsArray[i3 + 0] = color.r
            colorsArray[i3 + 1] = color.g
            colorsArray[i3 + 2] = color.b

            twinklesArray[i] = Math.random() * Math.PI * 2
        }


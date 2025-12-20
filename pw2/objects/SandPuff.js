import * as THREE from 'three';

class SandPuff extends THREE.Object3D {
    constructor({
        particleCount = 80,
        position = {x: 0, y: 0, z:0},
        velocityRange = { min: 0.8, max: 2.5 },
        particleSizeRange = { min: 0.08, max: 0.25 },
        color = 0xd4a574,
        spreadAngle = Math.PI / 3,  // Cone angle for distribution
        noiseStrength = 0.3,
        gravity = -4.8,
        lifetime = 2.0,
    } = {}) {
        super();

        this.particleCount = particleCount;
        this.position = position;

        this.velocityRange = velocityRange;
        this.particleSizeRange = particleSizeRange;

        this.color = color;
        this.spreadAngle = spreadAngle;
        this.noiseStrength = noiseStrength;

        this.gravity = gravity;
        this.lifetime = lifetime;
        this.time = 0;
        this.isAlive = true;

        this.particles = [];

        this.createMaterial();
        this.createParticles();
    }


    createMaterial() {
        const textureLoader = new THREE.TextureLoader();
        const texture = textureLoader.load('textures/particle.png');
    
        this.materials = {
            size: 0.15,
            map: texture,
            transparent: true,
            opacity: 1.0,
            color: this.color,
            blending: THREE.NormalBlending,
            depthWrite: false,
            depthTest: true,
            sizeAttenuation: true
        };
    }


    createParticles() {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);

        for (let i = 0; i < this.particleCount; i++) {
            // Start all particles at the click position
            positions[i * 3] = 0;
            positions[i * 3 + 1] = 0;
            positions[i * 3 + 2] = 0;

            const size = sizeRange.min + Math.random() * (sizeRange.max - sizeRange.min);
            sizes[i] = size;

            // Generate velocity
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * spreadAngle;

            const phiNoise = phi + (Math.random() - 0.5) * this.noiseStrength;
            const thetaNoise = theta + (Math.random() - 0.5) * this.noiseStrength;

            const speed = velocityRange.min + Math.random() * (velocityRange.max - velocityRange.min);
            const vx = speed * Math.sin(thetaNoise) * Math.cos(phiNoise);
            const vy = speed * Math.cos(thetaNoise);
            const vz = speed * Math.sin(thetaNoise) * Math.sin(phiNoise);

            this.particles.push({
                velocity: new THREE.Vector3(vx, vy, vz),
                size: size,
                initialOpacity: 0.8 + Math.random() * 0.2
            });
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        this.particleSystem = new THREE.Points(geometry, this.material);
        this.add(this.particleSystem);
    }

    update(deltaTime) {
        if (!this.isAlive) return;

        this.time += deltaTime;
        if (this.time >= this.lifetime) {
            this.isAlive = false;
            return;
        }

        const positions = this.particleSystem.geometry.attributes.position;
        const sizes = this.particleSystem.geometry.attributes.size;

        for (let i = 0; i < this.particleCount; i++) {
            const particle = this.particles[i];
            const idx = i * 3;

            let x = positions.array[idx];
            let y = positions.array[idx + 1];
            let z = positions.array[idx + 2];

            // Apply gravity
            particle.velocity.y += this.gravity * deltaTime;

            // Update position
            x += particle.velocity.x * deltaTime;
            y += particle.velocity.y * deltaTime;
            z += particle.velocity.z * deltaTime;

            // Ground collision
            const worldY = this.position.y + y;
            if (worldY <= this.groundY) {
                y = this.groundY - this.position.y;
                particle.velocity.multiplyScalar(0);
            }

            positions.array[idx] = x;
            positions.array[idx + 1] = y;
            positions.array[idx + 2] = z;

            // Fade out
            const lifeFraction = this.age / this.lifetime;
            const fadeStart = 0.5;
            
            if (lifeFraction > fadeStart) {
                const fadeFraction = (lifeFraction - fadeStart) / (1.0 - fadeStart);
                sizes.array[i] = particle.size * (1.0 - fadeFraction * 0.7);
            }
        }

        positions.needsUpdate = true;
        sizes.needsUpdate = true;

        const lifeFraction = this.age / this.lifetime;
        const fadeStart = 0.5;
        if (lifeFraction > fadeStart) {
            const fadeFraction = (lifeFraction - fadeStart) / (1.0 - fadeStart);
            this.material.opacity = 1.0 - fadeFraction;
        }
    }

    dispose() {
        if (this.particleSystem) {
            this.particleSystem.geometry.dispose();
        }
        if (this.material) {
            this.material.dispose();
        }
    }
}

export { SandPuff };
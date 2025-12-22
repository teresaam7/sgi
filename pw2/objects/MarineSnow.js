import * as THREE from 'three';

class MarineSnow extends THREE.Object3D {
    constructor({ 
        particleCount = 2000,
        center = {x: 0, y: 0, z:0},
        radius = 15,
        fallSpeedRange = { min: 0.02, max: 0.08 },
        driftSpeedRange = { min: 0.01, max: 0.02 },
        particleSizeRange = { min: 0.3, max: 1.2 }
    } = {}) {
        super();
        
        this.particleCount = particleCount;
        
        this.radius = radius;
        this.center = center;

        this.fallSpeedRange = fallSpeedRange;
        this.driftSpeedRange = driftSpeedRange;
        this.particleSizeRange = particleSizeRange;

        this.time = 0;
        this.particles = [];

        this.createMaterials();
        this.createMarineSnow();
    }


    createMaterials() {
        const textureLoader = new THREE.TextureLoader();
        const texture = textureLoader.load('textures/particle.png');

        this.materials = {
        particle: new THREE.PointsMaterial({
            size: 0.5,
            map: texture,
            transparent: true,
            opacity: 0.6,
            color: 0xaaddff,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: true,
            sizeAttenuation: true
        })
        };
    }

    
    createMarineSnow() {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);

        for (let i = 0; i < this.particleCount; i++) {
        // Random position within the semisphere
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI / 2;
        const r = Math.random() * this.radius * 0.95;
        
        const x = this.center.x + r * Math.sin(phi) * Math.cos(theta);
        const y = this.center.y + r * Math.cos(phi);
        const z = this.center.z + r * Math.sin(phi) * Math.sin(theta);

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        const size = this.particleSizeRange.min + 
                        Math.random() * (this.particleSizeRange.max - this.particleSizeRange.min);
        sizes[i] = size;


        // Store particle data
        this.particles.push({
            fallSpeed: this.fallSpeedRange.min + 
                            Math.random() * (this.fallSpeedRange.max - this.fallSpeedRange.min),
            driftSpeed: this.driftSpeedRange.min + 
                            Math.random() * (this.driftSpeedRange.max - this.driftSpeedRange.min),
            meanderOffset: Math.random() * Math.PI * 2,
            meanderRadius: Math.random() * 0.5 + 0.2
        });
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        this.particleSystem = new THREE.Points(geometry, this.materials.particle);
        this.particleSystem.renderOrder = 999;
        this.add(this.particleSystem);
    }


    update(deltaTime, submarine, bvhManager) {
        this.time += deltaTime;

        const positions = this.particleSystem.geometry.attributes.position;

        for (let i = 0; i < this.particleCount; i++) {
        const particle = this.particles[i];
        const idx = i * 3;

        let x = positions.array[idx];
        let y = positions.array[idx + 1];
        let z = positions.array[idx + 2];

        // Apply horizontal drift -> meandering
        const meanderX = Math.sin(this.time * particle.driftSpeed + particle.meanderOffset) * 
                                                    particle.meanderRadius * deltaTime * 2;
        const meanderZ = Math.cos(this.time * particle.driftSpeed + particle.meanderOffset * 1.3) * 
                                                    particle.meanderRadius * deltaTime * 2;

        x += meanderX;
        z += meanderZ;
        
        // Apply falling
        y -= particle.fallSpeed;
        
        // Check submarine collision and respawn if needed
        if (submarine && this.checkSubmarineCollision(x, y, z, submarine, bvhManager)) {
            const newPos = this.generateValidPosition(submarine, bvhManager);
            x = newPos.x;
            y = newPos.y;
            z = newPos.z;
        }
        // Check if particle is out of bounds and respawn if needed
        else if (!this.isWithinBounds(x, y, z)) {
            const newPos = this.generateValidPosition(submarine, bvhManager);
            x = newPos.x;
            y = newPos.y;
            z = newPos.z;
        }

        positions.array[idx] = x;
        positions.array[idx + 1] = y;
        positions.array[idx + 2] = z;
        }

        positions.needsUpdate = true;
    }


    // Helper functions
    generateValidPosition(submarine = null, bvhManager = null, maxAttempts = 10) {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI / 2;
            const r = Math.random() * this.radius * 0.95;
            
            const x = this.center.x + r * Math.sin(phi) * Math.cos(theta);
            const y = this.center.y + r * Math.cos(phi);
            const z = this.center.z + r * Math.sin(phi) * Math.sin(theta);

            // If no submarine, any position is valid
            if (!submarine) {
                return { x, y, z };
            }

            // Check if position is clear of submarine
            if (!this.checkSubmarineCollision(x, y, z, submarine, bvhManager)) {
                return { x, y, z };
            }
        }
        
        // Fallback: spawn at the top of the hemisphere, far from submarine
        const theta = Math.random() * Math.PI * 2;
        const r = this.radius * 0.9;
        
        return {
            x: this.center.x + r * Math.cos(theta) * 0.1,
            y: this.center.y + this.radius * 0.9, // Near top
            z: this.center.z + r * Math.sin(theta) * 0.1
        };
    }

    isWithinBounds(x, y, z) {
        const dx = x - this.center.x;
        const dy = y - this.center.y;
        const dz = z - this.center.z;
        
        // Check if below seabed
        if (y <= this.center.y) return false;
        
        // Check if within hemisphere radius
        const distSquared = dx * dx + dy * dy + dz * dz;
        return distSquared <= this.radius * this.radius;
    }


    checkSubmarineCollision(x, y, z, submarine, bvhManager) {
        const particlePos = new THREE.Vector3(x, y, z);
        
        // Try BVH acceleration first
        if (bvhManager && bvhManager.bvhEnabled) {
            const submarineData = bvhManager.entities.get(submarine.lod || submarine);
            if (!submarineData) return false;
            
            // Quick bounding sphere check
            const distToCenter = particlePos.distanceTo(submarineData.boundingSphere.center);
            if (distToCenter > submarineData.boundingSphere.radius + 0.5) return false;
            
            let hit = false;
            if (submarineData.mesh?.geometry?.boundsTree) {
                const invMat = new THREE.Matrix4().copy(submarineData.mesh.matrixWorld).invert();
                const localPos = particlePos.clone().applyMatrix4(invMat);
                
                submarineData.mesh.geometry.boundsTree.shapecast({
                    intersectsBounds: (box) => {
                        return box.distanceToPoint(localPos) < 0.01;
                    },
                    intersectsTriangle: () => {
                        hit = true;
                        return true; // Stop on first hit
                    }
                });
            } else if (submarineData.childBVHs?.length > 0) {
                for (const childData of submarineData.childBVHs) {
                    if (hit) break;
                    if (!childData.bvh) continue;
                    
                    const invMat = new THREE.Matrix4().copy(childData.worldMatrix).invert();
                    const localPos = particlePos.clone().applyMatrix4(invMat);
                    
                    childData.bvh.shapecast({
                        intersectsBounds: (box) => {
                            return box.distanceToPoint(localPos) < 0.3;
                        },
                        intersectsTriangle: () => {
                            hit = true;
                            return true;
                        }
                    });
                }
            }
            
            return hit;
        }
        
        // Fallback: simple bounding box check
        return this.checkSubmarineCollisionSimple(particlePos, submarine);
    }


    checkSubmarineCollisionSimple(particlePos, submarine) {
        const submarineObj = submarine.lod || submarine;
        
        // Create or update bounding box
        if (!this._tempBox) {
            this._tempBox = new THREE.Box3();
        }
        
        this._tempBox.setFromObject(submarineObj);
        
        
        return this._tempBox.containsPoint(particlePos);
    }


    dispose() {
        this.particleSystem.geometry.dispose();
        this.materials.particle.dispose();
    }
}

export { MarineSnow };
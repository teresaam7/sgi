import * as THREE from 'three';

class SandPuff extends THREE.Object3D {
    constructor({
        particleCount = 80,
        position = new THREE.Vector3(0, 0, 0),
        groundY = 0,
        velocityRange = { min: 0.8, max: 2.5 },
        sizeRange = { min: 0.08, max: 0.25 },
        color = 0xd4a574,
        spreadAngle = Math.PI / 3,
        noiseStrength = 0.3,
        gravity = -4.8,
        lifetime = 2.0,
    } = {}) {
        super();

        this.particleCount = particleCount;
        this.position.copy(position);
        this.groundY = groundY;

        this.velocityRange = velocityRange;
        this.sizeRange = sizeRange;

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
        const texture = textureLoader.load('textures/sand_particle.png');
    
        this.material = new THREE.PointsMaterial({
            size: 0.1,
            map: texture,
            transparent: true,
            opacity: 1.0,
            color: this.color,
            blending: THREE.NormalBlending,
            depthWrite: false,
            depthTest: true,
            sizeAttenuation: true,
            alphaTest: 0.01
        });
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

            const size = this.sizeRange.min + Math.random() * (this.sizeRange.max - this.sizeRange.min);
            sizes[i] = size;

            // Generate velocity
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * this.spreadAngle;

            const phiNoise = phi + (Math.random() - 0.5) * this.noiseStrength;
            const thetaNoise = theta + (Math.random() - 0.5) * this.noiseStrength;

            const speed = this.velocityRange.min + Math.random() * (this.velocityRange.max - this.velocityRange.min);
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
        this.particleSystem.renderOrder = 998;  // FIX 3: Add render order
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
            const lifeFraction = this.time / this.lifetime;
            const fadeStart = 0.5;
            
            if (lifeFraction > fadeStart) {
                const fadeFraction = (lifeFraction - fadeStart) / (1.0 - fadeStart);
                sizes.array[i] = particle.size * (1.0 - fadeFraction * 0.7);
            }
        }

        positions.needsUpdate = true;
        sizes.needsUpdate = true;

        // Fade material opacity
        const lifeFraction = this.time / this.lifetime;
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

class SandPuffManager extends THREE.Object3D {
    constructor({
        groundY = 0,
        camera = null,
        renderer = null,
        seabedMesh = null
    } = {}) {
        super();

        this.puffs = [];
        this.groundY = groundY;

        this.camera = camera;
        this.renderer = renderer;
        this.seabedMesh = seabedMesh;

        // For click detection
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.onMouseClick = this.onCanvasClick.bind(this);

        if (this.renderer) {
            this.connectClickHandler();
        }
    }

    setCamera(camera) {
        this.camera = camera;
    }

    setRenderer(renderer) {
        // FIX 4: Disconnect old renderer before setting new one
        if (this.renderer) {
            this.disconnectClickHandler();
        }
        this.renderer = renderer;
        if (this.renderer) {
            this.connectClickHandler();
        }
    }

    setSeabedMesh(mesh) {
        this.seabedMesh = mesh;
    }

    connectClickHandler() {
        if (this.renderer && this.renderer.domElement) {
            this.renderer.domElement.addEventListener('click', this.onMouseClick);
            console.log('SandPuffManager: Click handler connected');
        }
    }

    disconnectClickHandler() {
        if (this.renderer && this.renderer.domElement) {
            this.renderer.domElement.removeEventListener('click', this.onMouseClick);
            console.log('SandPuffManager: Click handler disconnected');
        }
    }

    onCanvasClick(event) {
        if (!this.camera || !this.renderer || !this.seabedMesh) {
            console.warn('SandPuffManager: Missing camera, renderer, or seabed mesh');
            return;
        }

        // Calculate mouse position
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        const intersects = this.raycaster.intersectObject(this.seabedMesh, true);
        if (intersects.length > 0) {
            const point = intersects[0].point;
            console.log('SandPuffManager: Clicked seabed at', point);
            this.createPuff(point);
        }
    }

    createPuff(position) {
        const puff = new SandPuff({
            particleCount: 60 + Math.floor(Math.random() * 40),
            position: position.clone(),
            groundY: this.groundY,
            velocityRange: { min: 0.8, max: 2 },
            sizeRange: { min: 0.08, max: 0.25 },
            color: 0xEAD9A8,
            spreadAngle: Math.PI / 3,
            noiseStrength: 0.3,
            gravity: -4.8,
            lifetime: 1.8 + Math.random() * 0.4
        });

        this.puffs.push(puff);
        this.add(puff);

        return puff;
    }

    update(deltaTime) {
        for (let i = this.puffs.length - 1; i >= 0; i--) {
            const puff = this.puffs[i];
            puff.update(deltaTime);

            if (!puff.isAlive) {
                this.remove(puff);
                puff.dispose();
                this.puffs.splice(i, 1);
            }
        }
    }

    dispose() {
        this.disconnectClickHandler();

        this.puffs.forEach(puff => {
            this.remove(puff);
            puff.dispose();
        });
        this.puffs = [];
    }
}

export { SandPuff, SandPuffManager };
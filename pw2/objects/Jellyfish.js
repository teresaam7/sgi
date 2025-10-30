import * as THREE from 'three';
export const JellyfishSpecies = {
    BOX_JELLY: {
        name: 'Box Jellyfish',
        bellRadius: 0.25,
        bellHeight: 0.3,
        tentacleCount: 7,
        tentacleLength: 1.2,
        color: 0x00eaff,
        glowColor: 0x00bfff, 
        glowIntensity: 2.5,
        tags: ['bioluminescent', 'dangerous']
    },
    FLUORESCENT_PURPLE: {
        name: 'Purple Jellyfish',
        bellRadius: 0.28,
        bellHeight: 0.22,
        tentacleCount: 10,
        tentacleLength: 1.0,
        color: 0xc800ff,
        glowColor: 0xe040ff, 
        glowIntensity: 2.2,
        tags: ['bioluminescent', 'fluorescent', 'purple']
    }
};

class Jellyfish extends THREE.Object3D {
    constructor({
        species = null,
        bellRadius = 0.3,
        bellHeight = 0.25,
        tentacleCount = 8,
        tentacleLength = 0.8,
        color = 0x9eb3d4,
        glowColor = 0x6fa8dc,
        glowIntensity = 1.5
    } = {}) {
        super();

        if (species) {
            this.speciesName = species.name;
            this.tags = [...species.tags];
            bellRadius = species.bellRadius;
            bellHeight = species.bellHeight;
            tentacleCount = species.tentacleCount;
            tentacleLength = species.tentacleLength;
            color = species.color;
            glowColor = species.glowColor;
            glowIntensity = species.glowIntensity;
        }

        this.bellRadius = bellRadius;
        this.bellHeight = bellHeight;
        this.tentacleCount = tentacleCount;
        this.tentacleLength = tentacleLength;
        this.animationTime = 0;
        this.glowIntensity = glowIntensity;

        const bellMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        this._loadShaders(color, glowColor, bellMaterial);

        this.bellMaterial = bellMaterial;

        const tentacleMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.7,
            shininess: 50,
            side: THREE.DoubleSide,
        });

        this.createBell(bellRadius, bellHeight, bellMaterial);

        this.tentacles = [];
        this.tentacleBones = [];
        
        for (let i = 0; i < tentacleCount; i++) {
            const angle = (i / tentacleCount) * Math.PI * 2;
            const radiusOffset = bellRadius * 0.7;
            const x = Math.cos(angle) * radiusOffset;
            const z = Math.sin(angle) * radiusOffset;
            
            const tentacle = this.createSkinnedTentacle(
                tentacleLength,
                tentacleMaterial,
                x,
                z
            );
            
            this.tentacles.push(tentacle);
            if (this.bell) {
                this.bell.add(tentacle.mesh);
            } else {
                this.add(tentacle.mesh);
            }

            try {
                if (tentacle.mesh.bind && tentacle.skeleton) {
                    tentacle.mesh.bind(tentacle.skeleton);
                    if (tentacle.mesh.normalizeSkinWeights) tentacle.mesh.normalizeSkinWeights();
                }
            } catch (e) {
                console.warn('Jellyfish: failed to bind tentacle skeleton', e);
            }
        }

        const pointLight = new THREE.PointLight(glowColor, glowIntensity, 3);
        pointLight.position.set(0, -bellHeight * 0.3, 0);
        this.add(pointLight);
        this.glowLight = pointLight;

        const ambientGlow = new THREE.PointLight(glowColor, glowIntensity * 0.5, 2);
        ambientGlow.position.set(0, bellHeight * 0.2, 0);
        this.add(ambientGlow);
        this.ambientGlow = ambientGlow;
    }

    createBell(radius, height, material) {
        const geometry = new THREE.SphereGeometry(radius, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
        
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const y = positions.getY(i);
            if (y < 0) {
                positions.setY(i, y * 0.3);
            } else {
                positions.setY(i, y * height / radius);
            }
        }
        positions.needsUpdate = true;
        geometry.computeVertexNormals();

        const bell = new THREE.Mesh(geometry, material);
        bell.position.y = 0;
        this.add(bell);
        this.bell = bell;
    }

    createSkinnedTentacle(length, material, offsetX, offsetZ) {
        const segments = 8;
        const sides = 6;
        const geometry = new THREE.BufferGeometry();
        
        const vertices = [];
        const indices = [];
        const uvs = [];
        
        const lengthVariation = 0.7 + Math.random() * 0.6; 
        const actualLength = length * lengthVariation;
        const baseThickness = 0.015 + Math.random() * 0.015; 
        
        const curvatureX = (Math.random() - 0.5) * 0.3;
        const curvatureZ = (Math.random() - 0.5) * 0.3;
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const y = -i * (actualLength / segments);
            
            const curve = Math.sin(t * Math.PI) * 0.5;
            const xCurve = curvatureX * curve;
            const zCurve = curvatureZ * curve;
            
            const thicknessFactor = Math.pow(1 - t, 1.5);
            const currentThickness = baseThickness * thicknessFactor;
            
            for (let j = 0; j < sides; j++) {
                const angle = (j / sides) * Math.PI * 2;
                const x = Math.cos(angle) * currentThickness + xCurve;
                const z = Math.sin(angle) * currentThickness + zCurve;
                
                vertices.push(x, y, z);
                uvs.push(j / sides, t);
            }
        }

        for (let i = 0; i < segments; i++) {
            const base = i * sides;
            const next = (i + 1) * sides;
            
            for (let j = 0; j < sides; j++) {
                const j1 = (j + 1) % sides;
                indices.push(base + j, next + j, next + j1);
                indices.push(base + j, next + j1, base + j1);
            }
        }

        const verticesArray = new Float32Array(vertices);
        const uvsArray = new Float32Array(uvs);
        
        geometry.setAttribute('position', new THREE.BufferAttribute(verticesArray, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvsArray, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        const bones = [];
        const boneCount = 6;
        
        for (let i = 0; i < boneCount; i++) {
            const bone = new THREE.Bone();
            bone.position.y = i === 0 ? 0 : -(actualLength / (boneCount - 1));
            
            if (i === 0) {
                bones.push(bone);
            } else {
                bones[i - 1].add(bone);
                bones.push(bone);
            }
        }

        const skinIndices = [];
        const skinWeights = [];
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const boneIndex = Math.min(Math.floor(t * (boneCount - 1)), boneCount - 2);
            const boneWeight = (t * (boneCount - 1)) - boneIndex;
            
            for (let j = 0; j < sides; j++) {
                skinIndices.push(boneIndex, boneIndex + 1, 0, 0);
                skinWeights.push(1 - boneWeight, boneWeight, 0, 0);
            }
        }

        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const skeleton = new THREE.Skeleton(bones);
    const skinnedMesh = new THREE.SkinnedMesh(geometry, material);
    // Attach bone root to the skinned mesh. We'll bind the skeleton
    // after the mesh is placed into the final parent so the bind
    // matrices account for the parent's transform.
    skinnedMesh.add(bones[0]);
        
        skinnedMesh.position.set(offsetX, -this.bellHeight * 0.3, offsetZ);

        return {
            mesh: skinnedMesh,
            bones: bones,
            skeleton: skeleton,
            phaseOffset: Math.random() * Math.PI * 2,
            baseRotationOffset: Math.random() * 0.3 - 0.15,
            curvatureX: curvatureX,
            curvatureZ: curvatureZ
        };
    }

    async _loadShaders(color, glowColor, placeholderMaterial) {
        try {
            const base = new URL('../shaders/', import.meta.url);
            const vertUrl = new URL('jellyfish.vert.glsl', base).href;
            const fragUrl = new URL('jellyfish.frag.glsl', base).href;

            const [vRes, fRes] = await Promise.all([fetch(vertUrl), fetch(fragUrl)]);
            if (!vRes.ok || !fRes.ok) throw new Error('Failed to fetch shader files');

            const [vertex, fragment] = await Promise.all([vRes.text(), fRes.text()]);

            const shaderMaterial = new THREE.ShaderMaterial({
                transparent: true,
                side: THREE.DoubleSide,
                uniforms: {
                    uTime: { value: 0 },
                    uColor: { value: new THREE.Color(color) },
                    uGlowColor: { value: new THREE.Color(glowColor) }
                },
                vertexShader: vertex,
                fragmentShader: fragment
            });

            if (this.bell) {
                this.bell.material.dispose();
                this.bell.material = shaderMaterial;
            }
            this.bellMaterial = shaderMaterial;
        } catch (err) {
            console.warn('Jellyfish: could not load external shaders; keeping placeholder material.', err);
        }
    }

    animate(deltaTime) {
        this.animationTime += deltaTime;
        if (this.bellMaterial && this.bellMaterial.uniforms && this.bellMaterial.uniforms.uTime) {
            this.bellMaterial.uniforms.uTime.value = this.animationTime;
        }

        const bellPulse = Math.sin(this.animationTime * 2) * 0.05 + 1;
        if (this.bell) {
            this.bell.scale.set(bellPulse, 1 / bellPulse, bellPulse);
        }

        this.tentacles.forEach((tentacle, index) => {
            const { bones, phaseOffset, baseRotationOffset, curvatureX, curvatureZ } = tentacle;
            const frequency = 2.5 + Math.sin(phaseOffset) * 0.5;
            const basePhase = this.animationTime * frequency + phaseOffset;
            
            bones.forEach((bone, boneIndex) => {
                if (boneIndex > 0) {
                    const depthFactor = boneIndex / bones.length;
                    const amplitude = 0.25 * depthFactor;
                    const phase = basePhase + boneIndex * 0.8;
                    
                    const wave1 = Math.sin(phase) * amplitude;
                    const wave2 = Math.cos(phase * 0.7 + Math.PI / 3) * amplitude * 0.6;
                    
                    bone.rotation.x = wave1 + baseRotationOffset * depthFactor;
                    bone.rotation.z = wave2 + curvatureZ * depthFactor * 0.3;
                    
                    bone.rotation.y = Math.sin(phase * 0.5) * 0.1 * depthFactor;
                }
            });
        });

        const glowPulse = Math.sin(this.animationTime * 2) * 0.3 + 1;
        if (this.glowLight) {
            this.glowLight.intensity = this.glowIntensity * glowPulse;
        }
        if (this.ambientGlow) {
            this.ambientGlow.intensity = this.glowIntensity * 0.5 * glowPulse;
        }
    }

    static createSimpleLOD(color = 0x9eb3d4, bellRadius = 0.3, bellHeight = 0.25) {
        const group = new THREE.Group();

        const material = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        const bellGeometry = new THREE.SphereGeometry(bellRadius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
        const bell = new THREE.Mesh(bellGeometry, material);
        const yScale = Math.max(0.01, bellHeight / bellRadius);
        bell.scale.set(1, yScale, 1);
        bell.position.y = -Math.abs(bellHeight) * 0.02;
        group.add(bell);
        
        const tentacleGeometry = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            0, 0, 0,
            0, -0.5, 0
        ]);
        tentacleGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const line = new THREE.Line(tentacleGeometry, new THREE.LineBasicMaterial({ color: color }));
            line.position.set(
                Math.cos(angle) * bellRadius * 0.7,
                -bellHeight * 0.5,
                Math.sin(angle) * bellRadius * 0.7
            );
            group.add(line);
        }
        
        return group;
    }
}

export { Jellyfish };
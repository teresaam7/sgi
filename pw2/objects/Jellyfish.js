import * as THREE from 'three';

export const JellyfishSpecies = {
    MOON_JELLY: {
        name: 'Moon Jellyfish',
        bellRadius: 0.3,
        bellHeight: 0.25,
        tentacleCount: 8,
        tentacleLength: 0.8,
        color: 0x9eb3d4,
        glowColor: 0x6fa8dc,
        glowIntensity: 1.5,
        tags: ['bioluminescent', 'translucent']
    },
    BOX_JELLY: {
        name: 'Box Jellyfish',
        bellRadius: 0.25,
        bellHeight: 0.3,
        tentacleCount: 4,
        tentacleLength: 1.2,
        color: 0xb8e6f0,
        glowColor: 0x00ffff,
        glowIntensity: 2.0,
        tags: ['bioluminescent', 'dangerous']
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

        // Material translúcido para o corpo
        const bellMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            shininess: 100,
            side: THREE.DoubleSide,
            emissive: glowColor,
            emissiveIntensity: 0.3
        });

        // Material para os tentáculos
        const tentacleMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.7,
            shininess: 50,
            side: THREE.DoubleSide,
            skinning: true
        });

        // Criar o sino (bell) da alforreca
        this.createBell(bellRadius, bellHeight, bellMaterial);

        // Criar tentáculos com esqueleto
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
            this.add(tentacle.mesh);
        }

        // Adicionar luz neon
        const pointLight = new THREE.PointLight(glowColor, glowIntensity, 3);
        pointLight.position.set(0, -bellHeight * 0.3, 0);
        this.add(pointLight);
        this.glowLight = pointLight;

        // Luz ambiente suave para a alforreca
        const ambientGlow = new THREE.PointLight(glowColor, glowIntensity * 0.5, 2);
        ambientGlow.position.set(0, bellHeight * 0.2, 0);
        this.add(ambientGlow);
        this.ambientGlow = ambientGlow;
    }

    createBell(radius, height, material) {
        // Criar geometria do sino usando SphereGeometry modificada
        const geometry = new THREE.SphereGeometry(radius, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
        
        // Achatar a parte inferior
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
        const segments = 6;
        const geometry = new THREE.BufferGeometry();
        
        const vertices = [];
        const indices = [];
        const uvs = [];
        
        // Criar vértices do tentáculo (cilindro fino)
        const thickness = 0.02;
        for (let i = 0; i <= segments; i++) {
            const y = -i * (length / segments);
            const t = i / segments;
            const currentThickness = thickness * (1 - t * 0.5); // Afinar na ponta
            
            // 4 vértices por segmento (forma quadrada simplificada)
            vertices.push(currentThickness, y, 0);
            vertices.push(0, y, currentThickness);
            vertices.push(-currentThickness, y, 0);
            vertices.push(0, y, -currentThickness);
            
            // UVs
            for (let j = 0; j < 4; j++) {
                uvs.push(j / 4, t);
            }
        }

        // Criar índices para faces
        for (let i = 0; i < segments; i++) {
            const base = i * 4;
            const next = (i + 1) * 4;
            
            for (let j = 0; j < 4; j++) {
                const j1 = (j + 1) % 4;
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

        // Criar ossos para o tentáculo
        const bones = [];
        const boneCount = 5;
        
        for (let i = 0; i < boneCount; i++) {
            const bone = new THREE.Bone();
            bone.position.y = i === 0 ? 0 : -(length / (boneCount - 1));
            
            if (i === 0) {
                bones.push(bone);
            } else {
                bones[i - 1].add(bone);
                bones.push(bone);
            }
        }

        // Skin weights e indices
        const skinIndices = [];
        const skinWeights = [];
        
        const vertexCount = (segments + 1) * 4;
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const boneIndex = Math.min(Math.floor(t * (boneCount - 1)), boneCount - 2);
            const boneWeight = (t * (boneCount - 1)) - boneIndex;
            
            for (let j = 0; j < 4; j++) {
                skinIndices.push(boneIndex, boneIndex + 1, 0, 0);
                skinWeights.push(1 - boneWeight, boneWeight, 0, 0);
            }
        }

        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

        const skeleton = new THREE.Skeleton(bones);
        const skinnedMesh = new THREE.SkinnedMesh(geometry, material);
        skinnedMesh.add(bones[0]);
        skinnedMesh.bind(skeleton);
        
        skinnedMesh.position.set(offsetX, -this.bellHeight * 0.8, offsetZ);

        return {
            mesh: skinnedMesh,
            bones: bones,
            skeleton: skeleton,
            phaseOffset: Math.random() * Math.PI * 2
        };
    }

    animate(deltaTime) {
        this.animationTime += deltaTime;

        // Animar o sino (pulsação suave)
        const bellPulse = Math.sin(this.animationTime * 2) * 0.05 + 1;
        if (this.bell) {
            this.bell.scale.set(bellPulse, 1 / bellPulse, bellPulse);
        }

        // Animar tentáculos
        this.tentacles.forEach((tentacle, index) => {
            const { bones, phaseOffset } = tentacle;
            const frequency = 3.0;
            const basePhase = this.animationTime * frequency + phaseOffset;
            
            bones.forEach((bone, boneIndex) => {
                if (boneIndex > 0) {
                    const amplitude = 0.15 * (boneIndex / bones.length);
                    const phase = basePhase + boneIndex * 0.5;
                    
                    bone.rotation.x = Math.sin(phase) * amplitude;
                    bone.rotation.z = Math.cos(phase + Math.PI / 2) * amplitude * 0.5;
                }
            });
        });

        // Animar intensidade da luz (pulsação)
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
        
        // Sino simplificado
        const bellGeometry = new THREE.ConeGeometry(bellRadius, bellHeight, 8);
        const bell = new THREE.Mesh(bellGeometry, material);
        bell.rotation.x = Math.PI;
        group.add(bell);
        
        // Tentáculos simplificados (linhas)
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
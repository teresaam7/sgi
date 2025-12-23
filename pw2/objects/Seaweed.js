import * as THREE from 'three';

export const SeaweedSpecies = {
    KELP: {
        name: 'Kelp',
        height: 1.5,
        segments: 12,
        width: 0.12,
        color: 0x4a7c2e,
        waveAmplitude: 0.18,
        waveFrequency: 1.0,
        bladeCount: 3,
        tags: ['kelp']
    },
    GRASS: {
        name: 'Sea Grass',
        height: 0.6,
        segments: 10,
        width: 0.04,
        color: 0x5a9c3a,
        waveAmplitude: 0.25,
        waveFrequency: 1.5,
        bladeCount: 5,
        tags: ['grass']
    },
    THIN_KELP: {
        name: 'Thin Kelp',
        height: 1.2,
        segments: 14,
        width: 0.08,
        color: 0x3d6b28,
        waveAmplitude: 0.22,
        waveFrequency: 1.3,
        bladeCount: 2,
        tags: ['kelp']
    }
};

const seaweedVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;
    
    uniform float time;
    uniform float waveAmplitude;
    uniform float waveFrequency;
    uniform float waveOffset;
    uniform float phaseOffset;
    uniform float height;
    
    void main() {
        vUv = uv;
        vPosition = position;
        vNormal = normal;
        
        float normalizedHeight = (position.y + height / 2.0) / height;
        float wave = sin(time * waveFrequency + waveOffset + phaseOffset + normalizedHeight * 6.28318) 
            * waveAmplitude 
            * normalizedHeight * normalizedHeight;
        
        float wave2 = sin(time * waveFrequency * 0.7 + phaseOffset * 2.0 + normalizedHeight * 3.14159) 
            * waveAmplitude * 0.3
            * normalizedHeight * normalizedHeight;
        
        vec3 newPosition = position;
        newPosition.x += wave;
        newPosition.z += wave2;
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
    }
`;

const seaweedFragmentShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;
    
    uniform vec3 baseColor;
    uniform float time;
    uniform float noiseScale;
    uniform float noiseSpeed;
    
    vec3 mod289(vec3 x) {
        return x - floor(x * (1.0 / 289.0)) * 289.0;
    }
    
    vec4 mod289(vec4 x) {
        return x - floor(x * (1.0 / 289.0)) * 289.0;
    }
    
    vec4 permute(vec4 x) {
        return mod289(((x * 34.0) + 1.0) * x);
    }
    
    vec4 taylorInvSqrt(vec4 r) {
        return 1.79284291400159 - 0.85373472095314 * r;
    }
    
    vec3 fade(vec3 t) {
        return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    }
    
    float perlinNoise(vec3 P) {
        vec3 Pi0 = floor(P);
        vec3 Pi1 = Pi0 + vec3(1.0);
        Pi0 = mod289(Pi0);
        Pi1 = mod289(Pi1);
        vec3 Pf0 = fract(P);
        vec3 Pf1 = Pf0 - vec3(1.0);
        vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
        vec4 iy = vec4(Pi0.yy, Pi1.yy);
        vec4 iz0 = Pi0.zzzz;
        vec4 iz1 = Pi1.zzzz;
        
        vec4 ixy = permute(permute(ix) + iy);
        vec4 ixy0 = permute(ixy + iz0);
        vec4 ixy1 = permute(ixy + iz1);
        
        vec4 gx0 = ixy0 * (1.0 / 7.0);
        vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
        gx0 = fract(gx0);
        vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
        vec4 sz0 = step(gz0, vec4(0.0));
        gx0 -= sz0 * (step(0.0, gx0) - 0.5);
        gy0 -= sz0 * (step(0.0, gy0) - 0.5);
        
        vec4 gx1 = ixy1 * (1.0 / 7.0);
        vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
        gx1 = fract(gx1);
        vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
        vec4 sz1 = step(gz1, vec4(0.0));
        gx1 -= sz1 * (step(0.0, gx1) - 0.5);
        gy1 -= sz1 * (step(0.0, gy1) - 0.5);
        
        vec3 g000 = vec3(gx0.x, gy0.x, gz0.x);
        vec3 g100 = vec3(gx0.y, gy0.y, gz0.y);
        vec3 g010 = vec3(gx0.z, gy0.z, gz0.z);
        vec3 g110 = vec3(gx0.w, gy0.w, gz0.w);
        vec3 g001 = vec3(gx1.x, gy1.x, gz1.x);
        vec3 g101 = vec3(gx1.y, gy1.y, gz1.y);
        vec3 g011 = vec3(gx1.z, gy1.z, gz1.z);
        vec3 g111 = vec3(gx1.w, gy1.w, gz1.w);
        
        vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
        g000 *= norm0.x;
        g010 *= norm0.y;
        g100 *= norm0.z;
        g110 *= norm0.w;
        vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
        g001 *= norm1.x;
        g011 *= norm1.y;
        g101 *= norm1.z;
        g111 *= norm1.w;
        
        float n000 = dot(g000, Pf0);
        float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
        float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
        float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
        float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
        float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
        float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
        float n111 = dot(g111, Pf1);
        
        vec3 fade_xyz = fade(Pf0);
        vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
        vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
        float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x);
        return 2.2 * n_xyz;
    }
    
    float fbm(vec3 p) {
        float value = 0.0;
        float amplitude = 0.5;
        float frequency = 1.0;
        
        for(int i = 0; i < 4; i++) {
            value += amplitude * perlinNoise(p * frequency);
            frequency *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }
    
    void main() {
        vec3 noiseCoord1 = vPosition * noiseScale;
        noiseCoord1.y += time * noiseSpeed;
        
        vec3 noiseCoord2 = vPosition * noiseScale * 1.7;
        noiseCoord2.x += time * noiseSpeed * 0.5;
        
        float noise1 = fbm(noiseCoord1);
        float noise2 = fbm(noiseCoord2);
        
        float n1 = (noise1 + 1.0) * 0.5;
        float n2 = (noise2 + 1.0) * 0.5;
        
        vec3 darkBrown = vec3(0.12, 0.22, 0.10);
        vec3 mediumGreen = vec3(0.20, 0.42, 0.22);
        vec3 brightGreen = vec3(0.30, 0.58, 0.32);
        vec3 yellowish = vec3(0.48, 0.62, 0.35);
        vec3 orangeBrown = vec3(0.38, 0.48, 0.20);
        
        float pattern1 = fract(n1 * 3.0);
        float pattern2 = fract(n2 * 4.0);
        
        vec3 finalColor;
        
        if (pattern1 < 0.2) {
            float t = smoothstep(0.0, 0.25, pattern1);
            finalColor = mix(darkBrown, mediumGreen, t * 0.5);
        } else if (pattern1 < 0.4) {
            float t = smoothstep(0.05, 0.55, pattern1);
            finalColor = mix(darkBrown, mediumGreen, t);
        } else if (pattern1 < 0.6) {
            float t = smoothstep(0.25, 0.75, pattern1);
            finalColor = mix(mediumGreen, brightGreen, t);
        } else if (pattern1 < 0.8) {
            float t = smoothstep(0.45, 0.95, pattern1);
            finalColor = mix(brightGreen, yellowish, t);
        } else {
            float t = smoothstep(0.65, 1.0, pattern1);
            finalColor = mix(yellowish, orangeBrown, t);
        }
        
        if (pattern2 > 0.75) {
            float t = smoothstep(0.6, 0.95, pattern2);
            finalColor = mix(finalColor, yellowish, t * 0.4);
        } else if (pattern2 > 0.5) {
            float t = smoothstep(0.35, 0.7, pattern2);
            finalColor = mix(finalColor, brightGreen, t * 0.4);
        } else if (pattern2 > 0.25) {
            float t = smoothstep(0.2, 0.55, pattern2);
            finalColor = mix(finalColor, mediumGreen, t * 0.3);
        }
        
        float spotEdge = smoothstep(0.7, 1.0, n1);
        finalColor = mix(finalColor, yellowish, spotEdge * 0.5);
        
        vec3 lightDir = normalize(vec3(0.5, 1.0, 0.5));
        float diffuse = max(dot(normalize(vNormal), lightDir), 0.75);
        finalColor *= diffuse;
        
        float brightness = max(max(finalColor.r, finalColor.g), finalColor.b);
        if (brightness > 0.6) {
            finalColor += finalColor * 0.3;
        }
        
        gl_FragColor = vec4(finalColor, 0.9);
    }
`;

class Seaweed extends THREE.Object3D {
    constructor({ species = SeaweedSpecies.KELP } = {}) {
        super();

        this.speciesName = species.name;
        this.tags = [...species.tags];
        this.height = species.height;
        this.segments = species.segments;
        this.width = species.width;
        this.color = species.color;
        this.waveAmplitude = species.waveAmplitude;
        this.waveFrequency = species.waveFrequency;
        this.bladeCount = species.bladeCount;
        this.waveOffset = Math.random() * Math.PI * 2;

        this.blades = [];
        this.createSeaweed();
    }

    createSeaweed() {
        for (let b = 0; b < this.bladeCount; b++) {
            const geometry = new THREE.PlaneGeometry(
                this.width,
                this.height,
                1,
                this.segments
            );

            const positions = geometry.attributes.position;
            for (let i = 0; i < positions.count; i++) {
                const y = positions.getY(i);
                const normalizedHeight = (y + this.height / 2) / this.height;
                const taper = 1 - normalizedHeight;
                positions.setX(i, positions.getX(i) * taper);
            }

            geometry.computeVertexNormals();

            const material = new THREE.ShaderMaterial({
                vertexShader: seaweedVertexShader,
                fragmentShader: seaweedFragmentShader,
                uniforms: {
                    time: { value: 0 },
                    baseColor: { value: new THREE.Color(this.color).multiplyScalar(1.5) },
                    waveAmplitude: { value: this.waveAmplitude },
                    waveFrequency: { value: this.waveFrequency },
                    waveOffset: { value: this.waveOffset },
                    phaseOffset: { value: Math.random() * Math.PI * 2 },
                    height: { value: this.height },
                    noiseScale: { value: 2 + Math.random() * 1 },
                    noiseSpeed: { value: 0.15 }
                },
                side: THREE.DoubleSide,
                transparent: true
            });

            const blade = new THREE.Mesh(geometry, material);
            
            blade.position.y = this.height / 2;
            const angleOffset = (b / this.bladeCount) * Math.PI * 2;
            blade.rotation.y = angleOffset + (Math.random() - 0.5) * 0.3;
            
            blade.position.x = (Math.random() - 0.5) * this.width * 0.5;
            blade.position.z = (Math.random() - 0.5) * this.width * 0.5;
            
            this.add(blade);
            this.blades.push({
                mesh: blade,
                material: material
            });
        }
    }

    static createSimpleLOD(height, color) {
        const group = new THREE.Group();
        
        const tallGeometry = new THREE.PlaneGeometry(0.08, height, 1, 1);
        const positions = tallGeometry.attributes.position;
        
        for (let i = 0; i < positions.count; i++) {
            const y = positions.getY(i);
            const normalizedHeight = (y + height / 2) / height;
            
            if (normalizedHeight > 0.3) {
                const curveAmount = (normalizedHeight - 0.3) / 0.7; 
                positions.setX(i, positions.getX(i) * (1 - curveAmount * 0.3)); 
                positions.setZ(i, positions.getZ(i) - curveAmount * height * 0.2); 
            }
        }
        
        const tallMaterial = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9
        });
        const tallBlade = new THREE.Mesh(tallGeometry, tallMaterial);
        tallBlade.position.y = height / 2;
        tallBlade.rotation.y = -0.3; 
        group.add(tallBlade);
        
        const shortHeight = height * 0.6;
        const shortGeometry = new THREE.PlaneGeometry(0.06, shortHeight, 1, 1);
        const shortPositions = shortGeometry.attributes.position;
        
        for (let i = 0; i < shortPositions.count; i++) {
            const y = shortPositions.getY(i);
            const normalizedHeight = (y + shortHeight / 2) / shortHeight;
            
            if (normalizedHeight > 0.3) {
                const curveAmount = (normalizedHeight - 0.3) / 0.7;
                shortPositions.setX(i, shortPositions.getX(i) * (1 - curveAmount * 0.3));
                shortPositions.setZ(i, shortPositions.getZ(i) - curveAmount * shortHeight * 0.25);
            }
        }
        
        const shortMaterial = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9
        });
        const shortBlade = new THREE.Mesh(shortGeometry, shortMaterial);
        shortBlade.position.y = shortHeight / 2;
        shortBlade.position.x = 0.04;
        shortBlade.rotation.y = Math.PI * 0.4; 
        group.add(shortBlade);
        
        return group;
    }

    update(time) {
        this.blades.forEach((blade) => {
            blade.material.uniforms.time.value = time;
        });
    }
}



class SeaweedPopulator extends THREE.Object3D {
    constructor(seaweedGroup, lodManager, oceanFloor, LODLevels) {
        super();
        this.seaweedGroup = seaweedGroup;
        this.lodManager = lodManager;
        this.oceanFloor = oceanFloor;
        this.LODLevels = LODLevels;
        
        this.pathCenters = [];
        this.centerAngleOffsets = [];
        this.centerSpiralTicks = [];

        // Constants
        this.placement_modes = [
            { mode: 'random', weight: 0.40 },
            { mode: 'circular', weight: 0.25 },
            { mode: 'spiral', weight: 0.20 },
            { mode: 'mound', weight: 0.15 }
        ];
        this.spread_factor = 0.6;
        this.base_vertical_offset = 0.03;
        this.vertical_jitter_range = 0.04;
    }

    populate(seaweedCount, spread) {
        const seaweedSpeciesArray = Object.values(SeaweedSpecies);
        
        if (seaweedSpeciesArray.length === 0) {
            console.warn('No SeaweedSpecies defined, skipping seaweed population.');
            return;
        }

        this.initializeCenters(seaweedCount, spread);

        for (let i = 0; i < seaweedCount; i++) {
            const species = this.pickRandomSpecies(seaweedSpeciesArray);
            const mode = this.pickPlacementMode();
            const position = this.calculatePosition(mode, spread);
            const terrainY = this.getTerrainHeight(position);
            const scale = this.calculateScale(species);

            const lod = this.createSeaweedLOD(species, position, terrainY, scale);
            
            this.seaweedGroup.add(lod);
            this.lodManager.register(lod);
        }
    }

    initializeCenters(seaweedCount, spread) {
        const numCenters = Math.max(2, Math.floor(seaweedCount / 80));
        
        for (let c = 0; c < numCenters; c++) {
            this.pathCenters.push(new THREE.Vector3(
                (Math.random() - 0.5) * spread * this.spread_factor,
                0,
                (Math.random() - 0.5) * spread * this.spread_factor
            ));
            this.centerAngleOffsets.push(Math.random() * Math.PI * 2);
            this.centerSpiralTicks.push(Math.random() * 1.0);
        }
    }

    pickPlacementMode() {
        const total = this.placement_modes.reduce((s, p) => s + p.weight, 0);
        let r = Math.random() * total;
        
        for (const p of this.placement_modes) {
            if (r < p.weight) return p.mode;
            r -= p.weight;
        }
        
        return 'random';
    }

    pickRandomSpecies(speciesArray) {
        return speciesArray[Math.floor(Math.random() * speciesArray.length)];
    }

    calculatePosition(mode, spread) {
        const pos = new THREE.Vector3();

        switch (mode) {
            case 'random':
                return this.getRandomPosition(spread);
            case 'circular':
                return this.getCircularPosition(spread);
            case 'spiral':
                return this.getSpiralPosition(spread);
            case 'mound':
                return this.getMoundPosition(spread);
            default:
                return this.getRandomPosition(spread);
        }
    }

    getRandomPosition(spread) {
        return new THREE.Vector3(
            (Math.random() - 0.5) * spread,
            0,
            (Math.random() - 0.5) * spread
        );
    }

    getCircularPosition(spread) {
        const ci = Math.floor(Math.random() * this.pathCenters.length);
        const center = this.pathCenters[ci];
        const baseRadius = 1.2 + Math.random() * Math.min(5, spread * 0.22);
        const angle = this.centerAngleOffsets[ci] + (Math.random() * 0.25 - 0.125);
        
        this.centerAngleOffsets[ci] += 0.15 + Math.random() * 0.25;
        
        const radius = baseRadius + (Math.random() - 0.5) * 0.4;
        
        return new THREE.Vector3(
            center.x + Math.cos(angle) * radius,
            0,
            center.z + Math.sin(angle) * radius
        );
    }

    getSpiralPosition(spread) {
        const ci = Math.floor(Math.random() * this.pathCenters.length);
        const center = this.pathCenters[ci];
        const tick = this.centerSpiralTicks[ci];
        const angle = this.centerAngleOffsets[ci] + tick * (Math.PI * 1.5) + (Math.random() * 0.2 - 0.1);
        
        this.centerAngleOffsets[ci] += 0.08 + Math.random() * 0.12;
        this.centerSpiralTicks[ci] += 0.02 + Math.random() * 0.06;
        
        const radius = 0.3 + this.centerSpiralTicks[ci] * (1.5 + Math.random() * 1.8);
        
        return new THREE.Vector3(
            center.x + Math.cos(angle) * radius,
            0,
            center.z + Math.sin(angle) * radius
        );
    }

    getMoundPosition(spread) {
        const x = (Math.random() - 0.5) * spread * this.spread_factor;
        const z = (Math.random() - 0.5) * spread * this.spread_factor;
        return new THREE.Vector3(x, 0, z);
    }

    getTerrainHeight(pos) {
        let terrainY = 0;
        
        if (this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function') {
            terrainY = this.oceanFloor.getHeightAt(pos.x, pos.z);
            if (typeof terrainY !== 'number' || Number.isNaN(terrainY)) {
                terrainY = 0;
            }
        } else if (pos.length() > 0) {
            terrainY = Math.sin(pos.x * 1.5) * Math.cos(pos.z * 1.5) * 0.15;
        }
        
        return terrainY;
    }

    calculateScale(species) {
        let heightFactor = 0.6 + Math.random() * 0.3;
        
        if (species && typeof species.height === 'number') {
            const h = Math.max(0.5, Math.min(2.0, species.height));
            heightFactor = 0.45 + (Math.random() * 0.35 * (h / 1.5));
        }
        
        const sx = 0.6 + Math.random() * 0.5;
        const sy = heightFactor;
        const sz = 0.6 + Math.random() * 0.5;
        
        return new THREE.Vector3(sx, sy, sz);
    }

    createSeaweedLOD(species, position, terrainY, scale) {
        const lod = new THREE.LOD();

        const detailedSeaweed = new Seaweed({ species });
        lod.addLevel(detailedSeaweed, this.LODLevels.HIGH);

        const simpleSeaweed = Seaweed.createSimpleLOD(species.height, species.color);
        lod.addLevel(simpleSeaweed, this.LODLevels.LOW);

        const verticalJitter = (Math.random() - 0.5) * this.vertical_jitter_range;
        const baseY = terrainY + this.base_vertical_offset;
        
        lod.position.set(position.x, baseY + verticalJitter, position.z);
        lod.rotation.y = Math.random() * Math.PI * 2;
        lod.scale.copy(scale);

        return lod;
    }
}


export { Seaweed, SeaweedPopulator };
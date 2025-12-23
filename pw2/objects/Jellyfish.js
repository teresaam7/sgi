import * as THREE from 'three';

export const JellyfishSpecies = {
    BOX_JELLY: {
        name: 'Box Jellyfish',
        bellRadius: 0.25,
        bellHeight: 0.3,
        tentacleCount: 5,
        tentacleLength: 1,
        color: 0x00eaff,
        glowColor: 0x00bfff, 
        glowIntensity: 2.5,
        tags: ['bioluminescent', 'dangerous']
    },
    FLUORESCENT_PURPLE: {
        name: 'Purple Jellyfish',
        bellRadius: 0.28,
        bellHeight: 0.22,
        tentacleCount: 6,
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
        this.floatOffset = Math.random() * Math.PI * 2;

        const bellMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            emissive: glowColor,
            emissiveIntensity: 0.3,
            shininess: 100,
            side: THREE.DoubleSide
        });

        const tentacleMaterial = new THREE.MeshPhongMaterial({
            color: color,
            transparent: true,
            opacity: 0.7,
            emissive: glowColor,
            emissiveIntensity: 0.2,
            side: THREE.DoubleSide
        });

        this.createBell(bellRadius, bellHeight, bellMaterial);
        this.tentacles = [];
        
        for (let i = 0; i < tentacleCount; i++) {
            const angle = (i / tentacleCount) * Math.PI * 2;
            const radiusOffset = bellRadius * 0.7;
            const x = Math.cos(angle) * radiusOffset;
            const z = Math.sin(angle) * radiusOffset;
            
            const tentacle = this.createSimpleTentacle(
                tentacleLength,
                tentacleMaterial,
                x,
                z,
                i
            );
            
            this.tentacles.push(tentacle);
            this.bell.add(tentacle);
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

    createSimpleTentacle(length, material, offsetX, offsetZ, index) {
        const segments = 4;
        const geometry = new THREE.CylinderGeometry(0.02, 0.01, length, 4, segments);
        
        const positions = geometry.attributes.position;
        const bendX = (Math.random() - 0.5) * 0.4;
        const bendZ = (Math.random() - 0.5) * 0.4;
        
        for (let i = 0; i < positions.count; i++) {
            const y = positions.getY(i);
            const t = (y + length / 2) / length; 
            
            const bendFactor = Math.pow(t, 2);
            
            positions.setX(i, positions.getX(i) + bendX * bendFactor);
            positions.setZ(i, positions.getZ(i) + bendZ * bendFactor);
        }
        positions.needsUpdate = true;
        geometry.computeVertexNormals();

        const tentacle = new THREE.Mesh(geometry, material);
        tentacle.position.set(offsetX, -length / 2, offsetZ);
        tentacle.rotation.x = Math.PI; 
        tentacle.userData.phaseOffset = (index / this.tentacleCount) * Math.PI * 2;
        
        return tentacle;
    }

    animate(deltaTime) {
        this.animationTime += deltaTime;

        const floatAmount = Math.sin(this.animationTime * 1.5 + this.floatOffset) * 0.05;
        if (this.bell) {
            this.bell.position.y = floatAmount;
        }

        const bellPulse = Math.sin(this.animationTime * 2) * 0.03 + 1;
        if (this.bell) {
            this.bell.scale.set(bellPulse, 1 / bellPulse, bellPulse);
        }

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

        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        const bellGeometry = new THREE.CircleGeometry(bellRadius, 16, 0, Math.PI);
        const bell = new THREE.Mesh(bellGeometry, material);
        bell.position.y = -bellRadius * 0.5;
        group.add(bell);
        
        const tentacleWidth = bellRadius * 0.1;
        const tentacleHeight = 0.6;
        const tentacleGeometry = new THREE.PlaneGeometry(tentacleWidth, tentacleHeight);
        
        const positions = [
            -bellRadius * 0.5,
            -bellRadius * 0.17,
            bellRadius * 0.17,
            bellRadius * 0.5
        ];
        
        for (let i = 0; i < 4; i++) {
            const tentacle = new THREE.Mesh(tentacleGeometry, material);
            tentacle.position.set(positions[i], -bellRadius - tentacleHeight * 0.5, 0);
            group.add(tentacle);
        }
        
        return group;
    }
}

export { Jellyfish };
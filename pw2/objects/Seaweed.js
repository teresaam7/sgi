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
        // seaweed blades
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
                const taper = 1 - normalizedHeight ;
                positions.setX(i, positions.getX(i) * taper);
            }

            const originalPositions = geometry.attributes.position.array.slice();

            const material = new THREE.MeshStandardMaterial({
                color: this.color,
                side: THREE.DoubleSide,
                roughness: 0.7,
                metalness: 0.05,
                transparent: true,
                opacity: 0.9,
                emissive: this.color,
                emissiveIntensity: 0.1
            });

            const blade = new THREE.Mesh(geometry, material);
            blade.geometry.computeVertexNormals();
            
            blade.position.y = this.height / 2;
            const angleOffset = (b / this.bladeCount) * Math.PI * 2;
            blade.rotation.y = angleOffset + (Math.random() - 0.5) * 0.3;
            
            blade.position.x = (Math.random() - 0.5) * this.width * 0.5;
            blade.position.z = (Math.random() - 0.5) * this.width * 0.5;
            
            this.add(blade);
            this.blades.push({
                mesh: blade,
                originalPositions: originalPositions,
                phaseOffset: Math.random() * Math.PI * 2
            });
        }
    }

    update(time) {
        this.blades.forEach((blade, index) => {
            const positions = blade.mesh.geometry.attributes.position;
            const originalPos = blade.originalPositions;

            for (let i = 0; i < positions.count; i++) {
                const y = originalPos[i * 3 + 1];
                const normalizedHeight = (y + this.height / 2) / this.height;
                
                const wave = Math.sin(time * this.waveFrequency + this.waveOffset + blade.phaseOffset + normalizedHeight * Math.PI * 2) 
                    * this.waveAmplitude 
                    * normalizedHeight * normalizedHeight;
                
                const wave2 = Math.sin(time * this.waveFrequency * 0.7 + blade.phaseOffset * 2 + normalizedHeight * Math.PI) 
                    * this.waveAmplitude * 0.3
                    * normalizedHeight * normalizedHeight;

                positions.setX(i, originalPos[i * 3] + wave);
                positions.setZ(i, originalPos[i * 3 + 2] + wave2);
            }

            positions.needsUpdate = true;
            blade.mesh.geometry.computeVertexNormals();
        });
    }
}

export { Seaweed };
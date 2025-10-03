import * as THREE from 'three';

/**
 *  Plant object
 */
class MyPlant extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        this.materials = {};
        this.leafTexture = null;

        this.loadTexture();
        this.buildPlant();
    }
    
    createMaterials() {
        this.materials = {
            pot: new THREE.MeshStandardMaterial({color: 0xd4a574, roughness: 0.8}),
            dirt: new THREE.MeshStandardMaterial({color: 0x4d2f1f, roughness: 0.9}),
            trunk: new THREE.MeshStandardMaterial({color: 0x3d5a3d, roughness: 0.9}), 
            leaf: this.leafTexture 
                ? new THREE.MeshStandardMaterial({map: this.leafTexture, color: 0x999999, roughness: 0.9})
                : new THREE.MeshStandardMaterial({color: 0x3d5a3d, roughness: 0.9})
        };
    }

    loadTexture() {
        const textureLoader = new THREE.TextureLoader();
        this.leafTexture = textureLoader.load(
            'textures/leaf.png',
            (texture) => {
                this.leafTexture = texture;
                this.leafTexture.wrapS = THREE.MirroredRepeatWrapping;
                this.leafTexture.wrapT = THREE.MirroredRepeatWrapping;
                this.leafTexture.repeat.set(5, 5);
                this.buildPlant();
            },
            undefined,
            (error) => {
                console.warn('Pen texture not found, building pen with default material');
                this.buildPlant();
            }
        );
    }

    buildPotRim() {
         const rimGeometry = new THREE.CylinderGeometry(0.155, 0.16, 0.03, 32, 1, true);
        const rimMesh = new THREE.Mesh(rimGeometry, this.materials.pot);
        rimMesh.position.y = 0.11;
        this.add(rimMesh);

        const rimInnerGeometry = new THREE.CylinderGeometry(0.15, 0.155, 0.03, 32, 1, true);
        const rimInnerMaterial = this.materials.pot.clone();
        rimInnerMaterial.side = THREE.BackSide;
        const rimInnerMesh = new THREE.Mesh(rimInnerGeometry, rimInnerMaterial);
        rimInnerMesh.position.y = 0.11;
        this.add(rimInnerMesh);

        const rimTopGeometry = new THREE.RingGeometry(0.15, 0.155, 32);
        const rimTopMesh = new THREE.Mesh(rimTopGeometry, this.materials.pot);
        rimTopMesh.rotation.x = -Math.PI / 2;
        rimTopMesh.position.y = 0.125; 
        this.add(rimTopMesh);
    }

    buildPot() {
        const potGeometry = new THREE.CylinderGeometry(0.15, 0.1, 0.2, 32);
        const potMesh = new THREE.Mesh(potGeometry, this.materials.pot);
        this.add(potMesh);

        this.buildPotRim();

        const dirtGeometry = new THREE.CircleGeometry(0.15, 32);
        const dirtMesh = new THREE.Mesh(dirtGeometry, this.materials.dirt);
        dirtMesh.position.y = 0.105;
        dirtMesh.rotation.x = -Math.PI / 2;
        this.add(dirtMesh);
    }

    buildTrunk() {
        const trunkGeometry = new THREE.CylinderGeometry(0.01, 0.02, 0.2, 16);
        const trunkMesh = new THREE.Mesh(trunkGeometry, this.materials.trunk);
        trunkMesh.position.y = 0.2;
        this.add(trunkMesh);
    }

    createLeafShape(scale = 1) {
        const shape = new THREE.Shape();
        const x = -2.5 * scale;
        const y = -5 * scale;
        shape.moveTo(x + 2.5 * scale, y + 2.5 * scale);
        shape.bezierCurveTo(x + 2.5 * scale, y + 2.5 * scale, x + 2 * scale, y, x, y);
        shape.bezierCurveTo(x - 3 * scale, y, x - 3 * scale, y + 3.5 * scale, x - 3 * scale, y + 3.5 * scale);
        shape.bezierCurveTo(x - 3 * scale, y + 5.5 * scale, x - 1.5 * scale, y + 7.7 * scale, x + 2.5 * scale, y + 9.5 * scale);
        shape.bezierCurveTo(x + 6 * scale, y + 7.7 * scale, x + 8 * scale, y + 4.5 * scale, x + 8 * scale, y + 3.5 * scale);
        shape.bezierCurveTo(x + 8 * scale, y + 3.5 * scale, x + 8 * scale, y, x + 5 * scale, y);
        shape.bezierCurveTo(x + 3.5 * scale, y, x + 2.5 * scale, y + 2.5 * scale, x + 2.5 * scale, y + 2.5 * scale);
        return shape;
    }

    

    createLeaf(scale) {
        const shape = this.createLeafShape(scale);
        const geometry = new THREE.ShapeGeometry(shape);

        const leafBackMaterial = this.materials.leaf.clone();
        leafBackMaterial.side = THREE.BackSide;

        const leaf = new THREE.Mesh(geometry, this.materials.leaf);
        const leafBack = new THREE.Mesh(geometry, leafBackMaterial);
        return {leaf, leafBack};
    }

    buildLeaves() {
        const leafPositions = [
            // Top layer
            { x: 0.03, y: 0.28, z: 0, rotX: Math.PI / 8, rotY: 0, rotZ: Math.PI / 5, scale: 0.008 },
            { x: -0.03, y: 0.28, z: 0, rotX: Math.PI / 8, rotY: 0, rotZ: -Math.PI / 5, scale: 0.009 },
            { x: 0, y: 0.27, z: 0.03, rotX: Math.PI / 8, rotY: Math.PI / 2, rotZ: 0, scale: 0.0085 },
            { x: 0, y: 0.27, z: -0.03, rotX: Math.PI / 8, rotY: -Math.PI / 2, rotZ: 0, scale: 0.0082 },
            { x: 0.025, y: 0.265, z: 0.025, rotX: Math.PI / 9, rotY: Math.PI / 4, rotZ: 0.15, scale: 0.0088 },
            { x: -0.025, y: 0.265, z: -0.025, rotX: Math.PI / 9, rotY: -Math.PI / 4, rotZ: -0.15, scale: 0.0087 },
            
            // Middle layer
            { x: 0.04, y: 0.22, z: 0.02, rotX: Math.PI / 5, rotY: 0.3, rotZ: Math.PI / 6, scale: 0.01 },
            { x: -0.04, y: 0.22, z: 0.02, rotX: Math.PI / 5, rotY: -0.3, rotZ: -Math.PI / 6, scale: 0.0095 },
            { x: 0.02, y: 0.21, z: -0.04, rotX: Math.PI / 5, rotY: -Math.PI / 2.5, rotZ: 0.2, scale: 0.011 },
            { x: -0.02, y: 0.20, z: 0.04, rotX: Math.PI / 5, rotY: Math.PI / 2.5, rotZ: -0.2, scale: 0.009 },
            { x: 0.045, y: 0.20, z: -0.02, rotX: Math.PI / 5.5, rotY: -0.4, rotZ: 0.25, scale: 0.0098 },
            { x: -0.045, y: 0.19, z: -0.02, rotX: Math.PI / 5.5, rotY: 0.4, rotZ: -0.25, scale: 0.0092 },
            { x: 0.03, y: 0.195, z: 0.035, rotX: Math.PI / 6, rotY: Math.PI / 3, rotZ: 0.18, scale: 0.0096 },
            { x: -0.03, y: 0.195, z: 0.035, rotX: Math.PI / 6, rotY: -Math.PI / 3, rotZ: -0.18, scale: 0.0094 },
            
            // Bottom layer
            { x: 0.05, y: 0.16, z: 0, rotX: Math.PI / 4, rotY: 0, rotZ: Math.PI / 4, scale: 0.012 },
            { x: -0.05, y: 0.16, z: 0, rotX: Math.PI / 4, rotY: 0, rotZ: -Math.PI / 4, scale: 0.0115 },
            { x: 0, y: 0.15, z: 0.05, rotX: Math.PI / 4, rotY: Math.PI / 2, rotZ: 0, scale: 0.011 },
            { x: 0.04, y: 0.14, z: -0.04, rotX: Math.PI / 3, rotY: -Math.PI / 4, rotZ: 0.3, scale: 0.01 },
            { x: -0.04, y: 0.14, z: -0.04, rotX: Math.PI / 3, rotY: Math.PI / 4, rotZ: -0.3, scale: 0.0105 },
            { x: 0.038, y: 0.13, z: 0.038, rotX: Math.PI / 3.5, rotY: Math.PI / 4.5, rotZ: 0.28, scale: 0.0108 },
            { x: -0.038, y: 0.13, z: 0.038, rotX: Math.PI / 3.5, rotY: -Math.PI / 4.5, rotZ: -0.28, scale: 0.0112 },
            { x: 0.02, y: 0.12, z: -0.048, rotX: Math.PI / 3.2, rotY: -Math.PI / 2.2, rotZ: 0.22, scale: 0.011 }
        ];

        leafPositions.forEach(pos => {
            const {leaf, leafBack} = this.createLeaf(pos.scale);
            leaf.position.set(pos.x, pos.y, pos.z);
            leaf.rotation.set(pos.rotX, pos.rotY, pos.rotZ);
            this.add(leaf);

            leafBack.position.set(pos.x, pos.y, pos.z);
            leafBack.rotation.set(pos.rotX, pos.rotY, pos.rotZ);
            this.add(leafBack);
        });
    }

    
    buildPlant() {
        this.createMaterials();
        
        this.buildPot();
        this.buildTrunk();
        this.buildLeaves();
       
        this.position.set(-1, 1.15, -0.7);
    }
    
    dispose() {
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
    }
}

MyPlant.prototype.isGroup = true;
export { MyPlant };
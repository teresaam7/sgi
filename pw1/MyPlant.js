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
            body: this.leafTexture 
                ? new THREE.MeshStandardMaterial({map: this.leafTexture, roughness: 0.3, metalness: 0.0})
                : new THREE.MeshStandardMaterial({color: 0x2c3e50, roughness: 0.3, metalness: 0.4}),

            pot: new THREE.MeshStandardMaterial({color: 0xd4a574, roughness: 0.8}),
            dirt: new THREE.MeshStandardMaterial({color: 0x4d2f1f, roughness: 0.9}),
            trunk: new THREE.MeshStandardMaterial({color: 0x3d5a3d, roughness: 0.9})
        };
    }

    loadTexture() {
        const textureLoader = new THREE.TextureLoader();
        this.leafTexture = textureLoader.load(
            'textures/pen.png',
            (texture) => {
                this.penTexture.wrapS = THREE.MirroredRepeatWrapping;
                this.penTexture.wrapT = THREE.MirroredRepeatWrapping;
                this.penTexture.repeat.set(10, 1);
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

    

    createLeaf () {
        const shape = this.createLeafShape(0.03);
        const geometry = new THREE.ShapeGeometry(shape);

        const leafBackMaterial = this.materials.trunk.clone();
        leafBackMaterial.side = THREE.BackSide;

        const leaf = new THREE.Mesh(geometry, this.materials.trunk);
        const leafBack = new THREE.Mesh(geometry, leafBackMaterial);
        return {leaf, leafBack};
    }

    buildLeaves() {
        const leafPositions = [
            { x: 0, y: 0.3, z: 0, rotX: 0, rotY: 0, rotZ: 0.3 },
            { x: 0.8, y: 1, z: 0, rotX: 0, rotY: 0.5, rotZ: -0.5 },
            { x: -0.8, y: 0.8, z: 0, rotX: 0, rotY: -0.5, rotZ: 0.5 },
            { x: 0, y: 0.5, z: 0.8, rotX: 0.5, rotY: 0, rotZ: -0.3 },
            { x: 0, y: 0.2, z: -0.8, rotX: -0.5, rotY: 0, rotZ: 0.3 },
            { x: 0.6, y: 1, z: 0.6, rotX: 0.4, rotY: 0.4, rotZ: -0.4 },
            { x: -0.6, y: 0.8, z: -0.6, rotX: -0.4, rotY: -0.4, rotZ: 0.4 }
        ];

        leafPositions.forEach(pos => {
            const {leaf, leafBack} = this.createLeaf();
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
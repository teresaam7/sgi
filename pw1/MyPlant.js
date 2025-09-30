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
            dirt: new THREE.MeshStandardMaterial({color: 0x4d2f1f, roughness: 0.9})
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

    
    
    buildPlant() {
        this.createMaterials();
        
        this.buildPot();
       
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
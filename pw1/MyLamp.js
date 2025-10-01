import * as THREE from 'three';

/**
 *  Lamp object
 */
class MyLamp extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        this.materials = {};
        this.leafTexture = null;

        this.loadTexture();
        this.buildLamp();
    }
    
    createMaterials() {
        this.materials = {
            base: new THREE.MeshStandardMaterial({color: 0x2c3e50, metalness: 0.8, roughness: 0.2}),
            pole: new THREE.MeshStandardMaterial({color: 0x34495e, metalness: 0.8, roughness: 0.2}),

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

    buildBase() {
        const baseGeometry = new THREE.CylinderGeometry(0.08, 0.15, 0.03, 32);
        const baseMesh = new THREE.Mesh(baseGeometry, this.materials.base);
        baseMesh.position.y = 0.075;
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        this.add(baseMesh);
    }

    buildPole() {
        const mainPoleGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.46, 16);
        const mainPoleMesh = new THREE.Mesh(mainPoleGeometry, this.materials.pole);
        mainPoleMesh.position.y = 0.25;
        mainPoleMesh.castShadow = true;
        this.add(mainPoleMesh);

        const sphereGeometry = new THREE.SphereGeometry(0.02, 16, 16);
        const sphereMesh = new THREE.Mesh(sphereGeometry, this.materials.pole);
        sphereMesh.position.set(0, 0.49, 0);
        sphereMesh.castShadow = true;
        this.add(sphereMesh);

        const armGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.25, 16);
        const armMesh = new THREE.Mesh(armGeometry, this.materials.pole);
        armMesh.rotation.z = Math.PI / 2;
        armMesh.position.set(0.125, 0.49, 0);
        armMesh.castShadow = true;
        this.add(armMesh);
    }

    
    buildLamp() {
        this.createMaterials();
        
        this.buildBase();
        this.buildPole();
       
        this.position.set(1, 0.98, -0.7);
    }
    
    dispose() {
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
    }
}

MyLamp.prototype.isGroup = true;
export { MyLamp };
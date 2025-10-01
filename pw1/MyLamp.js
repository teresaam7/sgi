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
            cap: new THREE.MeshStandardMaterial({color: 0x34495e, metalness: 0.8, roughness: 0.2, side: THREE.DoubleSide}),
            capIn: new THREE.MeshStandardMaterial({color: 0xffffff, side: THREE.BackSide, emissive: 0xffffaa, emissiveIntensity: 0.3}),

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

        const jointGeometry = new THREE.SphereGeometry(0.02, 16, 16);
        const jointMesh = new THREE.Mesh(jointGeometry, this.materials.pole);
        jointMesh.position.set(0, 0.49, 0);
        jointMesh.castShadow = true;
        this.add(jointMesh);

        const armGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.25, 16);
        const armMesh = new THREE.Mesh(armGeometry, this.materials.pole);
        armMesh.rotation.z = Math.PI / 2 + Math.PI / 6;
        armMesh.position.set(0.125, 0.56, 0);
        armMesh.castShadow = true;
        this.add(armMesh);
    }


    buildCap() {
        const capjointGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.03, 16);
        const capjointMesh = new THREE.Mesh(capjointGeometry, this.materials.pole);
        capjointMesh.rotation.z = Math.PI / 8;
        capjointMesh.position.set(0.24, 0.62, 0);
        capjointMesh.castShadow = true;
        this.add(capjointMesh);

        const capGeometry = new THREE.SphereGeometry(0.13, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const capMesh = new THREE.Mesh(capGeometry, this.materials.cap);
        capMesh.rotation.z = Math.PI / 8;
        capMesh.position.set(0.295, 0.49, 0);
        capMesh.castShadow = true;
        this.add(capMesh);

        const rimGeometry = new THREE.TorusGeometry(0.13, 0.004, 16, 32);
        const rimMesh = new THREE.Mesh(rimGeometry, this.materials.pole);
        rimGeometry.rotateX(Math.PI / 2);
        rimGeometry.rotateZ(Math.PI / 8);
        rimMesh.position.set(0.295, 0.49, 0);
        this.add(rimMesh);

        
        const capInGeometry = new THREE.SphereGeometry(0.128, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const capInMesh = new THREE.Mesh(capInGeometry, this.materials.capIn);
        capInMesh.rotation.z = Math.PI / 8;
        capInMesh.position.set(0.295, 0.49, 0);
        this.add(capInMesh)
    }


    buildLight() {
    }

    
    buildLamp() {
        this.createMaterials();
        
        this.buildBase();
        this.buildPole();
        this.buildCap();
       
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
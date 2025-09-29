import * as THREE from 'three';

/**
 *  pen object
 */
class MyPen extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        this.materials = {};

        this.penTexture = null;

        this.loadTexture();
        
        this.buildPen();
    }
    
    createMaterials() {
        this.materials = {
            body: this.penTexture 
            ? new THREE.MeshStandardMaterial({
                map: this.penTexture,
                roughness: 0.3,
                metalness: 0.0
            })
            : new THREE.MeshStandardMaterial({
                color: 0x2c3e50,
                roughness: 0.3,
                metalness: 0.4
            }),
            tip: new THREE.MeshStandardMaterial({
                color: 0x34495e,
                roughness: 0.2,
                metalness: 0.6
            }),
            clip: new THREE.MeshStandardMaterial({
                color: 0xc0c0c0,
                roughness: 0.3,
                metalness: 0.8
            })
        };
    }

    loadTexture() {
        const textureLoader = new THREE.TextureLoader();
        this.penTexture = textureLoader.load(
            'textures/pen.png',
            (texture) => {
                this.penTexture.wrapS = THREE.MirroredRepeatWrapping;
                this.penTexture.wrapT = THREE.MirroredRepeatWrapping;
                this.penTexture.repeat.set(10, 1);
                this.buildPen();
            },
            undefined,
            (error) => {
                console.warn('Pen texture not found, building pen with default material');
                this.buildPen();
            }
        );
    }
    
    buildPen() {
        this.createMaterials();
        
        const bodyGeometry = new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6);
        const bodyMesh = new THREE.Mesh(bodyGeometry, this.materials.body);
        bodyMesh.rotation.z = Math.PI / 2;
        this.add(bodyMesh);
        
        //tip 
        const tipGeometry = new THREE.ConeGeometry(0.015, 0.04, 6);
        const tipMesh = new THREE.Mesh(tipGeometry, this.materials.tip);
        tipMesh.rotation.z = -Math.PI / 2;
        tipMesh.position.x = 0.195;
        this.add(tipMesh);
        
   
        
        // cap 
        const capGeometry = new THREE.CylinderGeometry(0.018, 0.015, 0.03, 6);
        const capMesh = new THREE.Mesh(capGeometry, this.materials.body);
        capMesh.rotation.z = Math.PI / 2;
        capMesh.position.x = -0.19;
        this.add(capMesh);
        
        // clip
        const clipGeometry = new THREE.BoxGeometry(0.08, 0.015, 0.004);
        const clipMesh = new THREE.Mesh(clipGeometry, this.materials.clip);
        clipMesh.position.set(-0.14, 0.02, 0);
        this.add(clipMesh);
        
        this.position.set(-1.15, 1.095, 0.35);
        this.rotation.y = Math.PI / 3;
    }
    
    dispose() {
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
    }
}

MyPen.prototype.isGroup = true;
export { MyPen };
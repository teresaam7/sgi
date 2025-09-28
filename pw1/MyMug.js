import * as THREE from 'three';

/**
 * 3D mug with handle 
 */
class MyMug extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        // Material properties
        this.textureLoader = new THREE.TextureLoader();
        this.mugTexture = this.textureLoader.load('textures/starbucks.png');
        this.materials = {};
        
        // Meshes
        this.mugOuterMesh = null;
        this.mugInnerMesh = null;
        this.handleMesh = null;
        this.coffeeMesh = null;
    
        this.loadTextures();
    }

    loadTextures() {
        this.materials = {
            mug: new THREE.MeshStandardMaterial({ map: this.mugTexture, roughness: 0.4, metalness: 0.0, envMapIntensity: 1.0 }),
            mugInner: new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.BackSide }),
            handle: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.0, envMapIntensity: 1.0  }),
            coffee: new THREE.MeshStandardMaterial({ color: 0xb5651d }) 
        };
        this.buildMug();
    }

    buildMug() {
        // Mug outer wall
        const mugOuterGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.2, 32, 1, true, 0, Math.PI * 2);
        this.mugOuterMesh = new THREE.Mesh(mugOuterGeometry, this.materials.mug);
        this.mugOuterMesh.rotation.y = Math.PI ; 
        this.add(this.mugOuterMesh);

        // Mug inner wall
        const mugInnerGeometry = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 32, 1, true);
        this.mugInnerMesh = new THREE.Mesh(mugInnerGeometry, this.materials.mugInner);
        this.add(this.mugInnerMesh);

        // Mug bottom
        const bottomGeometry = new THREE.CircleGeometry(0.13, 32);
        const bottomMesh = new THREE.Mesh(bottomGeometry, this.materials.mug);
        bottomMesh.rotation.x = Math.PI / 2;
        bottomMesh.position.y = -0.1;
        this.add(bottomMesh);

        // Ring for the top of the mug
        const ringGeometry = new THREE.RingGeometry(0.11, 0.13, 32);
        const topRingMesh = new THREE.Mesh(ringGeometry, this.materials.mug);
        topRingMesh.rotation.x = -Math.PI / 2;
        topRingMesh.position.y = 0.1; 
        this.add(topRingMesh);

        // Coffee geometry 
        const coffeeGeometry = new THREE.CylinderGeometry(0.10, 0.10, 0.15, 32);
        this.coffeeMesh = new THREE.Mesh(coffeeGeometry, this.materials.coffee);
        this.coffeeMesh.position.y = -0.025; // Lower position for shorter coffee
        this.add(this.coffeeMesh);

        const handleGeometry = new THREE.TorusGeometry(0.075, 0.015, 16, 32, Math.PI); // Last parameter Math.PI for semi-circle
        this.handleMesh = new THREE.Mesh(handleGeometry, this.materials.handle);
        this.handleMesh.position.set(0.13, 0, 0);
        this.handleMesh.rotation.z = -Math.PI / 2; 
        this.add(this.handleMesh);
    }

}

export { MyMug };
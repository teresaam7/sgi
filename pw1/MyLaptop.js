import * as THREE from 'three';

/**
 * 3D laptop with rounded corners and improved design
 */
class MyLaptop extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        // Material properties
        this.screenTexture = null;
        this.materials = {};
        
        // Meshes
        this.screenMesh = null;
        this.baseMesh = null;
        
        this.loadTextures();
    }
    
    loadTextures() {
        const textureLoader = new THREE.TextureLoader();
        
        textureLoader.load(
            'textures/spotify.png',
            (texture) => {
                this.screenTexture = texture;
                this.screenTexture.wrapS = THREE.ClampToEdgeWrapping;
                this.screenTexture.wrapT = THREE.ClampToEdgeWrapping;
                this.buildLaptop();
            },
            undefined,
            (error) => {
                console.warn('Texture not found, using default screen');
                this.buildLaptop();
            }
        );
    }
    
    createRoundedBoxGeometry(width, height, depth, radius) {
        const shape = new THREE.Shape();
        const x = width / 2 - radius;
        const y = height / 2 - radius;
        
        shape.moveTo(-x, -y + radius);
        shape.lineTo(-x, y - radius);
        shape.quadraticCurveTo(-x, y, -x + radius, y);
        shape.lineTo(x - radius, y);
        shape.quadraticCurveTo(x, y, x, y - radius);
        shape.lineTo(x, -y + radius);
        shape.quadraticCurveTo(x, -y, x - radius, -y);
        shape.lineTo(-x + radius, -y);
        shape.quadraticCurveTo(-x, -y, -x, -y + radius);
        
        const extrudeSettings = {
            depth: depth,
            bevelEnabled: true,
            bevelSegments: 2,
            steps: 2,
            bevelSize: radius * 0.1,
            bevelThickness: radius * 0.1
        };
        
        return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }
    
    createMaterials() {
        this.materials = {
            body: new THREE.MeshStandardMaterial({
                color: 0xc0c0c0,
                metalness: 0.6,
                roughness: 0.2
            }),
            
            screen: this.screenTexture 
                ? new THREE.MeshBasicMaterial({ map: this.screenTexture })
                : new THREE.MeshBasicMaterial({ color: 0x001122 })
        };
    }
    
    buildLaptop() {
        this.createMaterials();
        this.buildBase();
        this.buildScreen();
        
        this.position.set(0, 1.05, 0); 
    }
    
    buildBase() {
        // Main laptop base with rounded corners
        const baseGeometry = this.createRoundedBoxGeometry(1.1, 0.8, 0.03, 0.05);
        this.baseMesh = new THREE.Mesh(baseGeometry, this.materials.body);
        this.baseMesh.rotation.x = -Math.PI / 2;
           
        this.add(this.baseMesh);
    }
    
    
    
    buildScreen() {
        // Screen bezel with rounded corners
        const screenGeometry = this.createRoundedBoxGeometry(1.1, 0.7, 0.02, 0.05);
        this.screenMesh = new THREE.Mesh(screenGeometry, this.materials.body);
        this.screenMesh.rotation.x = -Math.PI / 2;
        
        const screenSurfaceGeometry = new THREE.PlaneGeometry(0.9, 0.52);
        const screenSurface = new THREE.Mesh(screenSurfaceGeometry, this.materials.screen);
        
        // Position screen surface 
        screenSurface.position.z = 0.03;
        this.screenMesh.add(screenSurface);
        
        // Position screen
        this.screenMesh.position.set(0, 0.3, -0.48);
        this.screenMesh.rotation.x = -Math.PI * 0.12;
        
        this.add(this.screenMesh);
    }
    
    
    updatePosition(x, y, z) {
        this.position.set(x, y, z);
    }
    
    updateRotation(angle) {
        this.rotation.y = angle;
    }

    setPosition(x, y, z) {
        this.position.set(x, y, z);
    }

    moveBy(x, y, z) {
        this.position.x += x;
        this.position.y += y;
        this.position.z += z;
    }
    
    // Cleanup method
    dispose() {
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        });
    }
}

MyLaptop.prototype.isGroup = true;
export { MyLaptop };
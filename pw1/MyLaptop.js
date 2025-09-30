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
        this.keyboardTexture = null;
        this.materials = {};
        
        // Meshes
        this.screenMesh = null;
        this.baseMesh = null;
        this.keyboardSurface = null;
        
        this.loadTextures();
    }
    
    loadTextures() {
        const textureLoader = new THREE.TextureLoader();
        let texturesLoaded = 0;
        
        // Load screen texture
        textureLoader.load(
            'textures/spotify.png',
            (texture) => {
                this.screenTexture = texture;
                this.screenTexture.wrapS = THREE.ClampToEdgeWrapping;
                this.screenTexture.wrapT = THREE.ClampToEdgeWrapping;
                texturesLoaded++;
                if (texturesLoaded === 2) this.buildLaptop();
            },
            undefined,
            (error) => {
                console.warn('Screen texture not found, using default screen');
                texturesLoaded++;
                if (texturesLoaded === 2) this.buildLaptop();
            }
        );

        // Load keyboard texture
        textureLoader.load(
            'textures/keyboard.png',
            (texture) => {
                this.keyboardTexture = texture;
                this.keyboardTexture.wrapS = THREE.ClampToEdgeWrapping;
                this.keyboardTexture.wrapT = THREE.ClampToEdgeWrapping;
                texturesLoaded++;
                if (texturesLoaded === 2) this.buildLaptop();
            },
            undefined,
            (error) => {
                console.warn('Keyboard texture not found, using default keyboard');
                texturesLoaded++;
                if (texturesLoaded === 2) this.buildLaptop();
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
                : new THREE.MeshBasicMaterial({ color: 0x001122 }),
                
            keyboard: this.keyboardTexture
                ? new THREE.MeshStandardMaterial({ map: this.keyboardTexture })
                : new THREE.MeshStandardMaterial({ color: 0x333333 }),
                
            port: new THREE.MeshBasicMaterial({
                color: 0x000000
            })
        };
    }
    
    buildLaptop() {
        this.createMaterials();
        this.buildBase();
        this.buildScreen();
        
        this.position.set(0, 1.05, 0); 
    }
    
    buildBase() {
        const baseGeometry = this.createRoundedBoxGeometry(1.1, 0.8, 0.03, 0.05);
        this.baseMesh = new THREE.Mesh(baseGeometry, this.materials.body);
        this.baseMesh.rotation.x = -Math.PI / 2;

        // Charging port
        const chargingPortGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.03, 16);
        const chargingPort = new THREE.Mesh(chargingPortGeometry, this.materials.port);
        chargingPort.rotation.z = -Math.PI / 2; 
        chargingPort.position.set(-0.5, 0.25, 0.015); 
        this.baseMesh.add(chargingPort);
        
        // Keyboard surface
        const keyboardGeometry = new THREE.PlaneGeometry(0.92, 0.65);
        this.keyboardSurface = new THREE.Mesh(keyboardGeometry, this.materials.keyboard);
        this.keyboardSurface.rotation.x = 0; 
        this.keyboardSurface.position.y = 0.0151; 
        this.keyboardSurface.position.z = 0.04; 
        this.baseMesh.add(this.keyboardSurface);
           
        this.add(this.baseMesh);
    }
    
    buildScreen() {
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

        // Webcam
        const webcamGeometry = new THREE.SphereGeometry(0.01, 16, 16);
        const webcamMaterial = new THREE.MeshBasicMaterial({ color: 0x666f88});
        const webcamMesh = new THREE.Mesh(webcamGeometry, webcamMaterial);
        webcamMesh.position.set(0, 0.28, 0.02);
        this.screenMesh.add(webcamMesh);
        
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
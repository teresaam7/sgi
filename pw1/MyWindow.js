import * as THREE from 'three';

class MyWindow extends THREE.Object3D {
    constructor(app, landscapeTexture, width = 2, height = 2.5) {
        super();
        this.app = app;
        this.type = 'Group';
        
        // Window dimensions
        this.width = width;
        this.height = height;
        this.frameThickness = 0.07;
        this.frameDepth = 0.05;
        this.sillDepth = 0.5;
        this.sillHeight = 0.08;
        
        // Materials
        this.textureLoader = new THREE.TextureLoader();
        this.landscapeTexture = this.textureLoader.load(landscapeTexture);
        
        this.materials = {
            frame: new THREE.MeshStandardMaterial({ 
                color: 0xFFFFFF, 
                roughness: 0.2, 
                metalness: 0.3 
            }),
            glass: new THREE.MeshPhysicalMaterial({
                color: 0xFFFFFF, 
                transparent: true, 
                opacity: 0.3, 
                roughness: 0,
                transmission: 0.9,
                thickness: 0.05 
            }),
            landscape: new THREE.MeshStandardMaterial({ 
                map: this.landscapeTexture,
                side: THREE.DoubleSide 
            }),
            sill: new THREE.MeshStandardMaterial({ 
                color: 0xFFFFFF, 
                roughness: 0.3, 
                metalness: 0.1 
            })
        };
        
        this.buildWindow();
    }
    
    buildWindow() {
        // Landscape
        const landscapeScale = 3;
        const landscapeDistance = 1.3; 
        
        const landscapeGeometry = new THREE.PlaneGeometry(
            (this.width - 2 * this.frameThickness) * landscapeScale,
            (this.height - 2 * this.frameThickness) * landscapeScale
        );
        
        const landscapeMesh = new THREE.Mesh(landscapeGeometry, this.materials.landscape);
        landscapeMesh.position.z = -landscapeDistance;
        this.add(landscapeMesh);
        
        // Window Frame
        // Top frame
        const topFrameGeometry = new THREE.BoxGeometry(
            this.width, 
            this.frameThickness, 
            this.frameDepth
        );
        const topFrame = new THREE.Mesh(topFrameGeometry, this.materials.frame);
        topFrame.position.y = (this.height - this.frameThickness) / 2;
        this.add(topFrame);
        
        // Bottom frame
        const bottomFrame = new THREE.Mesh(topFrameGeometry, this.materials.frame);
        bottomFrame.position.y = -(this.height - this.frameThickness) / 2;
        this.add(bottomFrame);
        
        // Side frames
        const sideFrameGeometry = new THREE.BoxGeometry(
            this.frameThickness, 
            this.height, 
            this.frameDepth
        );
        
        // Left frame
        const leftFrame = new THREE.Mesh(sideFrameGeometry, this.materials.frame);
        leftFrame.position.x = -(this.width - this.frameThickness) / 2;
        this.add(leftFrame);
        
        // Right frame
        const rightFrame = new THREE.Mesh(sideFrameGeometry, this.materials.frame);
        rightFrame.position.x = (this.width - this.frameThickness) / 2;
        this.add(rightFrame);
        
        // Windowsill
        const sillGeometry = new THREE.BoxGeometry(
            this.width + this.frameThickness * 10,
            this.sillHeight,
            this.sillDepth
        );
        const sill = new THREE.Mesh(sillGeometry, this.materials.sill);
        sill.position.y = -(this.height/2 + this.sillHeight/2);
        sill.position.z = this.sillDepth/2 - this.frameDepth/2;
        this.add(sill);
    }
}

export { MyWindow };
import * as THREE from 'three';

/**
 * A framed painting with a 3D frame
 */
class MyPainting extends THREE.Object3D {
    constructor(app, texture, width = 1, height = 0.7) {
        super();
        this.app = app;
        this.type = 'Group';
        
        // Frame dimensions
        this.width = width;
        this.height = height;
        this.frameThickness = 0.07;
        this.frameDepth = 0.05;
        
        // Materials
        this.textureLoader = new THREE.TextureLoader();
        this.paintingTexture = this.textureLoader.load(texture);
        
        this.materials = {
            frame: new THREE.MeshStandardMaterial({ color: 0xFFD700, roughness: 0.2, metalness: 0.8 }),
            painting: new THREE.MeshStandardMaterial({ map: this.paintingTexture, roughness: 0.5, metalness: 0.3})
        };

        this.buildFrame();
    }

    buildFrame() {
        // Painting
        const paintingGeometry = new THREE.PlaneGeometry(
            this.width - 2 * this.frameThickness, 
            this.height - 2 * this.frameThickness
        );
        const paintingMesh = new THREE.Mesh(paintingGeometry, this.materials.painting);
        paintingMesh.position.z = -this.frameDepth/2;
        this.add(paintingMesh);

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

        // Frames on the sides
        const sideFrameGeometry = new THREE.BoxGeometry(this.frameThickness, this.height, this.frameDepth );
        // Left frame
        const leftFrame = new THREE.Mesh(sideFrameGeometry, this.materials.frame);
        leftFrame.position.x = -(this.width - this.frameThickness) / 2;
        this.add(leftFrame);

        // Right frame
        const rightFrame = new THREE.Mesh(sideFrameGeometry, this.materials.frame);
        rightFrame.position.x = (this.width - this.frameThickness) / 2;
        this.add(rightFrame);
    
    }
}

export { MyPainting };
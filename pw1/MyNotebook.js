import * as THREE from 'three';

/**
 *  notebook 
 */
class MyNotebook extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        // Material properties
        this.materials = {};
        
        // Meshes
        this.leftPageMesh = null;
        this.rightPageMesh = null;
        
        this.buildNotebook();
    }
    
    createMaterials() {
        this.materials = {
            pages: new THREE.MeshStandardMaterial({
                color: 0xfff8dc, 
                roughness: 0.8,
                metalness: 0.0,
                side: THREE.DoubleSide
            })
        };
    }
    
    buildNotebook() {
        this.createMaterials();
        this.buildNotebookCover();
        this.buildOpenPages();
        
        this.position.set(-0.95, 1.06, 0.4);
        this.rotation.y = Math.PI / 20; 
    }

    buildNotebookCover() {
        const coverWidth = 0.85; 
        const coverHeight = 0.04; 
        const coverDepth = 0.65; 

        const coverGeometry = new THREE.BoxGeometry(coverWidth, coverHeight, coverDepth);
        const coverMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513, 
            roughness: 0.6,
            metalness: 0.2
        });

        this.coverMesh = new THREE.Mesh(coverGeometry, coverMaterial);

        this.coverMesh.position.set(0, -coverHeight / 2, 0);

        this.add(this.coverMesh);

    }
    
    buildOpenPages() {
        // Left side 
        const leftPageGeometry = new THREE.BoxGeometry(0.4, 0.03, 0.6);
        this.leftPageMesh = new THREE.Mesh(leftPageGeometry, this.materials.pages);
        this.leftPageMesh.position.set(-0.2, 0, 0);
        this.add(this.leftPageMesh);
        
        // Right side
        const rightPageGeometry = new THREE.BoxGeometry(0.4, 0.05, 0.6);
        this.rightPageMesh = new THREE.Mesh(rightPageGeometry, this.materials.pages);
        this.rightPageMesh.position.set(0.2, 0, 0);
        this.add(this.rightPageMesh);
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

MyNotebook.prototype.isGroup = true;
export { MyNotebook };
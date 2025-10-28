import * as THREE from 'three';

class Submarine extends THREE.Object3D {
    constructor() {
        super();
  
        this.materials = {};

        this.createMaterials();

        this.buildSubmarine();
    }
    
    createMaterials() {
        this.materials = {
            base: new THREE.MeshStandardMaterial({color: 0x2c3e50, metalness: 0.8, roughness: 0.2})
        };
    }

    
    buildSubmarine() {
        this.createMaterials();
        
        // Main body - horizontal capsule 
        const bodyMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x888888,
        metalness: 0.7,
        roughness: 0.3
        });
        
        // Center cylinder
        const bodyGeometry = new THREE.CylinderGeometry(0.5, 0.5, 3, 16);
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.rotation.z = Math.PI / 2;
        this.add(body);
        
        // Front sphere cap
        const frontCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 16),
        bodyMaterial
        );
        frontCap.position.x = 1.5;
        this.add(frontCap);
        
        // Rear sphere cap
        const rearCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 16),
        bodyMaterial
        );
        rearCap.position.x = -1.5;
        this.add(rearCap);

        // Hatch - vertical cylinder
        const hatchGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.8, 8);
        const hatchMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x666666,
        metalness: 0.7,
        roughness: 0.3
        });
        const hatch = new THREE.Mesh(hatchGeometry, hatchMaterial);
        hatch.position.set(0, 0.9, 0);
        this.add(hatch);

        // Periscope - L-shaped tube
        const periscopeVertical = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x555555 })
        );
        periscopeVertical.position.set(0, 1.6, 0);
        this.add(periscopeVertical);

        const periscopeHorizontal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x555555 })
        );
        periscopeHorizontal.rotation.z = Math.PI / 2;
        periscopeHorizontal.position.set(0.3, 2.2, 0);
        this.add(periscopeHorizontal);

        // Periscope lens
        const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshStandardMaterial({ 
            color: 0x000000,
            metalness: 0.9,
            roughness: 0.1
        })
        );
        lens.position.set(0.6, 2.2, 0);
        this.add(lens);

        this.position.set(0.8, 0.98, -0.6);
        //this.scale.set(1.5, 1.5, 1.5);
        //this.rotation.y = -Math.PI / 2;
    }
}

export { Submarine };
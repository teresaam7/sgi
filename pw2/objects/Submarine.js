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
            body: new THREE.MeshStandardMaterial({color: 0x888888, metalness: 0.7, roughness: 0.3}),
            glass: new THREE.MeshPhysicalMaterial({color: 0x1e90ff, transparent: true, opacity: 0.4, 
                                metalness: 0.1, roughness: 0.1, transmission: 0.6, thickness: 0.5}),

            // Window
            ring: new THREE.MeshStandardMaterial({color: 0x808080, metalness: 0.7, roughness: 0.3}),
            ringBorder: new THREE.MeshStandardMaterial({color: 0x707070, metalness: 0.8, roughness: 0.2}),
            screw: new THREE.MeshStandardMaterial({color: 0x404040, metalness: 0.9, roughness: 0.3}),
        };
    }

    buildBody() {
        // Main body - horizontal capsule 
        const frontBodyGeometry = new THREE.CylinderGeometry(1.2, 1, 4, 32);
        const frontBody = new THREE.Mesh(frontBodyGeometry, this.materials.body);
        frontBody.rotation.z = Math.PI / 2;
        frontBody.position.x = 1;
        this.add(frontBody);

        const rearBodyGeometry = new THREE.CylinderGeometry(0.6, 1.2, 2, 32);
        const rearBody = new THREE.Mesh(rearBodyGeometry, this.materials.body);
        rearBody.rotation.z = Math.PI / 2;
        rearBody.position.x = -2;
        this.add(rearBody);
        
        // Front sphere cap
        const frontCapGeometry = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2); 
        const frontCap = new THREE.Mesh(frontCapGeometry, this.materials.glass);
        frontCap.position.x = 3;
        frontCap.scale.set(1, 1.25, 1);
        frontCap.rotation.z = -Math.PI / 2;
        this.add(frontCap);
    }


    buildScrew(x, y, windowGroup) {
        // Body
        const screwBodyGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.25, 16);
        const screwBody = new THREE.Mesh(screwBodyGeometry, this.materials.screw);
        screwBody.position.set(x, y, 0);
        screwBody.rotation.x = Math.PI / 2;
        windowGroup.add(screwBody);

        // Head
        const screwHeadGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16);
        const screwHead = new THREE.Mesh(screwHeadGeometry,  this.materials.screw);
        screwHead.position.set(x, y, 0.125);
        screwHead.rotation.x = Math.PI / 2;
        windowGroup.add(screwHead);

        // Slot
        const slotGeometry = new THREE.BoxGeometry(0.15, 0.02, 0.04);
        const slotMaterial = new THREE.MeshStandardMaterial({color: 0x202020});
        const slot = new THREE.Mesh(slotGeometry, slotMaterial);
        slot.position.set(x, y, 0.16);
        windowGroup.add(slot);
    }


    buildSmallWindow() {
        const windowGroup = new THREE.Group();

        // Exterior ring - gray
        const outerRingGeometry = new THREE.RingGeometry(1.5, 2, 64);
        const outerRing = new THREE.Mesh(outerRingGeometry, this.materials.ring);
        windowGroup.add(outerRing);

        // Border ring
        const borderGeometry = new THREE.CylinderGeometry(2, 2, 0.3, 64, 1, true);
        const border = new THREE.Mesh(borderGeometry, this.materials.ringBorder);
        border.rotation.x = Math.PI / 2;
        windowGroup.add(border);

        // Glass
        const glassGeometry = new THREE.CircleGeometry(1.5, 64);
        const glass = new THREE.Mesh(glassGeometry, this.materials.glass);
        glass.position.z = 0.05;
        windowGroup.add(glass);


        // Screws
        const screwPositions = 8;
        const screwRadius = 1.75;

        for (let i = 0; i < screwPositions; i++) {
            const angle = (i / screwPositions) * Math.PI * 2;
            const x = Math.cos(angle) * screwRadius;
            const y = Math.sin(angle) * screwRadius;

            this.buildScrew(x, y, windowGroup);
        }

        windowGroup.position.set(0, 0, 0.5);
        windowGroup.scale.set(0.1, 0.1, 0.1);
        this.add(windowGroup);
    }

    
    buildSubmarine() {
        this.createMaterials();

        this.buildBody();

        this.buildSmallWindow();
    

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
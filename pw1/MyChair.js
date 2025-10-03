import * as THREE from 'three';

class MyChair extends THREE.Object3D {

    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        this.chairMaterial = new THREE.MeshStandardMaterial({color: 0xdc143c,      roughness: 0.3,      metalness: 0.0,});
        this.loadTexture();
    }

    buildChair() {
        // Materials
        const blackMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x1a1a1a,
            shininess: 60
        });

        // Star base with wheels
        const starBase = this.createBaseWithWheels(blackMaterial);
        this.add(starBase);

        // Cylinder
        const hydraulicGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16);
        const hydraulic = new THREE.Mesh(hydraulicGeo, blackMaterial);
        hydraulic.position.y = 0.25;
        this.add(hydraulic);

        // Connector between cylinder and seat
        const connectorGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.08, 8);
        const connector = new THREE.Mesh(connectorGeo, blackMaterial);
        connector.position.y = 0.54;
        this.add(connector);

        // Seat
        const seatGroup = new THREE.Group();
        
        // Seat base (flat part)
        const seatBaseGeo = new THREE.BoxGeometry(0.55, 0.1, 0.55);
        const seatBase = new THREE.Mesh(seatBaseGeo, this.chairMaterial);
        seatBase.position.y = 0;
        seatGroup.add(seatBase);
        
        // Raised seat sides (ergonomic)
        const seatSideGeo = new THREE.BoxGeometry(0.12, 0.2, 0.5);
        const seatLeft = new THREE.Mesh(seatSideGeo, this.chairMaterial);
        seatLeft.position.set(-0.32, 0.05, 0);
        seatLeft.rotation.z = -0.3;
        seatGroup.add(seatLeft);
        
        const seatRight = new THREE.Mesh(seatSideGeo, this.chairMaterial);
        seatRight.position.set(0.32, 0.05, 0);
        seatRight.rotation.z = 0.3;
        seatGroup.add(seatRight);
        
        // Raised seat front
        const seatFrontGeo = new THREE.BoxGeometry(0.4, 0.15, 0.1);
        const seatFront = new THREE.Mesh(seatFrontGeo, this.chairMaterial);
        seatFront.position.set(0, 0, 0.25);
        seatFront.rotation.x = 0.2;
        seatGroup.add(seatFront);
        
        seatGroup.position.y = 0.65;
        this.add(seatGroup);

        // backrest
        const backrestGroup = new THREE.Group();
        
        // Central part of backrest
        const backCenterGeo = new THREE.BoxGeometry(0.4, 0.85, 0.12);
        const backCenter = new THREE.Mesh(backCenterGeo, this.chairMaterial);
        backCenter.position.set(0, 0.5, 0);
        backrestGroup.add(backCenter);
        
        // Backrest sides (wings)
        const backWingGeo = new THREE.BoxGeometry(0.15, 0.7, 0.15);
        const backWingLeft = new THREE.Mesh(backWingGeo, this.chairMaterial);
        backWingLeft.position.set(-0.3, 0.45, 0.02);
        backWingLeft.rotation.y = 0.4;
        backrestGroup.add(backWingLeft);
        
        const backWingRight = new THREE.Mesh(backWingGeo, this.chairMaterial);
        backWingRight.position.set(0.3, 0.45, 0.02);
        backWingRight.rotation.y = -0.4;
        backrestGroup.add(backWingRight);
        
        // Headrest
        const headrestGeo = new THREE.BoxGeometry(0.35, 0.2, 0.12);
        const headrest = new THREE.Mesh(headrestGeo, this.chairMaterial);
        headrest.position.set(0, 0.95, 0.02);
        headrest.rotation.x = -0.15;
        backrestGroup.add(headrest);
        
        // Lumbar support
        const lumbarGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16);
        const lumbar = new THREE.Mesh(lumbarGeo, blackMaterial);
        lumbar.rotation.x = Math.PI / 2;
        lumbar.position.set(0, 0.3, -0.08);
        backrestGroup.add(lumbar);
        
        backrestGroup.position.set(0, 0.65, -0.25);
        backrestGroup.rotation.x = 0.1;
        this.add(backrestGroup);

        // armrests
        // Vertical support
        const armSupportGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8);
        
        const armSupportLeft = new THREE.Mesh(armSupportGeo, blackMaterial);
        armSupportLeft.position.set(-0.35, 0.8, 0);
        this.add(armSupportLeft);
        
        const armSupportRight = new THREE.Mesh(armSupportGeo, blackMaterial);
        armSupportRight.position.set(0.35, 0.8, 0);
        this.add(armSupportRight);
        
        // Armrest pad
        const armPadGeo = new THREE.BoxGeometry(0.12, 0.04, 0.25);
        
        const armPadLeft = new THREE.Mesh(armPadGeo, blackMaterial);
        armPadLeft.position.set(-0.35, 0.98, 0.05);
        this.add(armPadLeft);
        
        const armPadRight = new THREE.Mesh(armPadGeo, blackMaterial);
        armPadRight.position.set(0.35, 0.98, 0.05);
        this.add(armPadRight);

        this.position.set(0, 0, 1.5);
        this.rotation.y = Math.PI; 
    }

    loadTexture() {
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(
            'textures/chair.png',
            (texture) => {
                // Configure a textura para repetir
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.repeat.set(5, 5); // Ajusta estes números para controlar quantas vezes a textura se repete
                
                // Configurações para melhorar a aparência da textura
                texture.encoding = THREE.sRGBEncoding;  // Melhor reprodução de cores
                
                // Aplica a textura ao material
                this.chairMaterial.map = texture;
                this.chairMaterial.needsUpdate = true;
                
                this.buildChair();
            },
            undefined,
            (error) => {
                console.warn('Chair texture not found, using default material');
                this.buildChair();
            }
        );
    }

    createBaseWithWheels(material) {
        const base = new THREE.Group();
        const numArms = 5;
        const armLength = 0.4;
        const wheelRadius = 0.06;
        
        for (let i = 0; i < numArms; i++) {
            const angle = (i / numArms) * Math.PI * 2;
            const armGroup = new THREE.Group();
            
            // main arm
            const arm = new THREE.Mesh(
                new THREE.CylinderGeometry(0.04, 0.06, armLength, 8),
                material
            );
            arm.position.set(0, 0, 0);
            arm.rotation.z = Math.PI / 2;
            armGroup.add(arm);
            
            // Wheel
            const wheel = new THREE.Mesh(
                new THREE.SphereGeometry(wheelRadius, 8, 8),
                material
            );
            wheel.position.set(armLength/2, 0, 0);
            armGroup.add(wheel);
            
            // Connector sphere between arm and wheel
            const connector = new THREE.Mesh(
                new THREE.SphereGeometry(0.06, 8, 8),
                material
            );
            connector.position.set(armLength/2, 0, 0);
            armGroup.add(connector);
            
            // Position and rotate the entire arm group
            armGroup.position.set(Math.sin(angle) * 0.15, wheelRadius, Math.cos(angle) * 0.15);
            armGroup.rotation.y = angle;
            base.add(armGroup);
        }
        return base;
    }
}
export { MyChair };
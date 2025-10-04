import * as THREE from 'three';

export class MyLofiGirl extends THREE.Object3D {
    constructor() {
        super();
        this.createLofiGirl();
        this.position.set(-1.5, 0.85, -0.5);
        this.rotation.y = Math.PI / 6;
    }

    createLofiGirl() {
        // === CORES ===
        const skinColor = 0xffdbac;
        const hairColor = 0x482923;
        const hoodieColor = 0xF65E53; // Laranja queimado
        const jacketColor = 0x094E41; // Verde casaco
        const pantsColor = 0x4a5568;

        // === CABEÇA ===
        const headGeometry = new THREE.SphereGeometry(0.25, 32, 32);
        const headMaterial = new THREE.MeshPhongMaterial({ color: skinColor });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.set(0, 1.5, 0);
        head.scale.set(1, 1.1, 0.95);
        this.add(head);

        // === CABELO ===
        const hairMaterial = new THREE.MeshPhongMaterial({ color: hairColor });

        // Tampa traseira/cima
        const topHairGeometry = new THREE.SphereGeometry(0.28, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const topHair = new THREE.Mesh(topHairGeometry, hairMaterial);
        topHair.position.set(0, 1.5, 0);
        topHair.scale.set(1, 1.1, 1);
        this.add(topHair);

        // Coque
        const bunGeometry = new THREE.SphereGeometry(0.15, 16, 16);
        const bun = new THREE.Mesh(bunGeometry, hairMaterial);
        bun.position.set(0, 1.7, -0.1);
        this.add(bun);

        // Scrunchie (elástico de cabelo)
        const scrunchieGeometry = new THREE.TorusGeometry(0.18, 0.02, 30, 50);
        const scrunchieMaterial = new THREE.MeshPhongMaterial({ color: 0x2e8b57 }); // Verde
        const scrunchie = new THREE.Mesh(scrunchieGeometry, scrunchieMaterial);
        scrunchie.position.copy(bun.position);
        scrunchie.rotation.x = Math.PI / 3;
        this.add(scrunchie);

        // Parte de baixo do cabelo
        const bottomHairGeometry = new THREE.SphereGeometry(0.25, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const bottomHair = new THREE.Mesh(bottomHairGeometry, hairMaterial);
        bottomHair.position.set(0, 1.5, -0.15);
        bottomHair.rotation.x = Math.PI;
        this.add(bottomHair);
        
        // Tampa para o buraco do cabelo
        const hairCapGeometry = new THREE.CircleGeometry(0.28, 32);
        const hairCap = new THREE.Mesh(hairCapGeometry, hairMaterial);
        hairCap.position.set(0, 1.5, -0.15);
        hairCap.rotation.x = -Math.PI / 2;
        this.add(hairCap);

        // Laterais
        const sideHairGeometry = new THREE.BoxGeometry(0.15, 0.3, 0.1);
        const leftHair = new THREE.Mesh(sideHairGeometry, hairMaterial);
        leftHair.position.set(-0.22, 1.45, 0.05);
        this.add(leftHair);

        const rightHair = leftHair.clone();
        rightHair.position.x = 0.22;
        this.add(rightHair);

        // Franja
        const bangGeometry = new THREE.BoxGeometry(0.45, 0.15, 0.1);
        const bangs = new THREE.Mesh(bangGeometry, hairMaterial);
        bangs.position.set(0, 1.55, 0.22);
        this.add(bangs);

        // === HEADPHONES ===
        const headphoneMaterial = new THREE.MeshPhongMaterial({ color: 0xA6644E });
        const redDetailMaterial = new THREE.MeshPhongMaterial({ color: 0xDC143C});

        // Bandolete principal (meio torus)
        const headbandGeometry = new THREE.TorusGeometry(0.3, 0.03, 12, 40, Math.PI);
        const headband = new THREE.Mesh(headbandGeometry, headphoneMaterial);
        headband.position.set(0, 1.6, 0);
        headband.rotation.z = Math.PI * 2;
        headband.scale.set(1, 0.7, 1);
        this.add(headband);

        // Ear cups
        const cupGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 20);
        const leftCup = new THREE.Mesh(cupGeometry, headphoneMaterial);
        leftCup.position.set(-0.3, 1.5, 0);
        leftCup.rotation.z = Math.PI / 2;
        this.add(leftCup);

        // Borda vermelha para ear cup esquerdo
        const redBorderGeometry = new THREE.TorusGeometry(0.12, 0.015, 16, 32);
        const leftBorder = new THREE.Mesh(redBorderGeometry, redDetailMaterial);
        leftBorder.position.copy(leftCup.position);
        leftBorder.rotation.y = Math.PI / 2;
        this.add(leftBorder);

        const rightCup = leftCup.clone();
        rightCup.position.x = 0.3;
        this.add(rightCup);

        // Borda vermelha para ear cup direito
        const rightBorder = leftBorder.clone();
        rightBorder.position.x = 0.3;
        this.add(rightBorder);

        // === PESCOÇO ===
        const neckGeometry = new THREE.CylinderGeometry(0.08, 0.09, 0.15, 16);
        const neck = new THREE.Mesh(neckGeometry, headMaterial);
        neck.position.set(0, 1.28, 0);
        this.add(neck);

        // === GRUPO CORPO (torso + braços) ===
        const bodyGroup = new THREE.Group();
        this.add(bodyGroup);

        // Hoodie (torso principal) - forma mais anatômica
        const hoodieMaterial = new THREE.MeshPhongMaterial({ color: hoodieColor });
        
        // Torso hoodie - usando cilindro tapado com escala anatômica
        const hoodieTorsoGeometry = new THREE.CylinderGeometry(0.2, 0.22, 0.5, 16);
        const hoodieTorso = new THREE.Mesh(hoodieTorsoGeometry, hoodieMaterial);
        hoodieTorso.position.set(0, 0.95, 0);
        hoodieTorso.scale.set(1, 1, 0.75);
        bodyGroup.add(hoodieTorso);
        
        // Capuz atrás
        const hoodGeometry = new THREE.SphereGeometry(0.25, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const hood = new THREE.Mesh(hoodGeometry, hoodieMaterial);
        hood.scale.set(1.1, 1, 0.5);
        hood.position.set(0, 1.2, -0.15);
        bodyGroup.add(hood);

        // Casaco verde por cima com textura de tecido
        const jacketCanvas = document.createElement('canvas');
        jacketCanvas.width = 256;
        jacketCanvas.height = 256;
        const jacketCtx = jacketCanvas.getContext('2d');
        jacketCtx.fillStyle = '#2e8b57';
        jacketCtx.fillRect(0, 0, 256, 256);
        
        // Textura de tecido
        for (let i = 0; i < 256; i += 2) {
            for (let j = 0; j < 256; j += 2) {
                const noise = Math.random() * 15 - 7.5;
                jacketCtx.fillStyle = `rgb(${46 + noise}, ${139 + noise}, ${87 + noise})`;
                jacketCtx.fillRect(i, j, 2, 2);
            }
        }
        
        const jacketTexture = new THREE.CanvasTexture(jacketCanvas);
        const jacketMaterial = new THREE.MeshStandardMaterial({ 
            color: jacketColor,
            map: jacketTexture,
            roughness: 0.85,
            metalness: 0.1
        });
        
        // Casaco - forma mais larga e anatômica
        const jacketGeometry = new THREE.CylinderGeometry(0.23, 0.25, 0.52, 16);
        const jacket = new THREE.Mesh(jacketGeometry, jacketMaterial);
        jacket.position.set(0, 0.95, 0);
        jacket.scale.set(1, 1, 0.8);
        bodyGroup.add(jacket);
        
        // Gola do casaco
        const collarGeometry = new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI);
        const collar = new THREE.Mesh(collarGeometry, jacketMaterial);
        collar.position.set(0, 1.2, 0.05);
        collar.rotation.x = Math.PI / 2;
        bodyGroup.add(collar);

        // === BRAÇOS ===
        const upperArmGeometry = new THREE.CylinderGeometry(0.07, 0.07, 0.35, 16);
        const forearmGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 16);
        const handGeometry = new THREE.SphereGeometry(0.06, 16, 16);

        // Esquerdo
        const leftUpperArm = new THREE.Mesh(upperArmGeometry, jacketMaterial);
        leftUpperArm.position.set(-0.3, 1, 0);
        leftUpperArm.rotation.z = -Math.PI / 6;
        bodyGroup.add(leftUpperArm);

        const leftForearm = new THREE.Mesh(forearmGeometry, hoodieMaterial);
        leftForearm.position.set(-0.32, 0.75, 0.1);
        leftForearm.rotation.z = Math.PI / 3;
        leftForearm.rotation.x = -Math.PI / 6;
        bodyGroup.add(leftForearm);

        const leftHand = new THREE.Mesh(handGeometry, headMaterial);
        leftHand.position.set(-0.2, 0.7, 0.18);
        leftHand.scale.set(1.2, 1.5, 1);
        bodyGroup.add(leftHand);

        // Direito
        const rightUpperArm = new THREE.Mesh(upperArmGeometry, jacketMaterial);
        rightUpperArm.position.set(0.3, 1, 0);
        rightUpperArm.rotation.z = Math.PI / 6;
        bodyGroup.add(rightUpperArm);

        const rightForearm = new THREE.Mesh(forearmGeometry, hoodieMaterial);
        rightForearm.position.set(0.3, 0.8, 0.12);
        rightForearm.rotation.z = -Math.PI / 2.5;
        rightForearm.rotation.x = -Math.PI / 4;
        bodyGroup.add(rightForearm);

        const rightHand = new THREE.Mesh(handGeometry, headMaterial);
        rightHand.position.set(0.2, 0.75, 0.2);
        rightHand.scale.set(1.2, 1.5, 1);
        bodyGroup.add(rightHand);

        // === PERNAS ===
        const pantsMaterial = new THREE.MeshPhongMaterial({ color: pantsColor });
        const thighGeometry = new THREE.CylinderGeometry(0.09, 0.08, 0.4, 16);
        const shinGeometry = new THREE.CylinderGeometry(0.07, 0.06, 0.4, 16);
        const footGeometry = new THREE.BoxGeometry(0.1, 0.06, 0.18);
        const shoeMaterial = new THREE.MeshPhongMaterial({ color: 0x1a1a1a });

        // Coxas
        const leftThigh = new THREE.Mesh(thighGeometry, pantsMaterial);
        leftThigh.position.set(-0.12, 0.55, 0);
        leftThigh.rotation.x = Math.PI / 2.2;
        this.add(leftThigh);

        const rightThigh = leftThigh.clone();
        rightThigh.position.x = 0.12;
        this.add(rightThigh);

        // Canela
        const leftShin = new THREE.Mesh(shinGeometry, pantsMaterial);
        leftShin.position.set(-0.12, 0.4, 0.2);
        this.add(leftShin);

        const rightShin = leftShin.clone();
        rightShin.position.x = 0.12;
        this.add(rightShin);

        // Sapatos
        const leftFoot = new THREE.Mesh(footGeometry, shoeMaterial);
        leftFoot.position.set(-0.12, 0.2, 0.3);
        this.add(leftFoot);

        const rightFoot = leftFoot.clone();
        rightFoot.position.x = 0.12;
        this.add(rightFoot);
    }
}
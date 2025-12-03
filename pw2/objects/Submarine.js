import * as THREE from 'three';
import { WindowVideoCircle} from './VideoTexture.js';
import { ShieldEffect } from './ShieldEffect.js';

class Submarine extends THREE.Object3D {
    constructor(camera) {
        super();
        this.materials = {};

        this.camera = camera;
        this.cameraOffset = new THREE.Vector3(3.5, 0, 0);

        // Velocity
        this.forwardSpeed = 0;
        this.verticalSpeed = 0;
        this.horizontalAngle = 0;
        
        this.maxForwardSpeed = 0.1;
        this.maxVerticalSpeed = 0.1;
        this.acceleration = 0.003;
        this.friction = 0.98;
        this.turnSpeed = 0.02;

        this.warningLightTime = 0;
        this.warningLightSpeed = 0.035;

        // Controles
        this.keys = {};
        this._onKeyDown = this.onKeyDown.bind(this);
        this._onKeyUp = this.onKeyUp.bind(this);
        this.connectControls();

        this.createTextures();
        this.createMaterials();
        this.createSharedGeometries();

        this.buildSubmarine();
        this.createFrontSpotlight();
        this.createShieldEffect();
        this.enableShadows();
    }


    createTextures() {
        const textureLoader = new THREE.TextureLoader();
    
        const metalTexture = textureLoader.load('textures/metal.jpg');
        metalTexture.wrapS = THREE.RepeatWrapping;
        metalTexture.wrapT = THREE.RepeatWrapping;
        metalTexture.repeat.set(1, 1);
        
        const metalAgedTexture = textureLoader.load('textures/metal_aged.jpg');
        metalAgedTexture.wrapS = THREE.RepeatWrapping;
        metalAgedTexture.wrapT = THREE.RepeatWrapping;
        metalAgedTexture.repeat.set(1, 1);
        
        this.textures = {
            metal: metalTexture,
            metalAged: metalAgedTexture
        };
    }

    createMaterials() {
        this.materials = {
            body: new THREE.MeshStandardMaterial({color: 0XFDD017, metalness: 0.2, roughness: 0.4, map: this.textures.metal}),
            glass: new THREE.MeshPhysicalMaterial({color: 0x1e90ff, transparent: true, opacity: 0.4, 
                                                        metalness: 0.1, roughness: 0.1, transmission: 0.6, thickness: 0.5}),
            glassIn: new THREE.MeshPhysicalMaterial({color: 0x1e90ff, transparent: true, opacity: 0.4, 
                                                        metalness: 0.1, roughness: 0.1, athickness: 0.5}),

            // Window
            ring: new THREE.MeshStandardMaterial({color: 0xD3D3D3, metalness: 0.7, roughness: 0.3, map: this.textures.metalAged}),
            ringBorder: new THREE.MeshStandardMaterial({color: 0xD3D3D3, metalness: 0.8, roughness: 0.2, map: this.textures.metalAged}),
            screw: new THREE.MeshStandardMaterial({color: 0x404040, metalness: 0.9, roughness: 0.3, map: this.textures.metalAged}),
        };
    }

    createSharedGeometries() {
        this.sharedGeometries = {
            screwHead: new THREE.CylinderGeometry(0.12, 0.12, 0.08, 6, 1, true),
            screwCap: new THREE.CircleGeometry(0.12, 6)
        };
    }

    
    // Building functions 
    buildBody() {
        // Main body 
        const frontBodyGeometry = new THREE.CylinderGeometry(1.2, 1, 4, 16, 1, true);
        const frontBody = new THREE.Mesh(frontBodyGeometry, this.materials.body);
        frontBody.rotation.z = Math.PI / 2;
        frontBody.position.x = 1;
        this.add(frontBody);

        // Back body 
        const backBodyGeometry = new THREE.CylinderGeometry(0.6, 1.2, 2, 16);
        const uvAttribute = backBodyGeometry.attributes.uv;
        for (let i = 0; i < uvAttribute.count; i++) {
            const v = uvAttribute.getY(i);
            uvAttribute.setY(i, 1 - v);
        }
        uvAttribute.needsUpdate = true;
        
        const backBody = new THREE.Mesh(backBodyGeometry, this.materials.body);
        backBody.rotation.z = Math.PI / 2;
        backBody.position.x = -2;
        this.add(backBody);
        
        // Front window
        const window = this.buildBigWindow();
        this.add(window);
    }

    buildBigWindow() {
        const windowGroup = new THREE.Group();

        const frontWindowGeometry = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); 
        const frontWindow = new THREE.Mesh(frontWindowGeometry, this.materials.glass);
        frontWindow.position.x = 3;
        frontWindow.scale.set(1, 1.25, 1);
        frontWindow.rotation.z = -Math.PI / 2;
        windowGroup.add(frontWindow);

        const innerGeometry = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        innerGeometry.scale(-1, 1.25, 1);
        const innerGlass = new THREE.Mesh(innerGeometry, this.materials.glassIn);
        innerGlass.position.x = 3;
        innerGlass.rotation.z = -Math.PI / 2;
        windowGroup.add(innerGlass);
        
        this.buildFrontWindowRing(windowGroup);
        return windowGroup;
    }

    buildFrontWindowRing(windowGroup) { 
        // Front window ring
        const outerRingGeometry = new THREE.CircleGeometry(1.1, 32);
        const outerRing = new THREE.Mesh(outerRingGeometry, this.materials.ring);
        outerRing.position.x = 3.05;
        outerRing.rotation.y = Math.PI / 2;
        outerRing.rotation.z = -Math.PI / 2;
        windowGroup.add(outerRing);
        
        const outerRingGeometry2 = new THREE.RingGeometry(1, 1.1, 32);
        const outerRing2 = new THREE.Mesh(outerRingGeometry2, this.materials.ring);
        outerRing2.position.x = 2.95;
        outerRing2.rotation.y = -Math.PI / 2;
        windowGroup.add(outerRing2);

        const borderGeometry = new THREE.CylinderGeometry(1.1, 1.1, 0.15, 32, 1, true);
        const border = new THREE.Mesh(borderGeometry, this.materials.ringBorder);
        border.position.x = 3;
        border.rotation.z = Math.PI / 2;
        windowGroup.add(border);

        const screwPositions = 12;
        const screwRadius = 1.1;
        const screwScale = 0.35;

        // Create instanced meshes for screw components
        const headInstance = new THREE.InstancedMesh(this.sharedGeometries.screwHead, this.materials.screw, screwPositions);
        const capInstance = new THREE.InstancedMesh(this.sharedGeometries.screwCap, this.materials.screw, screwPositions);

        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3();
        const quaternion = new THREE.Quaternion();
        const scaleVec = new THREE.Vector3(screwScale, screwScale, screwScale);
        const lookAtTarget = new THREE.Vector3(3, 0, 0);

        for (let i = 0; i < screwPositions; i++) {
            const angle = (i / screwPositions) * Math.PI * 2;
            const y = Math.cos(angle) * screwRadius;
            const z = Math.sin(angle) * screwRadius;

            position.set(3, y, z);

            // Calculate rotation to look at center
            const tempObj = new THREE.Object3D();
            tempObj.position.copy(position);
            tempObj.lookAt(lookAtTarget);
            tempObj.rotateY(Math.PI);
            quaternion.copy(tempObj.quaternion);

            const headQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
            );
            const headOffset = new THREE.Vector3(0, 0, 0.06).applyQuaternion(quaternion);
            const headPos = position.clone().add(headOffset.multiplyScalar(screwScale));
            matrix.compose(headPos, headQuat, scaleVec);
            headInstance.setMatrixAt(i, matrix);

            const capQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))
            );
            const capOffset = new THREE.Vector3(0, 0, 0.1).applyQuaternion(quaternion);
            const capPos = position.clone().add(capOffset.multiplyScalar(screwScale));
            matrix.compose(capPos, capQuat, scaleVec);
            capInstance.setMatrixAt(i, matrix);
        }
        headInstance.instanceMatrix.needsUpdate = true;
        capInstance.instanceMatrix.needsUpdate = true;

        windowGroup.add(headInstance);
        windowGroup.add(capInstance);
    }

    buildSmallWindow(x, y, z, scale, video) {
        const windowGroup = new THREE.Group();

        // Ring 
        const outerRingGeometry = new THREE.RingGeometry(1.5, 2, 32);
        const outerRing = new THREE.Mesh(outerRingGeometry, this.materials.ring);
        windowGroup.add(outerRing);

        const borderGeometry = new THREE.CylinderGeometry(2, 2, 0.3, 32, 1, true);
        const border = new THREE.Mesh(borderGeometry, this.materials.ringBorder);
        border.rotation.x = Math.PI / 2;
        windowGroup.add(border);

        // Glass
        let glass;
        if (video) {
            glass = new WindowVideoCircle({
                radius: 1.5,
                videoPath: 'textures/videos/window_party.mp4',
                blendWithColor: true,
                tintColor: 0x236c21ff,
                emissiveIntensity: 0.6
            });
        } else {
            const glassGeometry = new THREE.CircleGeometry(1.5, 32);
            glass = new THREE.Mesh(glassGeometry, this.materials.glass);
        }
        windowGroup.add(glass);

        // Screws
        const screwPositions = 8;
        const screwRadius = 1.75;
        const screwScale = 1;

        // Create instanced meshes for screw components
        const headInstance = new THREE.InstancedMesh(this.sharedGeometries.screwHead, this.materials.screw, screwPositions);
        const capInstance = new THREE.InstancedMesh(this.sharedGeometries.screwCap, this.materials.screw, screwPositions);

        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3();
        const quaternion = new THREE.Quaternion();
        const scaleVec = new THREE.Vector3(screwScale, screwScale, screwScale);
        
        const baseRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
        for (let i = 0; i < screwPositions; i++) {
            const angle = (i / screwPositions) * Math.PI * 2;
            const y = Math.cos(angle) * screwRadius;
            const z = Math.sin(angle) * screwRadius;

            const localPos = new THREE.Vector3(0.05, y, z);
            position.copy(localPos).applyQuaternion(baseRotation);

            const screwRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
            quaternion.copy(baseRotation).multiply(screwRotation);

            const headQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
            );
            const headOffset = new THREE.Vector3(0, 0, 0.06).applyQuaternion(quaternion);
            const headPos = position.clone().add(headOffset);
            matrix.compose(headPos, headQuat, scaleVec);
            headInstance.setMatrixAt(i, matrix);

            const capQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))
            );
            const capOffset = new THREE.Vector3(0, 0, 0.1).applyQuaternion(quaternion);
            const capPos = position.clone().add(capOffset);
            matrix.compose(capPos, capQuat, scaleVec);
            capInstance.setMatrixAt(i, matrix);
        }
        headInstance.instanceMatrix.needsUpdate = true;
        capInstance.instanceMatrix.needsUpdate = true;

        windowGroup.add(headInstance);
        windowGroup.add(capInstance);

        windowGroup.position.set(x, y, z);
        windowGroup.scale.set(scale, scale, scale);
        return windowGroup;
    }

    buildUpperSide() {
        const upperSideGroup = new THREE.Group();
        // Upper side structure
        const upperSidegeometry = new THREE.SphereGeometry(0.26, 16, 16, 0, Math.PI, 0);
        upperSidegeometry.scale(1.6, 2.5, 3.5);
        const upperSide = new THREE.Mesh(upperSidegeometry, this.materials.body);
        upperSide.position.set(-0.25, -0.3, 0);
        upperSide.rotation.x = -Math.PI/2;
        upperSide.rotation.z = -Math.PI/2;
        upperSideGroup.add(upperSide);

        // Door structure
        const doorGroup = new THREE.Group();

        const frontGeo = new THREE.PlaneGeometry(0.45, 0.6);
        const frontSide = new THREE.Mesh(frontGeo, this.materials.body);
        frontSide.position.set(-0.25, 0.1, 0);
        frontSide.rotation.y = -Math.PI / 2;
        doorGroup.add(frontSide);

        const sideGeo = new THREE.PlaneGeometry(0.5, 0.6);
        const rightSide = new THREE.Mesh(sideGeo, this.materials.body);
        rightSide.position.set(0, 0.1, 0.225);
        doorGroup.add(rightSide);

        const leftSide = new THREE.Mesh(sideGeo, this.materials.body);
        leftSide.position.set(0, 0.1, -0.225);
        leftSide.rotation.y = Math.PI;
        doorGroup.add(leftSide);

        const topGeo = new THREE.PlaneGeometry(0.5, 0.45);
        const topSide = new THREE.Mesh(topGeo, this.materials.body);
        topSide.position.set(0, 0.4, 0);
        topSide.rotation.x = -Math.PI / 2;
        doorGroup.add(topSide);

        doorGroup.position.set(-0.7, 0, 0);
        upperSideGroup.add(doorGroup);

    
        upperSideGroup.position.set(2.3, 1.2, 0);
        this.add(upperSideGroup);
    }

    buildPeriscope() {
        const periscopeGroup = new THREE.Group();
    
        const supportGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.2, 8);
        const support = new THREE.Mesh(supportGeometry, this.materials.ring);
        support.scale.set(0.3, 0.3, 0.3);
        periscopeGroup.add(support);

        // Periscope 
        const periscopeBottomGeometry = new THREE.CylinderGeometry(0.08, 0.02, 0.4, 8, 1, true);
        const periscopeBottom = new THREE.Mesh(periscopeBottomGeometry, this.materials.body);
        periscopeBottom.position.set(-0.04, 0.22, 0);
        periscopeBottom.rotation.z = Math.PI / 14;
        periscopeGroup.add(periscopeBottom);

        const periscopeTopGeometry = new THREE.CylinderGeometry(0.14, 0.08, 0.6, 8);
        const periscopeTop = new THREE.Mesh(periscopeTopGeometry, this.materials.body);
        periscopeTop.position.set(0.125, 0.5, 0);
        periscopeTop.rotation.z = -Math.PI / 2 + Math.PI / 10;
        periscopeGroup.add(periscopeTop);

        const window = this.buildBigWindow();
        window.position.set(-0.01, 0.45, 0);
        window.rotation.z = Math.PI / 10;
        window.scale.set(0.15, 0.15, 0.15);
        periscopeGroup.add(window);
        
        periscopeGroup.position.set(2.05, 1.8, 0);


        // Blinking light
        const warningLightGeometry = new THREE.SphereGeometry(0.08, 16, 16);
        const warningLightMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 2,
            metalness: 0.3,
            roughness: 0.2
        });
        this.warningLight = new THREE.Mesh(warningLightGeometry, warningLightMaterial);
        this.warningLight.position.set(0.3, 0.65, 0);
        periscopeGroup.add(this.warningLight);

        this.warningPointLight = new THREE.PointLight(0xff0000, 8, 3);
        this.warningPointLight.position.set(0.3, 0.65, 0);
        periscopeGroup.add(this.warningPointLight);

        this.add(periscopeGroup);
    }

    buildHatch() {
        const hatchGroup = new THREE.Group();

        const hatchBaseGeometry = new THREE.CylinderGeometry(0.45, 0.45, 0.05, 8);
        const hatchBase = new THREE.Mesh(hatchBaseGeometry, this.materials.ring);
        hatchGroup.add(hatchBase);
        
        const hatchLidGeometry = new THREE.CylinderGeometry(0.4, 0.37, 0.08, 8);
        const hatchLid = new THREE.Mesh(hatchLidGeometry, this.materials.body);
        hatchLid.position.set(0, 0.06, 0);
        hatchGroup.add(hatchLid);
        
        // Handle
        const handleCenterGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 6);
        const handleCenter = new THREE.Mesh(handleCenterGeometry, this.materials.ring);
        handleCenter.position.set(0, 0.13, 0);
        hatchGroup.add(handleCenter);
        
        const spokeGeometry = new THREE.BoxGeometry(0.3, 0.04, 0.04);
        const numSpokes = 6;
        for (let i = 0; i < numSpokes; i++) {
            const angle = (i / numSpokes) * Math.PI * 2;
            const spoke = new THREE.Mesh(spokeGeometry, this.materials.ring);
            spoke.position.set(0, 0.13, 0);
            spoke.rotation.y = angle;
            hatchGroup.add(spoke);
        }
    
        hatchGroup.scale.set(0.7, 0.7, 0.7);
        hatchGroup.position.set(-2, 0.89, 0);
        hatchGroup.rotateZ(Math.PI / 11);
        this.add(hatchGroup);
    }


    buildSubmarine() {
        this.createMaterials();

        this.buildBody();

        const windowPositions = [{ x: -0.3, y: 0, z: 1.19, scale: 0.2, video: false }, { x: 0.8, y: 0, z: 1.15, scale: 0.2, video: true }, 
                                    { x: 1.9, y: 0, z: 1.11, scale: 0.2, video: false }, { x: 2.05, y: 1.35, z: 0.4, scale: 0.1, video: false }];
        for (const pos of windowPositions) {
            const window = this.buildSmallWindow(pos.x, pos.y, pos.z, pos.scale, pos.video);
            this.add(window);

            const mirroredWindow = this.buildSmallWindow(pos.x, pos.y, -pos.z, pos.scale, pos.video);
            mirroredWindow.rotateY(Math.PI);
            this.add(mirroredWindow);
        }
        

        this.buildUpperSide();
        this.buildPeriscope();

        this.buildHatch();


        this.position.set(0.8, 0.98, -0.6);
    }

    // Shield Effect Methods
    createShieldEffect() {
        this.shield = new ShieldEffect({
            radius: 2.5,
            color: 0x00ffff,
            intensity: 1.5,
            opacity: 0.4,
            pulseSpeed: 1.0
        });
        
        // Position shield to center on submarine
        this.shield.position.set(0.5, 0, 0);
        this.add(this.shield);
    }

    toggleShield() {
        if (this.shield) {
            this.shield.toggle();
        }
    }

    activateShield() {
        if (this.shield) {
            this.shield.activate();
        }
    }

    deactivateShield() {
        if (this.shield) {
            this.shield.deactivate();
        }
    }

    isShieldActive() {
        return this.shield && this.shield.isActive;
    }

    setShieldColor(color) {
        if (this.shield) {
            this.shield.setColor(color);
        }
    }

    setShieldIntensity(value) {
        if (this.shield) {
            this.shield.setIntensity(value);
        }
    }

    setShieldOpacity(value) {
        if (this.shield) {
            this.shield.setOpacity(value);
        }
    }

    setShieldPulseSpeed(value) {
        if (this.shield) {
            this.shield.setPulseSpeed(value);
        }
    }


    // Controls
    connectControls() {
        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
    }

     disconnectControls() {
        document.removeEventListener('keydown', this._onKeyDown);
        document.removeEventListener('keyup', this._onKeyUp);
    }

    onKeyDown(event) {
        this.keys[event.code] = true;
    }

    onKeyUp(event) {
        this.keys[event.code] = false;
    }

    updateMovement() {
        if (this.keys['KeyW']) {
            this.forwardSpeed = Math.min(this.forwardSpeed + this.acceleration, this.maxForwardSpeed);
        }
        if (this.keys['KeyS']) {
            this.forwardSpeed = Math.max(this.forwardSpeed - this.acceleration, -this.maxForwardSpeed);
        }

        if (this.keys['KeyA']) {
            this.horizontalAngle += this.turnSpeed;
        }
        if (this.keys['KeyD']) {
            this.horizontalAngle -= this.turnSpeed;
        }

        if (this.keys['KeyP']) {
            this.verticalSpeed = Math.min(this.verticalSpeed + this.acceleration, this.maxVerticalSpeed);
        }
        if (this.keys['KeyL']) {
            this.verticalSpeed = Math.max(this.verticalSpeed - this.acceleration, -this.maxVerticalSpeed);
        }

        this.forwardSpeed *= this.friction;
        this.verticalSpeed *= this.friction;

        // Update submarine position
        this.position.x += Math.cos(this.horizontalAngle) * this.forwardSpeed;
        this.position.z -= Math.sin(this.horizontalAngle) * this.forwardSpeed;
        this.position.y += this.verticalSpeed;

        // Limits 
        const aquariusRadius = 15 - 4.2;
        const dist = this.position.length(); 

        if (dist > aquariusRadius) {
            this.position.normalize().multiplyScalar(aquariusRadius);
        }

        if (this.position.y < 1.5) {
            this.position.y = 1.5;
            
            const distXZ = Math.sqrt(
                this.position.x * this.position.x + 
                this.position.z * this.position.z
            );
            if (distXZ > aquariusRadius) {
                const scale = aquariusRadius / distXZ;
                this.position.x *= scale;
                this.position.z *= scale;
            }
        }

        this.rotation.y = this.horizontalAngle;

        if (this.camera) {
            this.camera.position.copy(this.position);
            this.camera.position.x += Math.cos(this.horizontalAngle) * this.cameraOffset.x;
            this.camera.position.z -= Math.sin(this.horizontalAngle) * this.cameraOffset.x;

            this.camera.rotation.y = this.horizontalAngle;
            this.camera.rotateY(-Math.PI / 2);
        }
    }

    update(deltaTime = 0.016) {
        this.warningLightTime += this.warningLightSpeed;
        const flashIntensity = Math.abs(Math.sin(this.warningLightTime));
        if (this.warningLight && this.warningLight.material) {
            const intensity = 0.5 + flashIntensity * 2.5;
            this.warningLight.material.emissiveIntensity = intensity;
            this.warningLight.material.color.setRGB(1, flashIntensity * 0.5, flashIntensity * 0.5);
        }
        if (this.warningPointLight) {
            this.warningPointLight.intensity = flashIntensity * 20;
        }
        
        // Update shield effect
        if (this.shield) {
            this.shield.update(deltaTime);
        }
    }

    setPosition(x, y, z) {
        this.position.set(x, y, z);
        if (this.camera) {
            this.camera.position.copy(this.position);
            this.camera.position.y += this.cameraOffset.y;
        }
    }

    isMoving() {
        const movementThreshold = 0.001;
        return Math.abs(this.forwardSpeed) > movementThreshold || 
            Math.abs(this.verticalSpeed) > movementThreshold;
    }

    createFrontSpotlight() {
        this.spotlight = new THREE.SpotLight(0xffdd88, 5);
        this.spotlight.position.set(3.8, -0.5, 0.25);
        
        this.spotlightTarget = new THREE.Object3D();
        this.spotlightTarget.position.set(8, -3, 0.25);
        this.spotlight.target = this.spotlightTarget;
        
        this.spotlight.angle = Math.PI / 3;
        this.spotlight.penumbra = 0.5;
        this.spotlight.decay = 3;
        this.spotlight.distance = 10;
        
        this.spotlight.castShadow = true;
        this.spotlight.shadow.mapSize.width = 1024;
        this.spotlight.shadow.mapSize.height = 1024;
        this.spotlight.shadow.camera.near = 0.5;
        this.spotlight.shadow.camera.far = 20;
        this.spotlight.shadow.bias = -0.0001;

        this.add(this.spotlight);
        this.add(this.spotlightTarget);
    }

    enableShadows() {
        this.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
        });
    }

    dispose() {
        this.disconnectControls();
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => mat.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    }
}

export { Submarine };
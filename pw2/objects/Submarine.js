import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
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
        
        // Video window control
        this.windowVideoEnabled = true;
        this.windowVideoCircle = null;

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

    
    buildBody() {
        const bodyGeometries = [];
        
        // Front body
        const frontBodyGeometry = new THREE.CylinderGeometry(1.2, 1, 4, 16, 1, true);
        const frontBodyMatrix = new THREE.Matrix4();
        frontBodyMatrix.makeRotationZ(Math.PI / 2);
        frontBodyMatrix.setPosition(1, 0, 0);
        frontBodyGeometry.applyMatrix4(frontBodyMatrix);
        bodyGeometries.push(frontBodyGeometry);
        
        // Back body
        const backBodyGeometry = new THREE.CylinderGeometry(0.6, 1.2, 2, 16);
        const backBodyMatrix = new THREE.Matrix4();
        backBodyMatrix.makeRotationZ(Math.PI / 2);
        backBodyMatrix.setPosition(-2, 0, 0);
        backBodyGeometry.applyMatrix4(backBodyMatrix);
        bodyGeometries.push(backBodyGeometry);
        
        // Upper side structure
        const upperSideGeometry = new THREE.SphereGeometry(0.26, 16, 16, 0, Math.PI, 0);
        upperSideGeometry.scale(1.6, 2.5, 3.5);
        const upperMatrix = new THREE.Matrix4();
        upperMatrix.makeRotationX(-Math.PI/2);
        upperMatrix.multiply(new THREE.Matrix4().makeRotationZ(-Math.PI/2));
        upperMatrix.setPosition(2.05, 0.9, 0);
        upperSideGeometry.applyMatrix4(upperMatrix);
        bodyGeometries.push(upperSideGeometry);
        
        // Create geometries
        const doorGeometries = this.createDoorGeometries();
        bodyGeometries.push(...doorGeometries);
        
        const periscopeGeometries = this.createPeriscopeGeometries();
        bodyGeometries.push(...periscopeGeometries);
        
        const hatchGeometries = this.createHatchGeometries();
        bodyGeometries.push(...hatchGeometries.bodyGeometries);
        
        // Merge all body geometries
        const mergedBodyGeometry = BufferGeometryUtils.mergeGeometries(bodyGeometries, false);
        const mergedBody = new THREE.Mesh(mergedBodyGeometry, this.materials.body);
        this.add(mergedBody);
        
        // Clean up individual geometries
        bodyGeometries.forEach(geo => geo.dispose());


        // Build extras
        const periscopewindow = this.buildBigWindow();
        periscopewindow.position.set(2.05, 2.25, 0);
        periscopewindow.rotation.z = Math.PI / 10;
        periscopewindow.scale.set(0.15, 0.15, 0.15);
        this.add(periscopewindow);

        const mergedRingGeometry = BufferGeometryUtils.mergeGeometries(hatchGeometries.ringGeometries, false);
        const mergedRing = new THREE.Mesh(mergedRingGeometry, this.materials.ring);
        this.add(mergedRing);
    }


    createDoorGeometries() {
        const geometries = [];
        const baseOffset = new THREE.Vector3(1.6, 1.2, 0);
        
        // Front side
        const frontGeo = new THREE.PlaneGeometry(0.45, 0.6);
        const frontMatrix = new THREE.Matrix4();
        frontMatrix.makeRotationY(-Math.PI / 2);
        frontMatrix.setPosition(baseOffset.x - 0.25, baseOffset.y + 0.1, baseOffset.z);
        frontGeo.applyMatrix4(frontMatrix);
        geometries.push(frontGeo);
        
        // Right side
        const rightGeo = new THREE.PlaneGeometry(0.5, 0.6);
        const rightMatrix = new THREE.Matrix4();
        rightMatrix.setPosition(baseOffset.x, baseOffset.y + 0.1, baseOffset.z + 0.225);
        rightGeo.applyMatrix4(rightMatrix);
        geometries.push(rightGeo);
        
        // Left side
        const leftGeo = new THREE.PlaneGeometry(0.5, 0.6);
        const leftMatrix = new THREE.Matrix4();
        leftMatrix.makeRotationY(Math.PI);
        leftMatrix.setPosition(baseOffset.x, baseOffset.y + 0.1, baseOffset.z - 0.225);
        leftGeo.applyMatrix4(leftMatrix);
        geometries.push(leftGeo);
        
        // Top
        const topGeo = new THREE.PlaneGeometry(0.5, 0.45);
        const topMatrix = new THREE.Matrix4();
        topMatrix.makeRotationX(-Math.PI / 2);
        topMatrix.setPosition(baseOffset.x, baseOffset.y + 0.4, baseOffset.z);
        topGeo.applyMatrix4(topMatrix);
        geometries.push(topGeo);
        
        return geometries;
    }

    
    createPeriscopeGeometries() {
        const geometries = [];
        const basePos = new THREE.Vector3(2.05, 1.8, 0);
        
        // Support
        const supportGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.2, 8);
        supportGeo.scale(0.3, 0.3, 0.3);
        const supportMatrix = new THREE.Matrix4();
        supportMatrix.setPosition(basePos.x, basePos.y, basePos.z);
        supportGeo.applyMatrix4(supportMatrix);
        geometries.push(supportGeo);
        
        // Bottom periscope
        const bottomGeo = new THREE.CylinderGeometry(0.08, 0.02, 0.4, 8, 1, true);
        const bottomMatrix = new THREE.Matrix4();
        bottomMatrix.makeRotationZ(Math.PI / 14);
        bottomMatrix.setPosition(basePos.x - 0.04, basePos.y + 0.22, basePos.z);
        bottomGeo.applyMatrix4(bottomMatrix);
        geometries.push(bottomGeo);
        
        // Top periscope
        const topGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.6, 8);
        const topMatrix = new THREE.Matrix4();
        topMatrix.makeRotationZ(-Math.PI / 2 + Math.PI / 10);
        topMatrix.setPosition(basePos.x + 0.125, basePos.y + 0.5, basePos.z);
        topGeo.applyMatrix4(topMatrix);
        geometries.push(topGeo);
        
        return geometries;
    }

    createHatchGeometries() {
        const bodyGeometries = [];
        const ringGeometries = [];
        const basePos = new THREE.Vector3(-2, 0.89, 0);
        const scale = 0.7;
        const rotation = Math.PI / 11;
        
        // Base
        const baseGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.05, 8);
        baseGeo.scale(scale, scale, scale);
        const baseMatrix = new THREE.Matrix4();
        baseMatrix.makeRotationZ(rotation);
        baseMatrix.setPosition(basePos.x, basePos.y, basePos.z);
        baseGeo.applyMatrix4(baseMatrix);
        ringGeometries.push(baseGeo);
        
        // Lid
        const lidGeo = new THREE.CylinderGeometry(0.4, 0.37, 0.08, 8);
        lidGeo.scale(scale, scale, scale);
        const lidMatrix = new THREE.Matrix4();
        lidMatrix.makeRotationZ(rotation);
        lidMatrix.setPosition(basePos.x, basePos.y + 0.06 * scale, basePos.z);
        lidGeo.applyMatrix4(lidMatrix);
        bodyGeometries.push(lidGeo);
        
        // Handle center
        const handleGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 6);
        handleGeo.scale(scale, scale, scale);
        const handleMatrix = new THREE.Matrix4();
        handleMatrix.makeRotationZ(rotation);
        handleMatrix.setPosition(basePos.x, basePos.y + 0.13 * scale, basePos.z);
        handleGeo.applyMatrix4(handleMatrix);
        ringGeometries.push(handleGeo);
        
        // Spokes - 6 spokes radiating from center
        const spokeGeo = new THREE.BoxGeometry(0.3, 0.04, 0.04);
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const spokeCopy = spokeGeo.clone();
            spokeCopy.scale(scale, scale, scale);

            const spokeMatrix = new THREE.Matrix4();
            spokeMatrix.makeRotationY(angle);
            
            const positionMatrix = new THREE.Matrix4();
            positionMatrix.makeRotationZ(rotation);
            positionMatrix.setPosition(basePos.x, basePos.y + 0.13 * scale, basePos.z);
            
            spokeCopy.applyMatrix4(spokeMatrix);
            spokeCopy.applyMatrix4(positionMatrix);
            ringGeometries.push(spokeCopy);
        }
        
        spokeGeo.dispose();
        
        return { bodyGeometries, ringGeometries };
    }


    buildBigWindow() {
        const windowGroup = new THREE.Group();

        // Glass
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
        

        // Merge ring geometries
        const ringGeometries = [];
        
        const outerRingGeo = new THREE.CircleGeometry(1.1, 32);
        const ringMatrix1 = new THREE.Matrix4();
        ringMatrix1.makeRotationFromEuler(new THREE.Euler(0, Math.PI/2, -Math.PI/2));
        ringMatrix1.setPosition(3.05, 0, 0);
        outerRingGeo.applyMatrix4(ringMatrix1);
        ringGeometries.push(outerRingGeo);
        
        const outerRingGeo2 = new THREE.RingGeometry(1, 1.1, 32);
        const ringMatrix2 = new THREE.Matrix4();
        ringMatrix2.makeRotationY(-Math.PI/2);
        ringMatrix2.setPosition(2.95, 0, 0);
        outerRingGeo2.applyMatrix4(ringMatrix2);
        ringGeometries.push(outerRingGeo2);
        
        const borderGeometry = new THREE.CylinderGeometry(1.1, 1.1, 0.15, 32, 1, true);
        const borderMatrix = new THREE.Matrix4();
        borderMatrix.makeRotationZ(Math.PI/2);
        borderMatrix.setPosition(3, 0, 0);
        borderGeometry.applyMatrix4(borderMatrix);
        ringGeometries.push(borderGeometry);
        
        const mergedRingGeometry = BufferGeometryUtils.mergeGeometries(ringGeometries, false);
        const mergedRing = new THREE.Mesh(mergedRingGeometry, this.materials.ring);
        windowGroup.add(mergedRing);
        ringGeometries.forEach(geo => geo.dispose());
        
        this.buildFrontWindowScrews(windowGroup);
        
        return windowGroup;
    }

    buildFrontWindowScrews(windowGroup) {
        const screwGeometries = [];
        const screwPositions = 12;
        const screwRadius = 1.1;
        const screwScale = 0.35;
        
        for (let i = 0; i < screwPositions; i++) {
            const angle = (i / screwPositions) * Math.PI * 2;
            const y = Math.cos(angle) * screwRadius;
            const z = Math.sin(angle) * screwRadius;
            
            // Calculate direction from screw position to center
            const screwPos = new THREE.Vector3(3, y, z);
            const center = new THREE.Vector3(3, 0, 0);
            const direction = new THREE.Vector3().subVectors(center, screwPos).normalize();
            
            // Head - cylinder
            const headGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 6, 1, true);
            headGeo.scale(screwScale, screwScale, screwScale);
            
            // Create proper rotation
            const tempObj = new THREE.Object3D();
            tempObj.position.copy(screwPos);
            tempObj.lookAt(center);
            tempObj.rotateY(Math.PI);
            tempObj.rotateX(Math.PI / 2);
            tempObj.rotateY(Math.PI / 2)
            
            const headMatrix = new THREE.Matrix4();
            headMatrix.makeRotationFromQuaternion(tempObj.quaternion);
            headMatrix.setPosition(screwPos.x, screwPos.y, screwPos.z);
            headGeo.applyMatrix4(headMatrix);
            screwGeometries.push(headGeo);
            
            // Cap - circle facing outward
            const capGeo = new THREE.CircleGeometry(0.12, 6);
            capGeo.scale(screwScale, screwScale, screwScale);
            
            const capObj = new THREE.Object3D();
            capObj.position.copy(screwPos);
            capObj.lookAt(center);
            capObj.rotateY(Math.PI);
            

            const capOffset = direction.clone().multiplyScalar(-0.04 * screwScale);
            const capPos = screwPos.clone().add(capOffset);
            
            const capMatrix = new THREE.Matrix4();
            capMatrix.makeRotationFromQuaternion(capObj.quaternion);
            capMatrix.setPosition(capPos.x, capPos.y, capPos.z);
            capGeo.applyMatrix4(capMatrix);
            screwGeometries.push(capGeo);
        }
        
        // Merge all screws into one mesh
        const mergedScrewGeometry = BufferGeometryUtils.mergeGeometries(screwGeometries, false);
        const mergedScrews = new THREE.Mesh(mergedScrewGeometry, this.materials.screw);
        windowGroup.add(mergedScrews);
        
        // Clean up
        screwGeometries.forEach(geo => geo.dispose());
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

        // Store glass and video references
        const glassGeometry = new THREE.CircleGeometry(1.5, 32);
        const glass = new THREE.Mesh(glassGeometry, this.materials.glass);
        
        if (video) {
            const videoCircle = new WindowVideoCircle({
                radius: 1.5,
                videoPath: 'textures/videos/window_party.mp4',
                blendWithColor: true,
                tintColor: 0x236c21ff,
                emissiveIntensity: 0.6
            });
            
            if (!this.windowVideoCircles) {
                this.windowVideoCircles = [];
            }
            
            // Store both video and glass reference together
            this.windowVideoCircles.push({ video: videoCircle, glass: glass, group: windowGroup });
            windowGroup.add(videoCircle);
        } else {
            windowGroup.add(glass);
        }

        // Screws - merged
        const screwPositions = 8;
        const screwRadius = 1.75;
        const screwScale = 1;
        
        const screwGeometries = [];
        const baseRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
        
        for (let i = 0; i < screwPositions; i++) {
            const angle = (i / screwPositions) * Math.PI * 2;
            const y = Math.cos(angle) * screwRadius;
            const z = Math.sin(angle) * screwRadius;

            const localPos = new THREE.Vector3(0.05, y, z);
            const position = localPos.clone().applyQuaternion(baseRotation);

            const screwRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
            const quaternion = baseRotation.clone().multiply(screwRotation);

            // Head
            const headGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 6, 1, true);
            headGeo.scale(screwScale, screwScale, screwScale);
            
            const headQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
            );
            const headOffset = new THREE.Vector3(0, 0, 0.06).applyQuaternion(quaternion);
            const headPos = position.clone().add(headOffset);
            
            const headMatrix = new THREE.Matrix4();
            headMatrix.makeRotationFromQuaternion(headQuat);
            headMatrix.setPosition(headPos.x, headPos.y, headPos.z);
            headGeo.applyMatrix4(headMatrix);
            screwGeometries.push(headGeo);

            // Cap
            const capGeo = new THREE.CircleGeometry(0.12, 6);
            capGeo.scale(screwScale, screwScale, screwScale);
            
            const capQuat = quaternion.clone().multiply(
                new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))
            );
            const capOffset = new THREE.Vector3(0, 0, 0.1).applyQuaternion(quaternion);
            const capPos = position.clone().add(capOffset);
            
            const capMatrix = new THREE.Matrix4();
            capMatrix.makeRotationFromQuaternion(capQuat);
            capMatrix.setPosition(capPos.x, capPos.y, capPos.z);
            capGeo.applyMatrix4(capMatrix);
            screwGeometries.push(capGeo);
        }
        
        // Merge screws
        const mergedScrewGeometry = BufferGeometryUtils.mergeGeometries(screwGeometries, false);
        const mergedScrews = new THREE.Mesh(mergedScrewGeometry, this.materials.screw);
        windowGroup.add(mergedScrews);
        screwGeometries.forEach(geo => geo.dispose());

        windowGroup.position.set(x, y, z);
        windowGroup.scale.set(scale, scale, scale);
        return windowGroup;
    }

    buildSubmarine() {
        this.createMaterials();

        this.buildBody();

        // Front window 
        const window = this.buildBigWindow();
        this.add(window);

        // Small windows
        const windowPositions = [
            { x: -0.3, y: 0, z: 1.19, scale: 0.2, video: false },
            { x: 0.8, y: 0, z: 1.15, scale: 0.2, video: true },
            { x: 1.9, y: 0, z: 1.11, scale: 0.2, video: false },
            { x: 2.05, y: 1.35, z: 0.4, scale: 0.1, video: false }
        ];
        
        for (const pos of windowPositions) {
            const window = this.buildSmallWindow(pos.x, pos.y, pos.z, pos.scale, pos.video);
            this.add(window);

            const mirroredWindow = this.buildSmallWindow(pos.x, pos.y, -pos.z, pos.scale, pos.video);
            mirroredWindow.rotateY(Math.PI);
            this.add(mirroredWindow);
        }

        // Warning light and spotlight
        this.buildWarningLight();

        this.position.set(0.8, 0.98, -0.6);
    }

    buildWarningLight() {
        const warningLightGeometry = new THREE.SphereGeometry(0.08, 16, 16);
        const warningLightMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 2,
            metalness: 0.3,
            roughness: 0.2
        });
        this.warningLight = new THREE.Mesh(warningLightGeometry, warningLightMaterial);
        this.warningLight.position.set(2.05 + 0.3, 1.8 + 0.65, 0);
        this.add(this.warningLight);

        this.warningPointLight = new THREE.PointLight(0xff0000, 8, 3);
        this.warningPointLight.position.copy(this.warningLight.position);
        this.add(this.warningPointLight);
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
        
        this.shield.position.set(0.5, 0, 0);
        this.shield.visible = false;
        this.add(this.shield);
    }

    toggleShield() {
        if (this.shield) {
            this.shield.toggle();
        }
    }

    activateShield() {
        if (this.shield) {
            this.shield.visible = true;
            this.shield.activate();
        }
    }

    deactivateShield() {
        if (this.shield) {
            this.shield.visible = false;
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

    // Video window control methods
    toggleWindowVideo(enabled) {
        this.windowVideoEnabled = enabled;
        if (this.windowVideoCircles) {
            this.windowVideoCircles.forEach(item => {
                if (enabled) {
                    // Show video
                    if (!item.group.children.includes(item.video)) {
                        item.group.add(item.video);
                    }
                    if (item.group.children.includes(item.glass)) {
                        item.group.remove(item.glass);
                    }
                    item.video.play();
                } else {
                    // Show glass
                    if (item.group.children.includes(item.video)) {
                        item.group.remove(item.video);
                    }
                    if (!item.group.children.includes(item.glass)) {
                        item.group.add(item.glass);
                    }
                    item.video.pause();
                }
            });
        }
    }

    setWindowVideoVisible(visible) {
        if (this.windowVideoCircles) {
            this.windowVideoCircles.forEach(circle => {
                circle.visible = visible;
            });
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
        this.spotlight = new THREE.SpotLight(0xffdd88, 20);
        this.spotlight.position.set(3.8, -0.5, 0.25);
        
        this.spotlightTarget = new THREE.Object3D();
        this.spotlightTarget.position.set(20, -1, 0.25);
        this.spotlight.target = this.spotlightTarget;
        
        this.spotlight.angle = Math.PI / 4;
        this.spotlight.penumbra = 0.5;
        this.spotlight.decay = 1;
        this.spotlight.distance = 30;
        
        this.spotlight.castShadow = true;
        this.spotlight.shadow.mapSize.width = 1024;
        this.spotlight.shadow.mapSize.height = 1024;
        this.spotlight.shadow.camera.near = 0.5;
        this.spotlight.shadow.camera.far = 30;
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
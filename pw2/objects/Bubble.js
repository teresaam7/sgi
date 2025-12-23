import * as THREE from 'three';

class Bubble extends THREE.Object3D {
    constructor({ radius = 0.06, color = 0x88ccff, opacity = 0.4 } = {}) {
        super();
        
        this.radius = radius;
        this.baseOpacity = opacity;
        
        const geom = new THREE.SphereGeometry(radius, 8, 8);
        const mat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
        });
        this.mesh = new THREE.Mesh(geom, mat);
        this.mesh.castShadow = false;
        this.mesh.receiveShadow = false;
        this.add(this.mesh);
        
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.age = 0;
        this.lifetime = 0;
        this.noiseOffset = Math.random() * 1000;
        this.active = false;
    }
    
    reset(position, lifetime) {
        this.position.copy(position);
        this.age = 0;
        this.lifetime = lifetime;
        this.active = true;
        this.velocity.set(0, 0, 0);
        this.mesh.material.opacity = this.baseOpacity;
        this.visible = true;
    }
    
    deactivate() {
        this.active = false;
        this.visible = false;
    }
}


class BubbleEmitter extends THREE.Object3D {
    constructor({
        position = new THREE.Vector3(0, 0, 0),
        emissionRate = 2.0,
        bubbleCount = 20,
        minRadius = 0.04,
        maxRadius = 0.09,
        minLifetime = 8.0,
        maxLifetime = 15.0,
        minOpacity = 0.2,
        maxOpacity = 0.5,
        riseSpeed = 0.3,
        riseAcceleration = 0.05,
        wobbleStrength = 0.15,
        wobbleFrequency = 1.5,
        spreadRadius = 0.3,
        maxHeight = 12.0,
        fadeDistance = 1.5
    } = {}) {
        super();
        
        this.position.copy(position);
        this.emissionRate = emissionRate;
        this.minRadius = minRadius;
        this.maxRadius = maxRadius;
        this.minLifetime = minLifetime;
        this.maxLifetime = maxLifetime;
        this.minOpacity = minOpacity;
        this.maxOpacity = maxOpacity;
        this.riseSpeed = riseSpeed;
        this.riseAcceleration = riseAcceleration;
        this.wobbleStrength = wobbleStrength;
        this.wobbleFrequency = wobbleFrequency;
        this.spreadRadius = spreadRadius;
        this.maxHeight = maxHeight;
        this.fadeDistance = fadeDistance;
        this.maxBubbleCount = bubbleCount;
        
        this.bubbles = [];
        for (let i = 0; i < bubbleCount; i++) {
            const radius = this.minRadius + Math.random() * (this.maxRadius - this.minRadius);
            const opacity = this.minOpacity + Math.random() * (this.maxOpacity - this.minOpacity);
            const bubble = new Bubble({ radius, opacity });
            bubble.deactivate();
            this.bubbles.push(bubble);
            this.add(bubble);
        }
        
        this.timeSinceLastEmission = 0;
        this.activeBubbleLimit = bubbleCount;
    }
    
    setActiveBubbleLimit(limit) {
        this.activeBubbleLimit = Math.min(limit, this.maxBubbleCount);
        
        const activeBubbles = this.bubbles.filter(b => b.active);
        if (activeBubbles.length > this.activeBubbleLimit) {
            for (let i = this.activeBubbleLimit; i < activeBubbles.length; i++) {
                activeBubbles[i].deactivate();
            }
        }
    }
    
    emit() {
        const activeCount = this.bubbles.filter(b => b.active).length;
        if (activeCount >= this.activeBubbleLimit) return;
        
        const bubble = this.bubbles.find(b => !b.active);
        if (!bubble) return;
        
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * this.spreadRadius;
        const spawnPos = new THREE.Vector3(
            Math.cos(angle) * distance,
            0,
            Math.sin(angle) * distance
        );
        
        const lifetime = this.minLifetime + Math.random() * (this.maxLifetime - this.minLifetime);
        bubble.reset(spawnPos, lifetime);
    }

    checkSubmarineCollision(bubbleWorldPos, submarine, bvhManager) {
        // Try BVH acceleration first
        if (bvhManager && bvhManager.bvhEnabled) {
            return bvhManager.checkPointCollision(bubbleWorldPos, 'submarine', 0.01);
        }
        
        // Fallback: simple bounding box check
        if (!this._tempBox) {
            this._tempBox = new THREE.Box3();
        }
        const submarineObj = submarine.lod || submarine;
        this._tempBox.setFromObject(submarineObj);
        return this._tempBox.containsPoint(bubbleWorldPos);
    }
    
    
    update(deltaTime, time, submarine = null, bvhManager = null) {
        this.timeSinceLastEmission += deltaTime;
        const emissionInterval = 1.0 / this.emissionRate;
        
        while (this.timeSinceLastEmission >= emissionInterval) {
            this.emit();
            this.timeSinceLastEmission -= emissionInterval;
        }
        
        this.bubbles.forEach(bubble => {
            if (!bubble.active) return;
            
            bubble.age += deltaTime;
            
            if (bubble.age >= bubble.lifetime) {
                bubble.deactivate();
                return;
            }
            
            bubble.velocity.y += this.riseAcceleration * deltaTime;
            bubble.velocity.y = Math.min(bubble.velocity.y, this.riseSpeed * 2);
            
            const wobbleTime = time * this.wobbleFrequency + bubble.noiseOffset;
            const wobbleX = Math.sin(wobbleTime * 1.3) * this.wobbleStrength * deltaTime;
            const wobbleZ = Math.cos(wobbleTime * 0.9) * this.wobbleStrength * deltaTime;
            
            bubble.position.x += wobbleX;
            bubble.position.y += bubble.velocity.y * deltaTime;
            bubble.position.z += wobbleZ;

            if (submarine) {
                const worldPos = new THREE.Vector3();
                bubble.getWorldPosition(worldPos);
                
                if (this.checkSubmarineCollision(worldPos, submarine, bvhManager)) {
                    bubble.deactivate();
                    return;
                }
            }
            
            const heightFromEmitter = bubble.position.y - this.position.y;
            if (heightFromEmitter >= this.maxHeight) {
                bubble.deactivate();
                return;
            }
            
            if (heightFromEmitter >= this.maxHeight - this.fadeDistance) {
                const fadeProgress = (heightFromEmitter - (this.maxHeight - this.fadeDistance)) / this.fadeDistance;
                bubble.mesh.material.opacity = bubble.baseOpacity * (1.0 - fadeProgress);
            } else {
                const fadeInDuration = 0.5;
                if (bubble.age < fadeInDuration) {
                    const fadeInProgress = bubble.age / fadeInDuration;
                    bubble.mesh.material.opacity = bubble.baseOpacity * fadeInProgress;
                } else {
                    bubble.mesh.material.opacity = bubble.baseOpacity;
                }
            }
        });
    }
    
    dispose() {
        this.bubbles.forEach(bubble => {
            bubble.mesh.geometry.dispose();
            bubble.mesh.material.dispose();
        });
    }
}


class BubbleSystem extends THREE.Object3D {
    constructor({
        emitters = [],
        defaultEmitterConfig = {},
        lodDistanceThreshold = 20.0,
        lodReducedRatio = 0.4
    } = {}) {
        super();
        
        this.emitters = [];
        this.defaultConfig = defaultEmitterConfig;
        this.lodDistanceThreshold = lodDistanceThreshold;
        this.lodReducedRatio = lodReducedRatio;
        this.lodActive = false;
        
        emitters.forEach(emitterData => {
            this.addEmitter(emitterData);
        });
    }
    
    addEmitter(config) {
        const emitterConfig = { ...this.defaultConfig, ...config };
        const emitter = new BubbleEmitter(emitterConfig);
        this.emitters.push(emitter);
        this.add(emitter);
        return emitter;
    }
    
    updateLOD(camera) {
        if (!camera || this.emitters.length === 0) return;
        
        let minDistance = Infinity;
        this.emitters.forEach(emitter => {
            const dist = camera.position.distanceTo(emitter.position);
            if (dist < minDistance) {
                minDistance = dist;
            }
        });
        
        const shouldReduceBubbles = minDistance > this.lodDistanceThreshold;
        
        const stateChanged = shouldReduceBubbles !== this.lodActive;
        this.lodActive = shouldReduceBubbles;
        
        if (stateChanged || shouldReduceBubbles) {
            this.emitters.forEach(emitter => {
                if (shouldReduceBubbles) {
                    const keepCount = Math.floor(emitter.maxBubbleCount * this.lodReducedRatio);
                    emitter.setActiveBubbleLimit(keepCount);
                } else {
                    emitter.setActiveBubbleLimit(emitter.maxBubbleCount);
                }
            });
        }
    }
    
    forceUpdateLOD(camera) {
        if (!camera || this.emitters.length === 0) return;
        
        let minDistance = Infinity;
        this.emitters.forEach(emitter => {
            const dist = camera.position.distanceTo(emitter.position);
            if (dist < minDistance) {
                minDistance = dist;
            }
        });
        
        const shouldReduceBubbles = minDistance > this.lodDistanceThreshold;
        
        this.lodActive = shouldReduceBubbles;
        
        this.emitters.forEach(emitter => {
            if (shouldReduceBubbles) {
                const keepCount = Math.floor(emitter.maxBubbleCount * this.lodReducedRatio);
                emitter.setActiveBubbleLimit(keepCount);
            } else {
                emitter.setActiveBubbleLimit(emitter.maxBubbleCount);
            }
        });
        
    }
    
    update(deltaTime, time, camera, submarine = null, bvhManager = null) {
        if (camera) {
            this.updateLOD(camera);
        }
        
        this.emitters.forEach(emitter => {
            emitter.update(deltaTime, time, submarine, bvhManager);
        });
    }
    
    isLODActive() {
        return this.lodActive;
    }
    
    dispose() {
        this.emitters.forEach(emitter => {
            emitter.dispose();
        });
    }
}



class BubbleCrater extends THREE.Object3D {
    constructor({
        position = new THREE.Vector3(0, 0, 0),
        terrainHeight = 0,
        bottomRadius = 0.35,
        topRadius = null,
        height = 0.3,
        sandTexture = null,
        emissionRate = 2.0,
        bubbleCount = 20,
        spreadRadius = 0.15,
        LODLevels = null
    } = {}) {
        super();
        
        this.position.copy(position);
        this.terrainHeight = terrainHeight;
        this.bottomRadius = bottomRadius;
        this.topRadius = topRadius || bottomRadius * 0.4;
        this.height = height;
        
        this.lod = new THREE.LOD();
        
        // Crater
        const highDetail = this.createDetailedCrater(sandTexture);
        this.lod.addLevel(highDetail, LODLevels?.HIGH || 0);
 
        const lowDetail = this.createSimpleCrater();
        this.lod.addLevel(lowDetail, LODLevels?.LOW || 10);
        
        this.lod.position.set(0, terrainHeight + this.height / 2, 0);
        this.add(this.lod);
        

        // Inner black circle
        this.innerCircleLOD = new THREE.LOD();

        const innerCircle = this.createInnerCircle();
        innerCircle.position.set(0, terrainHeight + this.height * 0.95, 0);

        this.innerCircleLOD.addLevel(innerCircle, LODLevels?.HIGH || 0);
        this.innerCircleLOD.addLevel(new THREE.Group(), LODLevels?.LOW || 10);
        this.add(this.innerCircleLOD);

        
        // Create bubble emitter
        this.emitter = new BubbleEmitter({
            position: new THREE.Vector3(0, terrainHeight + this.height, 0),
            emissionRate: emissionRate,
            bubbleCount: bubbleCount,
            spreadRadius: spreadRadius
        });
        this.add(this.emitter);
    }
    

    createDetailedCrater(sandTexture) {
        const group = new THREE.Group();
        const craterGeom = new THREE.CylinderGeometry(this.topRadius, this.bottomRadius, this.height, 12, 1, true);
        const craterMat = new THREE.MeshPhongMaterial({map: sandTexture, color: 0xcccccc, side: THREE.DoubleSide});
        
        const crater = new THREE.Mesh(craterGeom, craterMat);
        crater.castShadow = true;
        crater.receiveShadow = true;
        
        group.add(crater);
        return group;
    }
    
    createSimpleCrater() {
        const group = new THREE.Group();

        const topWidth = this.bottomRadius * 0.4;
        const topY = this.height * 0.4;
        const bottomY = -this.height * 0.6;

        const geom = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            // base
            -this.bottomRadius, bottomY, 0,
            this.bottomRadius, bottomY, 0,

            // top
            -topWidth, topY, 0,
            topWidth, topY, 0
        ]);

        const indices = [
            0, 1, 2,
            2, 1, 3
        ];

        geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geom.setIndex(indices);
        geom.computeVertexNormals();

        const mat = new THREE.MeshBasicMaterial({
            color: 0x4C5B70,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geom, mat);
        group.add(mesh);

        return group;
    }

    createInnerCircle() {
        const innerCircleGeom = new THREE.CircleGeometry(this.topRadius, 16);
        const innerCircleMat = new THREE.MeshBasicMaterial({
            color: 0x000000
        });
        const innerCircle = new THREE.Mesh(innerCircleGeom, innerCircleMat);
        innerCircle.rotation.x = -Math.PI / 2;
        
        return innerCircle;
    }
    

    update(deltaTime, time, submarine = null, bvhManager = null) {
        this.emitter.update(deltaTime, time, submarine, bvhManager);
    }
    
    dispose() {
        this.emitter.dispose();
        
        this.lod.children.forEach(child => {
            child.traverse(obj => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) obj.material.dispose();
            });
        });
        
        if (this.innerCircle.geometry) this.innerCircle.geometry.dispose();
        if (this.innerCircle.material) this.innerCircle.material.dispose();
    }
}

export { Bubble, BubbleEmitter, BubbleSystem, BubbleCrater };
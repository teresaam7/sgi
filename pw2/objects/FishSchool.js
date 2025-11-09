import * as THREE from 'three';
import { Fish, FishSpecies } from './Fish.js';
import { LODLevels } from '../LODManager.js';
import { AvoidanceBehavior } from './AvoidanceBehavior.js';

class Boid {
    constructor(position, species) {
        this.position = position.clone();
        this.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.2, 
            (Math.random() - 0.5) * 0.1,
            (Math.random() - 0.5) * 0.2
        );
        this.acceleration = new THREE.Vector3();
        this.species = species;
        
        this.maxSpeed = 0.15;        
        this.maxForce = 0.01;  
        
        this.fishData = {
            isPanicking: false,
            isReturningToSchool: false,
            avoidanceVelocity: new THREE.Vector3(),
            returnToPathTimer: 0,
            escapedFromPos: null,
            escapedFromVelocity: null,
            currentPos: null,
            returnDistance: 0,
            returnSpeed: 3.0,
            returnTraveled: 0
        };
        
        this.lod = new THREE.LOD();
        
        const detailedFish = new Fish({ species: this.species });
        this.lod.addLevel(detailedFish, LODLevels.HIGH);
        detailedFish.traverse(child => { 
            if (child.isMesh) child.frustumCulled = false; 
        });

        const simpleFish = Fish.createSimpleLOD(
            species.color, 
            species.bodyLength, 
            species.bodyHeight, 
            species.bodyWidth
        );
        this.lod.addLevel(simpleFish, LODLevels.LOW);
        if (simpleFish && simpleFish.isMesh) simpleFish.frustumCulled = false;
        this.lod.frustumCulled = false;
        
        // Set initial rotation based on velocity
        if (this.velocity.length() > 0.01) {
            const direction = this.velocity.clone().normalize();
            const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(1, 0, 0),
                direction
            );
            this.lod.quaternion.copy(targetQuaternion);
        }

        this.lod.position.copy(this.position);
    }
    
    // Rule 1: Separation - avoid crowding neighbors
    separate(boids, separationDistance = 1.2) { 
        const steer = new THREE.Vector3();
        let count = 0;
        
        for (let other of boids) {
            const distance = this.position.distanceTo(other.position);
            
            if (other !== this && distance > 0 && distance < separationDistance) {
                const diff = new THREE.Vector3()
                    .subVectors(this.position, other.position)
                    .normalize()
                    .divideScalar(distance);
                steer.add(diff);
                count++;
            }
        }
        
        if (count > 0) {
            steer.divideScalar(count);
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this.velocity);
            steer.clampLength(0, this.maxForce);
        }
        
        return steer;
    }
    
    // Rule 2: Alignment - steer towards average heading of neighbors
    align(boids, neighborDistance = 3.0) { 
        const steer = new THREE.Vector3();
        let count = 0;
        
        for (let other of boids) {
            const distance = this.position.distanceTo(other.position);
            
            if (other !== this && distance > 0 && distance < neighborDistance) {
                steer.add(other.velocity);
                count++;
            }
        }
        
        if (count > 0) {
            steer.divideScalar(count);
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this.velocity);
            steer.clampLength(0, this.maxForce);
        }
        
        return steer;
    }
    
    // Rule 3: Cohesion - steer towards average position of neighbors
    cohesion(boids, neighborDistance = 3.0) { 
        const steer = new THREE.Vector3();
        let count = 0;
        
        for (let other of boids) {
            const distance = this.position.distanceTo(other.position);
            
            if (other !== this && distance > 0 && distance < neighborDistance) {
                steer.add(other.position);
                count++;
            }
        }
        
        if (count > 0) {
            steer.divideScalar(count);
            return this.seek(steer);
        }
        
        return steer;
    }
    
    seek(target) {
        const desired = new THREE.Vector3().subVectors(target, this.position);
        desired.normalize();
        desired.multiplyScalar(this.maxSpeed);
        
        const steer = new THREE.Vector3().subVectors(desired, this.velocity);
        steer.clampLength(0, this.maxForce);
        return steer;
    }
    
    // Rule 4: Avoidance - flee from dangerous entities
    avoid(dangerousEntities, avoidanceDistance = 5.0, panicDistance = 3.0) {
        const steer = new THREE.Vector3();
        
        if (!dangerousEntities || dangerousEntities.length === 0) {
            return steer;
        }
        
        let count = 0;
        let closestDistance = Infinity;
        
        for (let entity of dangerousEntities) {
            if (!entity || !entity.position) continue;
            
            const distance = this.position.distanceTo(entity.position);
            closestDistance = Math.min(closestDistance, distance);
            
            if (distance > 0 && distance < avoidanceDistance) {
                const diff = new THREE.Vector3()
                    .subVectors(this.position, entity.position)
                    .normalize();
                
                const force = distance < panicDistance 
                    ? 1.0 / (distance * distance) 
                    : 1.0 / distance;
                
                diff.multiplyScalar(force);
                steer.add(diff);
                count++;
            }
        }
        
        if (count > 0) {
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this.velocity);
            steer.clampLength(0, this.maxForce * 3);
        }
        return steer;
    }

    // boids within bounds
    boundaries(center, radius) {
        const steer = new THREE.Vector3();
        const distance = this.position.distanceTo(center);
        
        if (distance > radius) {
            const desired = new THREE.Vector3().subVectors(center, this.position);
            desired.normalize();
            desired.multiplyScalar(this.maxSpeed);
            
            steer.subVectors(desired, this.velocity);
            steer.clampLength(0, this.maxForce * 2);
        }
        return steer;
    }
    
    flock(boids, center, radius, dangerousEntities = [], schoolParams) {
        const separation = this.separate(boids, schoolParams.separationDistance);
        const alignment = this.align(boids, schoolParams.neighborDistance);
        const cohesion = this.cohesion(boids, schoolParams.neighborDistance);
        const boundary = this.boundaries(center, radius);
        const avoidance = this.avoid(dangerousEntities, 5.0, 3.0);
        
        separation.multiplyScalar(schoolParams.separationWeight);  
        alignment.multiplyScalar(schoolParams.alignmentWeight);   
        cohesion.multiplyScalar(schoolParams.cohesionWeight);    
        boundary.multiplyScalar(schoolParams.boundaryWeight);
        avoidance.multiplyScalar(schoolParams.avoidanceWeight);
        
        this.acceleration.add(separation);
        this.acceleration.add(alignment);
        this.acceleration.add(cohesion);
        this.acceleration.add(boundary);
        this.acceleration.add(avoidance);
    }
    
    update(deltaTime, dangerousEntities, dangerRadius) {
        const WAIT_BEFORE_RETURN = 1.0;
        const dangerInfo = AvoidanceBehavior.detectDanger(this.lod, dangerousEntities || [], dangerRadius);
        
        if (dangerInfo) {
            if (!this.fishData.isPanicking) {
                this.fishData.isPanicking = true;
                this.fishData.escapedFromPos = this.position.clone();
                this.fishData.escapedFromVelocity = this.velocity.clone();
            }
            
            const avoidance = AvoidanceBehavior.computeAvoidanceVector(this.lod, dangerInfo, dangerRadius);
            this.fishData.avoidanceVelocity.lerp(avoidance, 0.3);
            
            this.position.add(this.fishData.avoidanceVelocity.clone().multiplyScalar(deltaTime * 8.0));
            
            const targetDirection = this.fishData.avoidanceVelocity.clone().normalize();
            const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(1, 0, 0),
                targetDirection
            );
            this.lod.quaternion.slerp(targetQuaternion, 0.2);
            
            this.fishData.returnToPathTimer = 0;
            
        } else if (this.fishData.isPanicking) {
            this.fishData.returnToPathTimer += deltaTime;
            
            if (this.fishData.returnToPathTimer > WAIT_BEFORE_RETURN) {
                this.fishData.isPanicking = false;
                this.fishData.isReturningToSchool = true;
                this.fishData.currentPos = this.position.clone();
                this.fishData.returnDistance = this.fishData.currentPos.distanceTo(this.fishData.escapedFromPos);
                this.fishData.returnTraveled = 0;
            } else {
                this.fishData.avoidanceVelocity.multiplyScalar(0.9);
                this.position.add(this.fishData.avoidanceVelocity.clone().multiplyScalar(deltaTime * 4.0));
            }
            
        } else if (this.fishData.isReturningToSchool) {
            this.fishData.returnTraveled += this.fishData.returnSpeed * deltaTime;
            const returnProgress = Math.min(this.fishData.returnTraveled / this.fishData.returnDistance, 1.0);
            
            if (returnProgress >= 1.0) {
                this.fishData.isReturningToSchool = false;
                this.position.copy(this.fishData.escapedFromPos);
                this.velocity.copy(this.fishData.escapedFromVelocity);
                this.fishData.avoidanceVelocity.set(0, 0, 0);
            } else {
                this.position.lerpVectors(this.fishData.currentPos, this.fishData.escapedFromPos, returnProgress);

                const direction = new THREE.Vector3().subVectors(
                    this.fishData.escapedFromPos,
                    this.fishData.currentPos
                ).normalize();

                const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                    new THREE.Vector3(1, 0, 0),
                    direction
                );

                this.lod.quaternion.slerp(targetQuaternion, 0.1);
            }
        } else {
            this.velocity.add(this.acceleration);
            this.velocity.clampLength(0, this.maxSpeed);
            this.position.add(this.velocity);
            this.acceleration.multiplyScalar(0);
            
            if (this.velocity.length() > 0.01) {
                const direction = this.velocity.clone().normalize();
                const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                    new THREE.Vector3(1, 0, 0),
                    direction
                );
                this.lod.quaternion.slerp(targetQuaternion, 0.08);
            }
        }
        
        this.lod.position.copy(this.position);
        
        const visibleLevel = this.lod.getCurrentLevel();
        const fish = this.lod.levels[visibleLevel]?.object;
        if (fish && fish.animate) {
            fish.animate(deltaTime);
        }
    }
}

class FishSchool extends THREE.Group {
    constructor({
        fishCount = 20,
        species = FishSpecies.TROPICAL,
        center = new THREE.Vector3(0, 2, 0),
        radius = 4
    } = {}) {
        super();
        
        this.name = 'FishSchool';
        this.boids = [];
        this.center = center;
        this.radius = radius;

        this.flockingParams = {
            separationWeight: 1.8,
            alignmentWeight: 1.2,
            cohesionWeight: 0.8,
            avoidanceWeight: 3.5,
            boundaryWeight: 1.5,
            separationDistance: 1.2,
            neighborDistance: 3.0,
            maxSpeed: 0.15,
            maxForce: 0.01,
            dangerRadius: 5.0
        };
        
        for (let i = 0; i < fishCount; i++) {
            const angle = (i / fishCount) * Math.PI * 2;
            const r = Math.random() * radius * 0.6;  
            
            const position = new THREE.Vector3(
                center.x + Math.cos(angle) * r,
                center.y + (Math.random() - 0.5) * 1.5,  
                center.z + Math.sin(angle) * r
            );
            
            const boid = new Boid(position, species);
            this.boids.push(boid);
            this.add(boid.lod);
        }
    }
    
    update(deltaTime, camera, dangerousEntities = []) {
        for (let boid of this.boids) {
            if (!boid.fishData.isPanicking && !boid.fishData.isReturningToSchool) {
                boid.flock(this.boids, this.center, this.radius, dangerousEntities, this.flockingParams);
            }
        }
        
        for (let boid of this.boids) {
            boid.update(deltaTime, dangerousEntities, this.flockingParams.dangerRadius);
        }
        
        if (camera) {
            for (let boid of this.boids) {
                boid.lod.update(camera);
            }
        }
    }

    updateFlockingParam(param, value) {
        this.flockingParams[param] = value;
        
        if (param === 'maxSpeed' || param === 'maxForce') {
            this.boids.forEach(boid => {
                boid[param] = value;
            });
        }
    }
}

export { FishSchool, Boid };
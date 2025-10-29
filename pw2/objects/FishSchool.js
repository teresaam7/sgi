import * as THREE from 'three';
import { Fish, FishSpecies } from './Fish.js';
import { LODLevels } from '../LODManager.js';

class Boid {
    constructor(position, species) {
        this.position = position.clone();
        this.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.5
        );
        this.acceleration = new THREE.Vector3();
        this.species = species;
        
        this.maxSpeed = 1.5;
        this.maxForce = 0.05;
        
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
        
        this.lod.position.copy(this.position);
    }
    
    // Rule 1: Separation - avoid crowding neighbors
    separate(boids, separationDistance = 1.0) {
        const steer = new THREE.Vector3();
        let count = 0;
        
        for (let other of boids) {
            const distance = this.position.distanceTo(other.position);
            
            if (other !== this && distance > 0 && distance < separationDistance) {
                const diff = new THREE.Vector3()
                    .subVectors(this.position, other.position)
                    .normalize()
                    .divideScalar(distance); // Weight by distance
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
    align(boids, neighborDistance = 2.5) {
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
    cohesion(boids, neighborDistance = 2.5) {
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
    
    // Seek a target position
    seek(target) {
        const desired = new THREE.Vector3().subVectors(target, this.position);
        desired.normalize();
        desired.multiplyScalar(this.maxSpeed);
        
        const steer = new THREE.Vector3().subVectors(desired, this.velocity);
        steer.clampLength(0, this.maxForce);
        
        return steer;
    }
    
    // Keep boids within bounds
    boundaries(center, radius) {
        const steer = new THREE.Vector3();
        const distance = this.position.distanceTo(center);
        
        if (distance > radius) {
            const desired = new THREE.Vector3().subVectors(center, this.position);
            desired.normalize();
            desired.multiplyScalar(this.maxSpeed);
            
            steer.subVectors(desired, this.velocity);
            steer.clampLength(0, this.maxForce * 2); // Stronger force for boundaries
        }
        
        return steer;
    }
    
    // Apply flocking behavior
    flock(boids, center, radius) {
        const separation = this.separate(boids, 1.0);
        const alignment = this.align(boids, 2.5);
        const cohesion = this.cohesion(boids, 2.5);
        const boundary = this.boundaries(center, radius);
        
        // Weight the forces
        separation.multiplyScalar(1.5);
        alignment.multiplyScalar(1.0);
        cohesion.multiplyScalar(1.0);
        boundary.multiplyScalar(1.5);
        
        this.acceleration.add(separation);
        this.acceleration.add(alignment);
        this.acceleration.add(cohesion);
        this.acceleration.add(boundary);
    }
    
    // Update position and velocity
    update() {
        // Update velocity
        this.velocity.add(this.acceleration);
        this.velocity.clampLength(0, this.maxSpeed);
        
        // Update position
        this.position.add(this.velocity);
        
        // Reset acceleration
        this.acceleration.multiplyScalar(0);
        
        // Update LOD position
        this.lod.position.copy(this.position);
        
        // Update rotation to face direction of movement
        if (this.velocity.length() > 0.01) {
            const direction = this.velocity.clone().normalize();
            const targetQuaternion = new THREE.Quaternion();
            const up = new THREE.Vector3(0, 1, 0);
            const matrix = new THREE.Matrix4().lookAt(
                new THREE.Vector3(0, 0, 0),
                direction,
                up
            );
            targetQuaternion.setFromRotationMatrix(matrix);
            
            // Smooth rotation
            this.lod.quaternion.slerp(targetQuaternion, 0.1);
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
        
        // Create boids
        for (let i = 0; i < fishCount; i++) {
            const angle = (i / fishCount) * Math.PI * 2;
            const r = Math.random() * radius * 0.5;
            
            const position = new THREE.Vector3(
                center.x + Math.cos(angle) * r,
                center.y + (Math.random() - 0.5) * 1,
                center.z + Math.sin(angle) * r
            );
            
            const boid = new Boid(position, species);
            this.boids.push(boid);
            this.add(boid.lod);
        }
    }
    
    update(deltaTime, camera) {
        // Apply flocking behavior to all boids
        for (let boid of this.boids) {
            boid.flock(this.boids, this.center, this.radius);
        }
        
        // Update all boids
        for (let boid of this.boids) {
            boid.update();
        }
        
        // Update LOD
        if (camera) {
            for (let boid of this.boids) {
                boid.lod.update(camera);
            }
        }
    }
}

export { FishSchool, Boid };
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

class EnvironmentAvoidance {
    constructor() {
        this.staticObstacles = [];
        this.boundingBoxHelper = new THREE.Box3();
        this.boundingSphereHelper = new THREE.Sphere();
    }


    registerObstacle(meshOrConfig, options = {}) {
        let mesh, config;
        
        if (meshOrConfig.mesh || meshOrConfig.center || meshOrConfig.radius) {
            config = meshOrConfig;
            mesh = meshOrConfig.mesh || null;
        } else {
            mesh = meshOrConfig;
            config = options;
        }
        
        if (!mesh && (!config.center || !config.radius)) return;

        if (mesh && !mesh.geometry) {
            const geometries = [];
            mesh.traverse((child) => {
                if (child.isMesh && child.geometry) {
                    const clonedGeo = child.geometry.clone();
                    clonedGeo.applyMatrix4(child.matrixWorld);
                    geometries.push(clonedGeo);
                }
            });
            
            if (geometries.length > 0) {
                const mergedGeometry = BufferGeometryUtils.mergeGeometries(geometries, false);
                
                // Create temporary collider mesh
                const tempMesh = new THREE.Mesh(mergedGeometry, new THREE.MeshBasicMaterial({ visible: false }));
                tempMesh.matrixWorld.copy(mesh.matrixWorld);
                mesh = tempMesh;
                
                geometries.forEach(geo => geo.dispose());
            }
        }

        // Bounding volumes
        let boundingBox = null;
        let boundingSphere = null;
        let center = null;
        let radius = null;

        if (mesh) {
            boundingBox = new THREE.Box3().setFromObject(mesh);
            boundingSphere = new THREE.Sphere();
            boundingBox.getBoundingSphere(boundingSphere);
        }

        center = config.center ? config.center.clone() 
                            : boundingSphere ? boundingSphere.center.clone() : new THREE.Vector3(0,0,0);
        radius = config.radius !== undefined ? config.radius 
                                            : boundingSphere ? boundingSphere.radius : 1;

        const boxSize = boundingBox ? new THREE.Vector3().subVectors(boundingBox.max, boundingBox.min) : new THREE.Vector3(1,1,1);
        const minDim = Math.min(boxSize.x, boxSize.y, boxSize.z);
        const maxDim = Math.max(boxSize.x, boxSize.y, boxSize.z);
        const useBox = config.useBox !== undefined 
            ? config.useBox 
            : (maxDim / minDim > 5);
        
        const obstacle = {
            mesh: mesh,
            boundingBox: boundingBox,
            boundingSphere: boundingSphere,
            avoidanceDistance: config.avoidanceDistance || 2.0,
            inverted: config.inverted || false,
            useBox: useBox,
            center: center,
            radius: radius
        };
        
        this.staticObstacles.push(obstacle);
    }
    
    unregisterObstacle(mesh) {
        const index = this.staticObstacles.findIndex(o => o.mesh === mesh);
        if (index !== -1) {
            this.staticObstacles.splice(index, 1);
        }
    }
    
    updateObstacleBounds(mesh) {
        const obstacle = this.staticObstacles.find(o => o.mesh === mesh);
        if (!obstacle) return;
        
        obstacle.boundingBox.setFromObject(mesh);
        obstacle.boundingBox.getBoundingSphere(obstacle.boundingSphere);
        obstacle.center.copy(obstacle.boundingSphere.center);
        obstacle.radius = obstacle.boundingSphere.radius;
    }
    

    checkCollision(position, avoidanceDistance = 2.0) {
        let closestCollision = null;
        let minDistance = Infinity;
        
        for (const obstacle of this.staticObstacles) {
            // Choose method based on geometry
            const collision = obstacle.useBox
                ? this._testBoundingBoxCollision(position, obstacle, avoidanceDistance)
                : this._testBoundingSphereCollision(position, obstacle, avoidanceDistance);
            
            if (collision && collision.distance < minDistance) {
                minDistance = collision.distance;
                closestCollision = collision;
            }
        }
        
        return closestCollision;
    }
    
   

    _testBoundingSphereCollision(position, obstacle, avoidanceDistance) {
        const { center, radius, inverted } = obstacle;
        
        const distanceToCenter = position.distanceTo(center);
        
        if (inverted) {
            const distanceToWall = radius - distanceToCenter;
            
            if (distanceToWall < avoidanceDistance) {
                const urgency = distanceToWall <= 0 
                    ? 1.0
                    : 1.0 - (distanceToWall / avoidanceDistance);
                
                const avoidDir = new THREE.Vector3()
                    .subVectors(center, position)
                    .normalize();
                
                const surfacePoint = center.clone().add(
                    new THREE.Vector3()
                        .subVectors(position, center)
                        .normalize()
                        .multiplyScalar(radius)
                );
                
                return {
                    type: 'inverted',
                    point: surfacePoint,
                    distance: Math.max(0, distanceToWall),
                    avoidDirection: avoidDir,
                    urgency: urgency,
                    suggestedPosition: position.clone().add(
                        avoidDir.multiplyScalar(Math.max(0.1, avoidanceDistance - distanceToWall))
                    )
                };
            }
            
            return null;
            
        } else {
            const distanceToSurface = distanceToCenter - radius;
            
            if (distanceToSurface < avoidanceDistance && distanceToSurface > 0) {
                const urgency = 1.0 - (distanceToSurface / avoidanceDistance);

                const avoidDir = new THREE.Vector3()
                    .subVectors(position, center)
                    .normalize();
                
                const surfacePoint = center.clone().add(
                    avoidDir.clone().multiplyScalar(radius)
                );
                
                return {
                    type: 'mesh',
                    point: surfacePoint,
                    distance: distanceToSurface,
                    avoidDirection: avoidDir,
                    urgency: urgency,
                    suggestedPosition: position.clone().add(
                        avoidDir.multiplyScalar(avoidanceDistance - distanceToSurface)
                    )
                };
            }
            
            if (distanceToSurface <= 0) {
                const urgency = 1.0;
                const avoidDir = new THREE.Vector3()
                    .subVectors(position, center)
                    .normalize();
                
                return {
                    type: 'mesh',
                    point: center.clone(),
                    distance: 0,
                    avoidDirection: avoidDir,
                    urgency: urgency,
                    suggestedPosition: center.clone().add(
                        avoidDir.multiplyScalar(radius + avoidanceDistance)
                    )
                };
            }
        }
        
        return null;
    }
    

    _testBoundingBoxCollision(position, obstacle, avoidanceDistance) {
        const { boundingBox, inverted } = obstacle;
        
        if (inverted) {
            if (!boundingBox.containsPoint(position)) {
                const center = new THREE.Vector3();
                boundingBox.getCenter(center);
                
                const avoidDir = new THREE.Vector3()
                    .subVectors(center, position)
                    .normalize();
                
                return {
                    type: 'inverted',
                    point: center.clone(),
                    distance: 0,
                    avoidDirection: avoidDir,
                    urgency: 1.0,
                    suggestedPosition: center.clone()
                };
            }
            
            const min = boundingBox.min;
            const max = boundingBox.max;
            
            const distances = [
                position.x - min.x, // Left
                max.x - position.x, // Right
                position.y - min.y, // Floor
                max.y - position.y, // Roof
                position.z - min.z, // Front
                max.z - position.z  // Back
            ];
            
            const minDist = Math.min(...distances);
            
            if (minDist < avoidanceDistance) {
                const urgency = 1.0 - (minDist / avoidanceDistance);
                const faceIndex = distances.indexOf(minDist);
                
                const avoidDir = new THREE.Vector3();
                switch(faceIndex) {
                    case 0: avoidDir.set(1, 0, 0); break;  // Left
                    case 1: avoidDir.set(-1, 0, 0); break; // Right
                    case 2: avoidDir.set(0, 1, 0); break;  // Floor
                    case 3: avoidDir.set(0, -1, 0); break; // Roof
                    case 4: avoidDir.set(0, 0, 1); break;  // Front
                    case 5: avoidDir.set(0, 0, -1); break; // Back
                }
                
                return {
                    type: 'inverted',
                    point: position.clone(),
                    distance: minDist,
                    avoidDirection: avoidDir,
                    urgency: urgency,
                    suggestedPosition: position.clone().add(
                        avoidDir.multiplyScalar(avoidanceDistance - minDist)
                    )
                };
            }
            
            return null;
            
        } else {
            const closestPoint = new THREE.Vector3();
            boundingBox.clampPoint(position, closestPoint);
            
            const distance = position.distanceTo(closestPoint);
            
            if (boundingBox.containsPoint(position)) {
                const min = boundingBox.min;
                const max = boundingBox.max;
                
                const distances = [
                    Math.abs(position.x - min.x), // Left
                    Math.abs(max.x - position.x), // Right
                    Math.abs(position.y - min.y), // Floor
                    Math.abs(max.y - position.y), // Roof
                    Math.abs(position.z - min.z), // Front
                    Math.abs(max.z - position.z)  // Back
                ];
                
                const minDist = Math.min(...distances);
                const faceIndex = distances.indexOf(minDist);
                
                const avoidDir = new THREE.Vector3();
                switch(faceIndex) {
                    case 0: avoidDir.set(-1, 0, 0); break; // Left
                    case 1: avoidDir.set(1, 0, 0); break;  // Right
                    case 2: avoidDir.set(0, -1, 0); break; // Floor
                    case 3: avoidDir.set(0, 1, 0); break;  // Roof
                    case 4: avoidDir.set(0, 0, -1); break; // Front
                    case 5: avoidDir.set(0, 0, 1); break;  // Back
                }
                
                return {
                    type: 'mesh',
                    point: closestPoint,
                    distance: minDist,
                    avoidDirection: avoidDir,
                    urgency: 1.0,
                    suggestedPosition: position.clone().add(
                        avoidDir.multiplyScalar(avoidanceDistance)
                    )
                };
            }
            

            if (distance < avoidanceDistance) {
                const urgency = 1.0 - (distance / avoidanceDistance);
                const avoidDir = new THREE.Vector3()
                    .subVectors(position, closestPoint)
                    .normalize();
                
                return {
                    type: 'mesh',
                    point: closestPoint,
                    distance: distance,
                    avoidDirection: avoidDir,
                    urgency: urgency,
                    suggestedPosition: position.clone().add(
                        avoidDir.multiplyScalar(avoidanceDistance - distance)
                    )
                };
            }
        }
        
        return null;
    }
    

    computeAvoidanceForce(position, maxForce, avoidanceDistance = 2.0) {
        const collision = this.checkCollision(position, avoidanceDistance);
        
        if (!collision) return new THREE.Vector3();
        
        const avoidForce = collision.avoidDirection
            .clone()
            .multiplyScalar(collision.urgency * maxForce * 5.0);
        
        return avoidForce;
    }
    
    
    getClosestObstacle(position) {
        let closest = null;
        let minDist = Infinity;
        
        for (const obstacle of this.staticObstacles) {
            const dist = position.distanceTo(obstacle.center);
            const surfaceDist = obstacle.inverted 
                ? obstacle.radius - dist 
                : dist - obstacle.radius;
            
            if (surfaceDist < minDist) {
                minDist = surfaceDist;
                closest = obstacle;
            }
        }
        
        return { obstacle: closest, distance: minDist };
    }
    
    clear() {
        this.staticObstacles = [];
    }
}

export { EnvironmentAvoidance };
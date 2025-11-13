import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';

// Extend THREE.BufferGeometry with BVH methods
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

class BVHManager {
    constructor() {
        this.bvhEnabled = false;
        this.entities = new Map(); // Map<object, BVHData>
        this.submarineBVH = null;
        this.fishBVHs = [];
        this.boidBVHs = [];
    }

    setEnabled(enabled) {
        this.bvhEnabled = enabled;
        console.log(`BVH acceleration ${enabled ? 'enabled' : 'disabled'}`);
    }

    register(entity, type, geometry = null) {
        if (!entity) return;

        const data = {
            type: type,
            entity: entity,
            boundingBox: new THREE.Box3(),
            boundingSphere: new THREE.Sphere(),
            geometry: geometry,
            bvh: null
        };

        // Create BVH for the geometry if provided
        if (geometry && geometry.isBufferGeometry) {
            // Ensure geometry has an index
            if (!geometry.index) {
                console.warn('Geometry without index, computing index...');
                geometry = geometry.toNonIndexed();
            }
            
            // Compute BVH
            geometry.computeBoundsTree();
            data.bvh = geometry.boundsTree;
        }

        this.entities.set(entity, data);
        
        // Update initial bounds
        this.updateBounds(entity);

        // Add to type-specific lists
        if (type === 'submarine') {
            this.submarineBVH = data;
        } else if (type === 'fish') {
            this.fishBVHs.push(data);
        } else if (type === 'boid') {
            this.boidBVHs.push(data);
        }
    }

    unregister(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        // Remove from type-specific lists
        if (data.type === 'submarine') {
            this.submarineBVH = null;
        } else if (data.type === 'fish') {
            const index = this.fishBVHs.indexOf(data);
            if (index > -1) this.fishBVHs.splice(index, 1);
        } else if (data.type === 'boid') {
            const index = this.boidBVHs.indexOf(data);
            if (index > -1) this.boidBVHs.splice(index, 1);
        }

        // Dispose BVH
        if (data.geometry && data.geometry.boundsTree) {
            data.geometry.disposeBoundsTree();
        }

        this.entities.delete(entity);
    }

    updateBounds(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        // Update bounding box
        data.boundingBox.setFromObject(entity);
        
        // Update bounding sphere
        data.boundingBox.getBoundingSphere(data.boundingSphere);
    }

    updateAllBounds() {
        for (const [entity, data] of this.entities) {
            this.updateBounds(entity);
        }
    }

    findEntitiesInRadius(position, radius, excludeEntity = null, types = null) {
        if (!this.bvhEnabled) {
            return this.findEntitiesInRadiusBruteForce(position, radius, excludeEntity, types);
        }

        const results = [];
        const radiusSq = radius * radius;

        for (const [entity, data] of this.entities) {
            if (entity === excludeEntity) continue;
            if (types && !types.includes(data.type)) continue;

            // Quick sphere test first
            const distSq = data.boundingSphere.center.distanceToSquared(position);
            const totalRadius = data.boundingSphere.radius + radius;
            
            if (distSq < totalRadius * totalRadius) {
                // More accurate test with bounding box
                const closestPoint = new THREE.Vector3();
                data.boundingBox.clampPoint(position, closestPoint);
                const actualDistSq = position.distanceToSquared(closestPoint);
                
                if (actualDistSq < radiusSq) {
                    results.push({
                        entity: entity,
                        distance: Math.sqrt(actualDistSq),
                        type: data.type
                    });
                }
            }
        }

        return results;
    }


    findEntitiesInRadiusBruteForce(position, radius, excludeEntity = null, types = null) {
        const results = [];
        const radiusSq = radius * radius;

        for (const [entity, data] of this.entities) {
            if (entity === excludeEntity) continue;
            if (types && !types.includes(data.type)) continue;

            const distSq = entity.position.distanceToSquared(position);
            if (distSq < radiusSq) {
                results.push({
                    entity: entity,
                    distance: Math.sqrt(distSq),
                    type: data.type
                });
            }
        }

        return results;
    }

    checkIntersection(entity1, entity2) {
        const data1 = this.entities.get(entity1);
        const data2 = this.entities.get(entity2);
        
        if (!data1 || !data2) return false;

        if (this.bvhEnabled) {
            // Use bounding box intersection
            return data1.boundingBox.intersectsBox(data2.boundingBox);
        } else {
            // Brute force sphere test
            return data1.boundingSphere.intersectsSphere(data2.boundingSphere);
        }
    }

    getEntitiesByType(type) {
        const results = [];
        for (const [entity, data] of this.entities) {
            if (data.type === type) {
                results.push(entity);
            }
        }
        return results;
    }

    clear() {
        // Dispose all BVHs
        for (const [entity, data] of this.entities) {
            if (data.geometry && data.geometry.boundsTree) {
                data.geometry.disposeBoundsTree();
            }
        }

        this.entities.clear();
        this.submarineBVH = null;
        this.fishBVHs = [];
        this.boidBVHs = [];
    }

    getStats() {
        return {
            enabled: this.bvhEnabled,
            totalEntities: this.entities.size,
            submarine: this.submarineBVH ? 1 : 0,
            fish: this.fishBVHs.length,
            boids: this.boidBVHs.length
        };
    }
}

export { BVHManager };
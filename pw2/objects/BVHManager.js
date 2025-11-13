import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

class BVHManager {
    constructor(scene) {
        this.scene = scene;
        this.bvhEnabled = false;
        this.entities = new Map();
        this.submarineBVH = null;
        this.fishBVHs = [];
        this.boidBVHs = [];
        
        this.visualizeBounds = false;
        this.boundingBoxHelpers = new Map();
        this.bvhDepth = 10; 
    }

    setEnabled(enabled) {
        this.bvhEnabled = enabled;
        console.log(`BVH acceleration ${enabled ? 'enabled' : 'disabled'}`);
    }

    setVisualization(enabled) {
        this.visualizeBounds = enabled;
        
        if (enabled) {
            this.createAllHelpers();
        } else {
            this.removeAllHelpers();
        }
    }

    setBVHDepth(depth) {
        this.bvhDepth = Math.max(1, Math.min(depth, 20));
        if (this.visualizeBounds) {
            this.rebuildAllBVH();
        }
    }

    ensureIndexedGeometry(geometry) {
        if (!geometry || !geometry.isBufferGeometry) {
            console.warn('Invalid geometry provided');
            return null;
        }

        const indexedGeometry = geometry.clone();

        if (indexedGeometry.index) {
            return indexedGeometry;
        }

        console.log('Creating index for non-indexed geometry...');

        const position = indexedGeometry.attributes.position;
        if (!position) {
            console.error('Geometry has no position attribute');
            return null;
        }

        const indices = [];
        for (let i = 0; i < position.count; i++) {
            indices.push(i);
        }

        indexedGeometry.setIndex(indices);
        
        if (!indexedGeometry.attributes.normal) {
            indexedGeometry.computeVertexNormals();
        }

        return indexedGeometry;
    }

    register(entity, type, geometry = null) {
        if (!entity) return;

        const data = {
            type: type,
            entity: entity,
            boundingBox: new THREE.Box3(),
            boundingSphere: new THREE.Sphere(),
            geometry: null,
            bvh: null
        };

        if (geometry) {
            const indexedGeometry = this.ensureIndexedGeometry(geometry);
            
            if (indexedGeometry) {
                try {
                    indexedGeometry.computeBoundsTree({
                        maxDepth: this.bvhDepth,
                        verbose: false
                    });
                    
                    data.geometry = indexedGeometry;
                    data.bvh = indexedGeometry.boundsTree;
                    
                    console.log(`✓ BVH created for ${type}:`, {
                        triangles: indexedGeometry.index.count / 3,
                        depth: this.bvhDepth,
                        hasBVH: !!data.bvh
                    });
                } catch (error) {
                    console.error(`✗ Failed to create BVH for ${type}:`, error);
                }
            }
        }

        this.entities.set(entity, data);
        this.updateBounds(entity);

        if (type === 'submarine') {
            this.submarineBVH = data;
        } else if (type === 'fish') {
            this.fishBVHs.push(data);
        } else if (type === 'boid') {
            this.boidBVHs.push(data);
        }

        if (this.visualizeBounds) {
            this.createHelper(entity, data);
        }
    }

    unregister(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        if (data.type === 'submarine') {
            this.submarineBVH = null;
        } else if (data.type === 'fish') {
            const index = this.fishBVHs.indexOf(data);
            if (index > -1) this.fishBVHs.splice(index, 1);
        } else if (data.type === 'boid') {
            const index = this.boidBVHs.indexOf(data);
            if (index > -1) this.boidBVHs.splice(index, 1);
        }

        if (data.geometry && data.geometry.boundsTree) {
            data.geometry.disposeBoundsTree();
        }

        this.removeHelper(entity);

        this.entities.delete(entity);
    }

    updateBounds(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        data.boundingBox.setFromObject(entity);
        data.boundingBox.getBoundingSphere(data.boundingSphere);

        // Update helper if it exists
        if (this.visualizeBounds) {
            this.updateHelper(entity, data);
        }
    }

    createHelper(entity, data) {
        // Remove old helper if exists
        this.removeHelper(entity);

        const helper = new THREE.Box3Helper(data.boundingBox, 0x00ff00);
        this.scene.add(helper);
        this.boundingBoxHelpers.set(entity, helper);
    }

    updateHelper(entity, data) {
        const helper = this.boundingBoxHelpers.get(entity);
        if (helper) {
            helper.box.copy(data.boundingBox);
        }
    }

    /**
     * Remove helper
     */
    removeHelper(entity) {
        const helper = this.boundingBoxHelpers.get(entity);
        if (helper) {
            this.scene.remove(helper);
            helper.geometry.dispose();
            helper.material.dispose();
            this.boundingBoxHelpers.delete(entity);
        }
    }

    createAllHelpers() {
        for (const [entity, data] of this.entities) {
            this.createHelper(entity, data);
        }
    }

    removeAllHelpers() {
        for (const entity of this.entities.keys()) {
            this.removeHelper(entity);
        }
    }

    rebuildAllBVH() {
        console.log(`Rebuilding all BVH with depth ${this.bvhDepth}...`);
        
        for (const [entity, data] of this.entities) {
            if (data.geometry) {
                if (data.geometry.boundsTree) {
                    data.geometry.disposeBoundsTree();
                }

                try {
                    data.geometry.computeBoundsTree({
                        maxDepth: this.bvhDepth,
                        verbose: false
                    });
                    data.bvh = data.geometry.boundsTree;
                } catch (error) {
                    console.error(`Failed to rebuild BVH for ${data.type}:`, error);
                }
            }
        }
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

            const distSq = data.boundingSphere.center.distanceToSquared(position);
            const totalRadius = data.boundingSphere.radius + radius;
            
            if (distSq < totalRadius * totalRadius) {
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
            return data1.boundingBox.intersectsBox(data2.boundingBox);
        } else {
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
        this.removeAllHelpers();
        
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
            visualizing: this.visualizeBounds,
            depth: this.bvhDepth,
            totalEntities: this.entities.size,
            submarine: this.submarineBVH ? 1 : 0,
            fish: this.fishBVHs.length,
            boids: this.boidBVHs.length
        };
    }
}

export { BVHManager };
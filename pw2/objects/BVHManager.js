import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
        this.visualizeBVHStructure = false;
        this.boundingBoxHelpers = new Map();
        this.bvhVisualizers = new Map();
        this.bvhDepth = 10;
        this.maxBoxes = 5000; 
        
        this.mergeGeometries = mergeGeometries;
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

    setBVHStructureVisualization(enabled) {
        this.visualizeBVHStructure = enabled;
        
        if (enabled) {
            this.createAllBVHVisualizers();
        } else {
            this.removeAllBVHVisualizers();
        }
    }

    setBVHDepth(depth) {
        this.bvhDepth = Math.max(1, Math.min(depth, 20));
        this.rebuildAllBVH();
        if (this.visualizeBVHStructure) {
            this.removeAllBVHVisualizers();
            setTimeout(() => this.createAllBVHVisualizers(), 100);
        }
    }

    setMaxBoxes(max) {
        this.maxBoxes = Math.max(100, Math.min(max, 50000));
        if (this.visualizeBVHStructure) {
            this.removeAllBVHVisualizers();
            setTimeout(() => this.createAllBVHVisualizers(), 100);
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
            type, entity,
            boundingBox: new THREE.Box3(),
            boundingSphere: new THREE.Sphere(),
            geometry: null, bvh: null, mesh: null,
            childBVHs: []
        };

        if (geometry) {
            const indexedGeometry = this.ensureIndexedGeometry(geometry);
            if (indexedGeometry) {
                indexedGeometry.computeBoundsTree({ maxDepth: this.bvhDepth, verbose: false });
                data.geometry = data.bvh = indexedGeometry;
                data.bvh = indexedGeometry.boundsTree;
                data.mesh = new THREE.Mesh(indexedGeometry, new THREE.MeshBasicMaterial({ visible: false }));
                data.mesh.matrixWorld.copy(entity.matrixWorld);
            }
        } else {
            entity.traverse((child) => {
                if (child.isMesh && child.geometry) {
                    const indexedGeometry = this.ensureIndexedGeometry(child.geometry);
                    if (indexedGeometry?.index?.count > 0) {
                        if (!indexedGeometry.boundsTree) {
                            indexedGeometry.computeBoundsTree({ maxDepth: this.bvhDepth, verbose: false });
                        }
                        data.childBVHs.push({
                            mesh: child,
                            geometry: indexedGeometry,
                            bvh: indexedGeometry.boundsTree,
                            worldMatrix: child.matrixWorld.clone()
                        });
                    }
                }
            });
        }

        this.entities.set(entity, data);
        this.updateBounds(entity);

        if (type === 'submarine') this.submarineBVH = data;
        else if (type === 'fish') this.fishBVHs.push(data);
        else if (type === 'boid') this.boidBVHs.push(data);

        if (this.visualizeBounds) this.createHelper(entity, data);
        if (this.visualizeBVHStructure) this.createBVHVisualizer(entity, data);
    }

    traverseBVH(bvh, mesh, targetDepth) {
        const bounds = [];
        bvh.shapecast({
            intersectsBounds: (box, isLeaf, score, depth, nodeIndex) => {
                if (depth <= targetDepth) {
                    bounds.push({ box: box.clone(), depth, isLeaf, nodeIndex });
                }
                return !isLeaf && depth < targetDepth ? 1 : 0;
            }
        });
        return bounds;
    }

    createBVHVisualizer(entity, data) {
        this.removeBVHVisualizer(entity);
        const group = new THREE.Group();
        group.name = `BVH_${data.type}`;
        
        if (data.type === 'submarine') {
            if (data.mesh?.geometry?.boundsTree) {
                const bounds = this.traverseBVH(data.mesh.geometry.boundsTree, data.mesh, this.bvhDepth).slice(0, this.maxBoxes);
                bounds.forEach(({ box, depth }) => this.createBVHBox(box, depth, group, data.entity.matrixWorld));
            } else if (data.childBVHs?.length > 0) {
                const allBounds = [];
                data.childBVHs.forEach((childData, index) => {
                    if (childData.bvh) {
                        this.traverseBVH(childData.bvh, childData.mesh, this.bvhDepth).forEach(boundData => {
                            allBounds.push({ ...boundData, componentIndex: index, worldMatrix: childData.mesh.matrixWorld });
                        });
                    }
                });
                
                allBounds.slice(0, this.maxBoxes).forEach(({ box, depth, componentIndex, worldMatrix }) => {
                    this.createBVHBox(box, depth, group, worldMatrix, componentIndex / data.childBVHs.length);
                });
            }
        }
        
        if (group.children.length > 0) {
            this.scene.add(group);
            this.bvhVisualizers.set(entity, group);
        }
    }

    removeBVHVisualizer(entity) {
        const visualizer = this.bvhVisualizers.get(entity);
        if (visualizer) {
            visualizer.traverse(child => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            });
            this.scene.remove(visualizer);
            this.bvhVisualizers.delete(entity);
        }
    }

    createAllBVHVisualizers() {
        for (const [entity, data] of this.entities) {
            this.createBVHVisualizer(entity, data);
        }
    }

    removeAllBVHVisualizers() {
        for (const entity of this.entities.keys()) {
            this.removeBVHVisualizer(entity);
        }
    }

    createBVHBox(box, depth, group, worldMatrix, colorOffset = 0) {
        const worldBox = box.clone();
        worldBox.applyMatrix4(worldMatrix);
        const helper = new THREE.Box3Helper(worldBox, new THREE.Color().setHSL(((depth / this.bvhDepth) + colorOffset * 0.1) % 1.0, 1.0, 0.5));
        helper.material.transparent = true;
        helper.material.opacity = 0.08 + (depth / this.bvhDepth) * 0.27;
        helper.material.depthTest = true;
        helper.material.depthWrite = false;
        group.add(helper);
    }

    updateAllBVHVisualizers() {
        for (const [entity, visualizer] of this.bvhVisualizers) {
            const data = this.entities.get(entity);
            if (data) {
                this.removeBVHVisualizer(entity);
                this.createBVHVisualizer(entity, data);
            }
        }
    }

    unregister(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        if (data.type === 'submarine') this.submarineBVH = null;
        else if (data.type === 'fish') this.fishBVHs.splice(this.fishBVHs.indexOf(data), 1);
        else if (data.type === 'boid') this.boidBVHs.splice(this.boidBVHs.indexOf(data), 1);

        if (data.geometry?.boundsTree) data.geometry.disposeBoundsTree();
        data.childBVHs?.forEach(childData => childData.geometry?.boundsTree && childData.geometry.disposeBoundsTree());
        if (data.mesh?.material) data.mesh.material.dispose();

        this.removeHelper(entity);
        this.removeBVHVisualizer(entity);
        this.entities.delete(entity);
    }

    updateBounds(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        if (!entity.matrixWorldNeedsUpdate) {
            entity.updateMatrixWorld(true);
        }

        data.boundingBox.setFromObject(entity);
        data.boundingBox.getBoundingSphere(data.boundingSphere);
        
        if (data.mesh) {
            data.mesh.updateMatrixWorld(true);
            data.mesh.matrixWorld.copy(entity.matrixWorld);
        }
        
        data.childBVHs?.forEach(childData => {
            childData.mesh.updateMatrixWorld(true);
            childData.worldMatrix.copy(childData.mesh.matrixWorld);
        });
        
        if (this.visualizeBounds) this.updateHelper(entity, data);
    }

    createHelper(entity, data) {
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
        for (const [entity, data] of this.entities) {
            if (data.geometry) {
                if (data.geometry.boundsTree) data.geometry.disposeBoundsTree();
                data.geometry.computeBoundsTree({ maxDepth: this.bvhDepth, verbose: false });
                data.bvh = data.geometry.boundsTree;
                if (data.mesh) data.mesh.geometry.boundsTree = data.bvh;
            }
            
            data.childBVHs?.forEach((childData) => {
                if (childData.geometry.boundsTree) childData.geometry.disposeBoundsTree();
                childData.geometry.computeBoundsTree({ maxDepth: this.bvhDepth, verbose: false });
                childData.bvh = childData.geometry.boundsTree;
                childData.worldMatrix.copy(childData.mesh.matrixWorld);
            });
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
        const sphere = new THREE.Sphere(position, radius);

        for (const [entity, data] of this.entities) {
            if (entity === excludeEntity) continue;
            if (types && !types.includes(data.type)) continue;

            // Verificação rápida com bounding sphere
            const distSq = data.boundingSphere.center.distanceToSquared(position);
            const totalRadius = data.boundingSphere.radius + radius;
            
            if (distSq < totalRadius * totalRadius) {
                let closestDistance = Infinity;
                
                // Usar BVH único
                if (data.mesh && data.mesh.geometry && data.mesh.geometry.boundsTree) {
                    const invMat = new THREE.Matrix4().copy(data.mesh.matrixWorld).invert();
                    const localSphere = sphere.clone().applyMatrix4(invMat);
                    
                    data.mesh.geometry.boundsTree.shapecast({
                        intersectsBounds: (box) => {
                            const dist = box.distanceToPoint(localSphere.center);
                            if (dist < localSphere.radius) {
                                closestDistance = Math.min(closestDistance, dist);
                                return 1;
                            }
                            return 0;
                        }
                    });
                }
                else if (data.childBVHs && data.childBVHs.length > 0) {
                    data.childBVHs.forEach((childData) => {
                        if (childData.bvh) {
                            const invMat = new THREE.Matrix4().copy(childData.worldMatrix).invert();
                            const localSphere = sphere.clone().applyMatrix4(invMat);
                            
                            childData.bvh.shapecast({
                                intersectsBounds: (box) => {
                                    const dist = box.distanceToPoint(localSphere.center);
                                    if (dist < localSphere.radius) {
                                        closestDistance = Math.min(closestDistance, dist);
                                        return 1;
                                    }
                                    return 0;
                                }
                            });
                        }
                    });
                }
                else {
                    const closestPoint = new THREE.Vector3();
                    data.boundingBox.clampPoint(position, closestPoint);
                    closestDistance = position.distanceTo(closestPoint);
                }
                
                if (closestDistance < radius) {
                    results.push({
                        entity: entity,
                        distance: closestDistance,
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
        this.removeAllBVHVisualizers();
        
        for (const [entity, data] of this.entities) {
            if (data.geometry?.boundsTree) data.geometry.disposeBoundsTree();
            data.childBVHs?.forEach(childData => childData.geometry?.boundsTree && childData.geometry.disposeBoundsTree());
            if (data.mesh?.material) data.mesh.material.dispose();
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
            visualizingStructure: this.visualizeBVHStructure,
            depth: this.bvhDepth,
            totalEntities: this.entities.size,
            submarine: this.submarineBVH ? 1 : 0,
            fish: this.fishBVHs.length,
            boids: this.boidBVHs.length
        };
    }
}

export { BVHManager };
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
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
        this.staticColliders = new Map(); 
        
        this.visualizeBounds = false;
        this.visualizeBVHStructure = false;
        this.boundingBoxHelpers = new Map();
        this.bvhVisualizers = new Map();
        this.bvhDepth = 10;
        this.maxBoxes = 5000;
        
        this.raycaster = new THREE.Raycaster();
        this.raycaster.firstHitOnly = true;
    }

    setEnabled(enabled) {
        this.bvhEnabled = enabled;
        console.log(`BVH acceleration ${enabled ? 'enabled' : 'disabled'}`);
    }

    setVisualization(enabled) {
        this.visualizeBounds = enabled;
        if (enabled) this.createAllHelpers();
        else this.removeAllHelpers();
    }

    setBVHStructureVisualization(enabled) {
        this.visualizeBVHStructure = enabled;
        if (enabled) this.createAllBVHVisualizers();
        else this.removeAllBVHVisualizers();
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
        if (!geometry?.isBufferGeometry) {
            console.warn('Invalid geometry provided');
            return null;
        }

        const indexedGeometry = geometry.clone();
        if (indexedGeometry.index) return indexedGeometry;

        const position = indexedGeometry.attributes.position;
        if (!position) {
            console.error('Geometry has no position attribute');
            return null;
        }

        if (indexedGeometry.mergeVertices) {
            indexedGeometry.mergeVertices();
        } else {
            const indices = [];
            for (let i = 0; i < position.count; i++) {
                indices.push(i);
            }
            indexedGeometry.setIndex(indices);
        }
        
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
                data.geometry = indexedGeometry;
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
        const helper = new THREE.Box3Helper(
            worldBox, 
            new THREE.Color().setHSL(
                ((depth / this.bvhDepth) + colorOffset * 0.1) % 1.0, 
                1.0, 
                0.5
            )
        );
        helper.material.transparent = true;
        helper.material.opacity = 0.08 + (depth / this.bvhDepth) * 0.27;
        helper.material.depthTest = true;
        helper.material.depthWrite = false;
        group.add(helper);
    }

    updateAllBVHVisualizers() {
        for (const [entity, visualizer] of this.bvhVisualizers) {
            const data = this.entities.get(entity);
            if (data && entity.matrixWorldNeedsUpdate) {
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
        data.childBVHs?.forEach(childData => 
            childData.geometry?.boundsTree && childData.geometry.disposeBoundsTree());
        if (data.mesh?.material) data.mesh.material.dispose();

        this.removeHelper(entity);
        this.removeBVHVisualizer(entity);
        this.entities.delete(entity);
    }

    updateBounds(entity) {
        const data = this.entities.get(entity);
        if (!data) return;

        entity.updateMatrixWorld(true);

        data.boundingBox.setFromObject(entity);
        data.boundingBox.getBoundingSphere(data.boundingSphere);
        
        if (data.mesh) {
            data.mesh.matrixWorld.copy(entity.matrixWorld);
        }
        
        data.childBVHs?.forEach(childData => {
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
        if (helper) helper.box.copy(data.boundingBox);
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
        for (const entity of this.entities.keys()) {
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
                
                if (data.mesh?.geometry?.boundsTree) {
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
                } else if (data.childBVHs?.length > 0) {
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
                } else {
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


    registerStaticCollider(name, entityOrMesh, options = {}) {
        let mesh = entityOrMesh;
        let geometries = [];
        
        if (!entityOrMesh.geometry) {
            entityOrMesh.traverse((child) => {
                if (child.isMesh && child.geometry) {
                    const clonedGeo = child.geometry.clone();
                    clonedGeo.applyMatrix4(child.matrixWorld);
                    geometries.push(clonedGeo);
                }
            });
            
            if (geometries.length === 0) {
                console.warn(`No geometries found for collider: ${name}`);
                return;
            }
            
            const mergedGeometry = BufferGeometryUtils.mergeGeometries(geometries, false);
            
            // Create temporary collider mesh
            mesh = new THREE.Mesh(mergedGeometry, new THREE.MeshBasicMaterial({ visible: false }));
            mesh.matrixWorld.copy(entityOrMesh.matrixWorld);
            geometries.forEach(geo => geo.dispose());
        }
        
        const geometry = this.ensureIndexedGeometry(mesh.geometry);
        if (!geometry) return;

        if (!geometry.boundsTree) {
            geometry.computeBoundsTree({ 
                maxDepth: this.bvhDepth, 
                verbose: false 
            });
        }

        const collider = {
            name,
            mesh,
            geometry,
            bvh: geometry.boundsTree,
            inverted: options.inverted || false,
            avoidanceDistance: options.avoidanceDistance || 2.0,
            boundingBox: new THREE.Box3().setFromObject(mesh),
            boundingSphere: new THREE.Sphere()
        };

        collider.boundingBox.getBoundingSphere(collider.boundingSphere);

        this.staticColliders.set(name, collider);

        if (this.visualizeBVHStructure) {
            this.createStaticColliderVisualizer(name, collider);
        }
    }

    unregisterStaticCollider(name) {
        const collider = this.staticColliders.get(name);
        if (collider) {
            if (collider.geometry.boundsTree) {
                collider.geometry.disposeBoundsTree();
            }
            this.removeStaticColliderVisualizer(name);
            this.staticColliders.delete(name);
        }
    }


    checkEnvironmentCollision(entity, avoidanceDistance = 2.0) {
        if (!this.bvhEnabled) return null;

        const position = entity.position;
        const velocity = entity.userData.velocity || new THREE.Vector3(0, 0, 1);
        
        let closestCollision = null;
        let minDistance = Infinity;

        for (const [name, collider] of this.staticColliders) {
            const distToBounds = position.distanceTo(collider.boundingSphere.center);
            const maxCheckDist = collider.boundingSphere.radius + avoidanceDistance;
            
            if (distToBounds > maxCheckDist) continue;

            const collision = this.findClosestPointOnMesh(
                position,
                velocity,
                collider,
                avoidanceDistance
            );

            if (collision && collision.distance < minDistance) {
                minDistance = collision.distance;
                closestCollision = {
                    ...collision,
                    colliderName: name,
                    urgency: 1.0 - (collision.distance / avoidanceDistance)
                };
            }
        }

        return closestCollision;
    }

    checkPointCollision(position, colliderName, threshold = 0.5) {
        const collider = this.staticColliders.get(colliderName);
        if (!collider) return false;
        
        // Quick bounding sphere check
        const distToBounds = position.distanceTo(collider.boundingSphere.center);
        if (distToBounds > collider.boundingSphere.radius + threshold) return false;
        
        // Detailed BVH check
        const bvh = collider.bvh;
        if (!bvh) return collider.boundingBox.containsPoint(position);
        
        const invMatrix = new THREE.Matrix4().copy(collider.mesh.matrixWorld).invert();
        const localPos = position.clone().applyMatrix4(invMatrix);
        
        let hit = false;
        bvh.shapecast({
            intersectsBounds: (box) => {
                return box.distanceToPoint(localPos) < threshold;
            },
            intersectsTriangle: () => {
                hit = true;
                return true; // Stop on first hit
            }
        });
        
        return hit;
    }

    findClosestPointOnMesh(position, velocity, collider, maxDistance) {
        const mesh = collider.mesh;
        const bvh = collider.bvh;
        
        if (!bvh) return null;

        const invMatrix = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
        const localPos = position.clone().applyMatrix4(invMatrix);

        let closestDistance = Infinity;
        let closestPoint = null;
        let closestNormal = null;
        let closestFaceIndex = null;

        bvh.shapecast({
            intersectsBounds: (box) => {
                const dist = box.distanceToPoint(localPos);
                if (dist > closestDistance) return false;
                if (dist > maxDistance) return false;
                return true;
            },

            intersectsTriangle: (triangle, triangleIndex, contained, depth) => {
                const point = new THREE.Vector3();
                triangle.closestPointToPoint(localPos, point);
                
                const dist = localPos.distanceTo(point);
                
                if (dist < closestDistance) {
                    closestDistance = dist;
                    closestPoint = point.clone();
                    closestNormal = triangle.getNormal(new THREE.Vector3());
                    closestFaceIndex = triangleIndex;
                }

                return false;
            }
        });

        if (closestPoint) {
            const worldPoint = closestPoint.applyMatrix4(mesh.matrixWorld);
            const worldNormal = closestNormal
                .transformDirection(mesh.matrixWorld)
                .normalize();

            if (collider.inverted) {
                worldNormal.negate();
            }

            const actualDistance = position.distanceTo(worldPoint);
            if (actualDistance < maxDistance) {
                const suggestedPos = worldPoint.clone()
                    .add(worldNormal.multiplyScalar(maxDistance));

                return {
                    type: 'mesh',
                    point: worldPoint,
                    normal: worldNormal,
                    distance: actualDistance,
                    avoidDirection: worldNormal.clone(),
                    suggestedPosition: suggestedPos,
                    faceIndex: closestFaceIndex
                };
            }
        }

        return null;
    }


    applyAvoidanceForce(velocity, collision, strength = 0.5) {
        if (!collision) return velocity;
        
        const urgency = Math.min(collision.urgency || 0, 1.0);
        const avoidForce = collision.avoidDirection
            .clone()
            .multiplyScalar(urgency * strength);
        
        const newVelocity = velocity.clone()
            .add(avoidForce)
            .normalize()
            .multiplyScalar(velocity.length());
        
        return newVelocity;
    }


    createStaticColliderVisualizer(name, collider) {
        this.removeStaticColliderVisualizer(name);
        
        const group = new THREE.Group();
        group.name = `StaticCollider_${name}`;
        
        if (collider.bvh) {
            const bounds = this.traverseBVH(
                collider.bvh, 
                collider.mesh, 
                this.bvhDepth
            ).slice(0, this.maxBoxes);
            
            bounds.forEach(({ box, depth }) => {
                const worldBox = box.clone();
                worldBox.applyMatrix4(collider.mesh.matrixWorld);
                
                const color = collider.inverted ? 0xff0000 : 0x00ff00;
                const helper = new THREE.Box3Helper(worldBox, color);
                helper.material.transparent = true;
                helper.material.opacity = 0.05 + (depth / this.bvhDepth) * 0.15;
                group.add(helper);
            });
        }
        
        if (group.children.length > 0) {
            this.scene.add(group);
            this.bvhVisualizers.set(`static_${name}`, group);
        }
    }

    removeStaticColliderVisualizer(name) {
        const visualizer = this.bvhVisualizers.get(`static_${name}`);
        if (visualizer) {
            visualizer.traverse(child => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            });
            this.scene.remove(visualizer);
            this.bvhVisualizers.delete(`static_${name}`);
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
            data.childBVHs?.forEach(childData => 
                childData.geometry?.boundsTree && childData.geometry.disposeBoundsTree());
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
            boids: this.boidBVHs.length,
            worldBounds: this.worldBounds
        };
    }
}

export { BVHManager };
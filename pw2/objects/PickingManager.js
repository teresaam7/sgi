import * as THREE from 'three';

class PickingManager {
    constructor(scene, camera, bvhManager = null) {
        this.scene = scene;
        this.camera = camera;
        this.bvhManager = bvhManager;
        this.enabled = true; 
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.selectionMarker = null;
        this.pickableEntities = new Map();
        this.defaultHighlightStrategies = this._createDefaultStrategies();
        this.onMouseClick = this.onMouseClick.bind(this);
        window.addEventListener('click', this.onMouseClick);
    }

    setEnabled(enabled) {
        this.enabled = !!enabled;
        if (!this.enabled) {
            this.clearSelection();
        }
    }

    _createDefaultStrategies() {
        return {
            'mesh': {
                highlight: (entity) => {
                    entity.traverse(child => {
                        if (child.isMesh && child.material) {
                            if (!child.userData.originalMaterial) {
                                child.userData.originalMaterial = child.material;
                            }
                            const highlightMaterial = child.material.clone();
                            if (highlightMaterial.emissive) {
                                highlightMaterial.emissive.set(0xffff00);
                            }
                            child.material = highlightMaterial;
                        }
                    });
                },
                unhighlight: (entity) => {
                    entity.traverse(child => {
                        if (child.isMesh && child.userData.originalMaterial) {
                            if (child.material !== child.userData.originalMaterial) {
                                child.material.dispose();
                                child.material = child.userData.originalMaterial;
                            }
                            delete child.userData.originalMaterial;
                        }
                    });
                }
            },
            'lod': {
                highlight: (entity) => {
                    entity.traverse(child => {
                        if (child.isMesh && child.material) {
                            if (!child.userData.originalMaterial) {
                                child.userData.originalMaterial = child.material;
                            }
                            const highlightMaterial = child.material.clone();
                            if (highlightMaterial.emissive) {
                                highlightMaterial.emissive.set(0xffff00);
                            }
                            child.material = highlightMaterial;
                        }
                    });
                },
                unhighlight: (entity) => {
                    entity.traverse(child => {
                        if (child.isMesh && child.userData.originalMaterial) {
                            if (child.material !== child.userData.originalMaterial) {
                                child.material.dispose();
                                child.material = child.userData.originalMaterial;
                            }
                            delete child.userData.originalMaterial;
                        }
                    });
                }
            },
            'boid': {
                highlight: (entity) => {
                    if (entity.setSelected) {
                        entity.setSelected(true);
                    }
                },
                unhighlight: (entity) => {
                    if (entity.setSelected) {
                        entity.setSelected(false);
                    }
                }
            },
            'scale': {
                highlight: (entity) => {
                    if (!entity.userData) {
                        entity.userData = {};
                    }
                    if (!entity.userData.originalScale) {
                        entity.userData.originalScale = entity.scale.clone();
                    }
                    entity.userData.isHighlighted = true;
                },
                unhighlight: (entity) => {
                    if (!entity.userData) {
                        entity.userData = {};
                    }
                    entity.userData.isHighlighted = false;
                    if (entity.userData.originalScale) {
                        entity.scale.copy(entity.userData.originalScale);
                        delete entity.userData.originalScale;
                    }
                }
            }
        };
    }

    registerPickable(entity, type, highlightStrategy = 'mesh') {
        if (!entity) {
            return;
        }

        let strategy;
        if (typeof highlightStrategy === 'string') {
            strategy = this.defaultHighlightStrategies[highlightStrategy];
            if (!strategy) {
                strategy = this.defaultHighlightStrategies['mesh'];
            }
        } else if (highlightStrategy && typeof highlightStrategy.highlight === 'function') {
            strategy = highlightStrategy;
        } else {
            strategy = this.defaultHighlightStrategies['mesh'];
        }

        this.pickableEntities.set(entity, { type, strategy });
    }

    unregisterPickable(entity) {
        this.pickableEntities.delete(entity);
    }

    registerGroup(group, type, highlightStrategy = 'mesh') {
        if (!group) return;
        group.traverse((child) => {
            if (child !== group && (child.isLOD || child.isMesh || child.isGroup)) {
                this.registerPickable(child, type, highlightStrategy);
            }
        });
    }

    onMouseClick(event) {
        // If picking is disabled, ignore mouse clicks
        if (!this.enabled) return;
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        if (!this.camera) {
            return;
        }
        this.raycaster.setFromCamera(this.mouse, this.camera);
        if (this.bvhManager && this.bvhManager.bvhEnabled) {
            this.performBVHPicking();
        } else {
            this.performStandardPicking();
        }
    }

    performBVHPicking() {
        let closestIntersection = null;
        let closestDistance = Infinity;
        let closestEntity = null;
        let closestEntityData = null;
        for (const [entity, data] of this.pickableEntities) {
            const bvhData = this.bvhManager.entities.get(entity);
            if (!bvhData) continue;
            if (bvhData.childBVHs && bvhData.childBVHs.length > 0) {
                for (const childData of bvhData.childBVHs) {
                    if (childData.mesh && childData.mesh.geometry && childData.bvh) {
                        const intersects = this.raycaster.intersectObject(childData.mesh, false);
                        if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                            closestDistance = intersects[0].distance;
                            closestIntersection = intersects[0];
                            closestEntity = entity;
                            closestEntityData = data;
                        }
                    }
                }
            }
            else if (entity.isLOD) {
                const currentLevel = entity.getCurrentLevel();
                if (entity.levels[currentLevel]) {
                    const detailedObject = entity.levels[currentLevel].object;
                    const intersects = this.raycaster.intersectObject(detailedObject, true);
                    if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                        closestDistance = intersects[0].distance;
                        closestIntersection = intersects[0];
                        closestEntity = entity;
                        closestEntityData = data;
                    }
                }
            }
            else {
                const intersects = this.raycaster.intersectObject(entity, true);
                if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                    closestDistance = intersects[0].distance;
                    closestIntersection = intersects[0];
                    closestEntity = entity;
                    closestEntityData = data;
                }
            }
        }
        if (closestEntity && closestEntityData) {
            this.selectObject(closestEntity, closestEntityData, closestIntersection);
        } else {
            this.clearSelection();
        }
    }

    performStandardPicking() {
        const pickableObjects = [];
        const entityMap = new Map();
        for (const [entity, data] of this.pickableEntities) {
            if (entity.isLOD) {
                const currentLevel = entity.getCurrentLevel();
                if (entity.levels[currentLevel]) {
                    const obj = entity.levels[currentLevel].object;
                    obj.traverse(mesh => {
                        if (mesh.isMesh) {
                            pickableObjects.push(mesh);
                            entityMap.set(mesh, { entity, data });
                        }
                    });
                }
            } else if (typeof entity.traverse === 'function') {
                entity.traverse(child => {
                    if (child.isMesh) {
                        pickableObjects.push(child);
                        entityMap.set(child, { entity, data });
                    }
                });
            } else if (entity.isMesh) {
                pickableObjects.push(entity);
                entityMap.set(entity, { entity, data });
            }
        }
        const intersects = this.raycaster.intersectObjects(pickableObjects, false);
        if (intersects.length > 0) {
            const intersection = intersects[0];
            let selectedEntityInfo = entityMap.get(intersection.object);
            if (!selectedEntityInfo) {
                let parent = intersection.object.parent;
                while (parent && !selectedEntityInfo) {
                    selectedEntityInfo = entityMap.get(parent);
                    parent = parent.parent;
                }
            }
            if (selectedEntityInfo) {
                this.selectObject(selectedEntityInfo.entity, selectedEntityInfo.data, intersection);
            } else {
                this.clearSelection();
            }
        } else {
            this.clearSelection();
        }
    }

    selectObject(entity, entityData, intersection) {
        if (this.selectedObject && this.selectedObject.entity === entity) {
            this.clearSelection();
            return;
        }
        if (this.selectedObject) {
            const prevData = this.selectedObject.data;
            if (prevData.strategy && prevData.strategy.unhighlight) {
                prevData.strategy.unhighlight(this.selectedObject.entity);
            }
        }
        this.selectedObject = { entity, data: entityData };
        if (entityData.strategy && entityData.strategy.highlight) {
            entityData.strategy.highlight(entity);
        }
        if (intersection && intersection.point) {
            this.createSelectionMarker(intersection.point);
        }
    }

    clearSelection() {
        if (this.selectedObject) {
            const { entity, data } = this.selectedObject;
            if (data.strategy && data.strategy.unhighlight) {
                data.strategy.unhighlight(entity);
            }
            this.selectedObject = null;
        }
        this.removeSelectionMarker();
    }

    createSelectionMarker(position) {
        this.removeSelectionMarker();

        this.selectionMarker = new THREE.Group();

        const innerGeo = new THREE.SphereGeometry(0.2, 16, 16);
        const innerMat = new THREE.MeshStandardMaterial({
            color: 0xffff66,
            emissive: 0xffff33,
            emissiveIntensity: 1.6,
            metalness: 0.1,
            roughness: 0.3,
            transparent: true,
            opacity: 1
        });
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);

        const glowGeo = new THREE.SphereGeometry(0.28, 16, 16);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xffff66,
            transparent: true,
            opacity: 0.25,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        glowMesh.renderOrder = 999; 

        const wireGeo = new THREE.SphereGeometry(0.205, 8, 8);
        const wireMat = new THREE.MeshBasicMaterial({
            color: 0xffff88,
            transparent: true,
            opacity: 0.6,
            wireframe: true,
            depthTest: true
        });
        const wireMesh = new THREE.Mesh(wireGeo, wireMat);

        this.selectionMarker.add(glowMesh);
        this.selectionMarker.add(innerMesh);
        this.selectionMarker.add(wireMesh);

        this.selectionMarker.position.copy(position);
        this.scene.add(this.selectionMarker);
    }

    removeSelectionMarker() {
        if (this.selectionMarker) {
            this.scene.remove(this.selectionMarker);
            // If selectionMarker is a Group, dispose each child's geometry/material
            this.selectionMarker.traverse(child => {
                if (child.geometry) {
                    try { child.geometry.dispose(); } catch (e) {}
                }
                if (child.material) {
                    // material can be an array
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => { try { m.dispose(); } catch (e) {} });
                    } else {
                        try { child.material.dispose(); } catch (e) {}
                    }
                }
            });
            this.selectionMarker = null;
        }
    }

    update(deltaTime, elapsedTime) {
        if (this.selectionMarker) {
            this.selectionMarker.rotation.y += deltaTime * 2;
            this.selectionMarker.scale.setScalar(1 + Math.sin(elapsedTime * 3) * 0.1);
        }
        for (const [entity, data] of this.pickableEntities) {
            if (entity.userData && 
                entity.userData.isHighlighted && 
                entity.userData.originalScale &&
                data.strategy === this.defaultHighlightStrategies['scale']) {
                const scale = 1.1 + Math.sin(elapsedTime * 4) * 0.1;
                entity.scale.copy(entity.userData.originalScale).multiplyScalar(scale);
            }
        }
    }

    setCamera(camera) {
        this.camera = camera;
    }

    getSelectedEntity() {
        return this.selectedObject ? this.selectedObject.entity : null;
    }

    dispose() {
        window.removeEventListener('click', this.onMouseClick);
        this.clearSelection();
        this.pickableEntities.clear();
    }

    getStats() {
        return {
            pickableEntities: this.pickableEntities.size,
            hasSelection: !!this.selectedObject,
            selectedType: this.selectedObject ? this.selectedObject.data.type : null
        };
    }
}

export { PickingManager };
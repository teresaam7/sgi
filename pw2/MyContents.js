import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { UnderwaterWorld } from './objects/UnderwaterWorld.js';
import { Submarine } from './objects/Submarine.js';
import { BVHManager } from './objects/BVHManager.js';

/**
 *  This class contains the contents of out application
 */
class MyContents  {
    constructor(app) {
        this.app = app
        this.axis = null
        this.wireframe = false
        
        this.diffusePlaneColor = "#FFFFFF"
        this.specularPlaneColor = "#777777"
        this.planeShininess = 30
        
        this.world = null
        this.submarine = null;
        this.underwaterSphere = null;
        
        this.clock = new THREE.Clock();
        
        // BVH Manager
        this.bvhManager = new BVHManager(this.app.scene);
        this.bvhEnabled = false;
        this.bvhVisualize = false;
        this.bvhVisualizeStructure = false;
        this.bvhDepth = 10;
        this.bvhMaxBoxes = 5000;
        
        // Picking
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.selectionOutline = null;
        
        // Bind mouse event
        this.onMouseClick = this.onMouseClick.bind(this);
        window.addEventListener('click', this.onMouseClick);
    }

    init() {
        if (this.axis === null) {
            this.axis = new MyAxis(this)
            this.axis.visible = true;
            this.app.scene.add(this.axis)
        }

        const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        pointLight.position.set( 0, 20, 0 );
        this.app.scene.add( pointLight );

        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        const ambientLight = new THREE.AmbientLight( 0xffffff, 0.5 );  
        this.app.scene.add( ambientLight );

        const sphereRadius = 15;
        const hemisphereGeometry = new THREE.SphereGeometry(sphereRadius, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const sphereMaterial = new THREE.MeshBasicMaterial({
            color: 0x001a33,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0.95
        });
        const sphereGeometry = hemisphereGeometry;
        this.underwaterSphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        this.app.scene.add(this.underwaterSphere);

        this.app.scene.fog = new THREE.Fog(0x003d5c, 10, 25);
        
        const oceanFloorSize = sphereRadius * 2; 
        const maxSpread = oceanFloorSize * 0.7; 
        
        if (!this.world) {
            this.world = new UnderwaterWorld({
                terrainCount: 6,
                rockCount: 30,
                coralCount: 25,
                fishCount: 14,
                bubbleCount: 60,
                seaweedCount: 120,
                spread: maxSpread,
                plane_size: oceanFloorSize,
                sphereRadius: sphereRadius, 
                maxHeight: sphereRadius * 0.8,
                oceanFloorDiffuseColor: this.diffusePlaneColor,
                oceanFloorSpecularColor: this.specularPlaneColor,
                oceanFloorShininess: this.planeShininess,
                enableFishSchool: true,
                schoolNum: 2,
                bvhManager: this.bvhManager 
            });
            this.app.scene.add(this.world);
        }
        
        if (!this.submarine) {
            const camera = this.app.cameras['Submarine View'];
            this.submarine = new Submarine(camera ? camera.camera : null);
            this.submarine.buildSubmarine();
            this.app.scene.add(this.submarine);
            
            this.registerSubmarineInBVH();
        }

        this.registerEntitiesInBVH();
    }

    registerSubmarineInBVH() {
        if (!this.submarine || !this.bvhManager) return;
        
        this.bvhManager.register(this.submarine, 'submarine', null);
        console.log('Submarine registered in BVH with child meshes');
    }

    registerEntitiesInBVH() {
        if (!this.world || !this.bvhManager) return;

        if (this.world.fishGroup) {
            this.world.fishGroup.traverse((child) => {
                if (child.isLOD) {
                    let fishGeometry = null;
                    if (child.levels && child.levels[0]) {
                        const detailedFish = child.levels[0].object;
                        detailedFish.traverse((meshChild) => {
                            if (meshChild.isMesh && meshChild.geometry && !fishGeometry) {
                                fishGeometry = meshChild.geometry;
                            }
                        });
                    }
                    this.bvhManager.register(child, 'fish', fishGeometry);
                }
            });
            console.log(`Registered ${this.bvhManager.fishBVHs.length} large fish in BVH`);
        }

        if (this.world.fishSchools) {
            this.world.fishSchools.forEach(school => {
                school.setBVHManager(this.bvhManager);
                
                if (school.boids) {
                    school.boids.forEach(boid => {
                        if (boid.lod) {
                            let boidGeometry = null;
                            if (boid.lod.levels && boid.lod.levels[0]) {
                                const detailedBoid = boid.lod.levels[0].object;
                                detailedBoid.traverse((meshChild) => {
                                    if (meshChild.isMesh && meshChild.geometry && !boidGeometry) {
                                        boidGeometry = meshChild.geometry;
                                    }
                                });
                            }
                            this.bvhManager.register(boid.lod, 'boid', boidGeometry);
                        }
                    });
                }
            });
            console.log(`Registered ${this.bvhManager.boidBVHs.length} boids in BVH`);
        }

        console.log('All entities registered in BVH:', this.bvhManager.getStats());
    }

    onMouseClick(event) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
        if (!camera) return;
        
        this.raycaster.setFromCamera(this.mouse, camera);
        
        if (this.bvhEnabled && this.bvhManager) {
            this.performBVHPicking();
        } else {
            this.performStandardPicking();
        }
    }
    
    performBVHPicking() {
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
        if (!camera) return;
        
        let closestIntersection = null;
        let closestDistance = Infinity;
        let closestEntity = null;
        let closestType = null;
        
        if (this.submarine && this.bvhManager.submarineBVH) {
            const submarineData = this.bvhManager.submarineBVH;
            
            if (submarineData.childBVHs && submarineData.childBVHs.length > 0) {
                submarineData.childBVHs.forEach(childData => {
                    if (childData.mesh && childData.mesh.geometry && childData.bvh) {
                        const intersects = this.raycaster.intersectObject(childData.mesh, false);
                        
                        if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                            closestDistance = intersects[0].distance;
                            closestIntersection = intersects[0];
                            closestEntity = this.submarine;
                            closestType = 'submarine';
                        }
                    }
                });
            }
        }
        
        if (this.world && this.world.fishGroup) {
            this.world.fishGroup.traverse((child) => {
                if (child.isLOD) {
                    const fishData = this.bvhManager.entities.get(child);
                    if (fishData) {
                        const currentLevel = child.getCurrentLevel();
                        if (child.levels[currentLevel]) {
                            const detailedFish = child.levels[currentLevel].object;
                            const intersects = this.raycaster.intersectObject(detailedFish, true);
                            
                            if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                                closestDistance = intersects[0].distance;
                                closestIntersection = intersects[0];
                                closestEntity = child;
                                closestType = 'fish';
                            }
                        }
                    }
                }
            });
        }
        
        if (this.world && this.world.fishSchools) {
            this.world.fishSchools.forEach(school => {
                school.boids.forEach(boid => {
                    if (boid.lod) {
                        const boidData = this.bvhManager.entities.get(boid.lod);
                        if (boidData) {
                            const currentLevel = boid.lod.getCurrentLevel();
                            if (boid.lod.levels[currentLevel]) {
                                const detailedBoid = boid.lod.levels[currentLevel].object;
                                const intersects = this.raycaster.intersectObject(detailedBoid, true);
                                
                                if (intersects.length > 0 && intersects[0].distance < closestDistance) {
                                    closestDistance = intersects[0].distance;
                                    closestIntersection = intersects[0];
                                    closestEntity = boid; // Store the BOID, not the LOD
                                    closestType = 'boid';
                                }
                            }
                        }
                    }
                });
            });
        }
        
        if (closestEntity) {
            this.selectObject(closestEntity, closestType, closestIntersection);
            console.log(`BVH Picking: Selected ${closestType} at distance ${closestDistance.toFixed(2)}`);
        } else {
            console.log('Clicked on empty space - deselecting');
            this.clearSelection();
        }
    }
    
    performStandardPicking() {
        const pickableObjects = [];
        
        // Collect pickable objects
        if (this.submarine) {
            this.submarine.traverse(child => {
                if (child.isMesh) pickableObjects.push(child);
            });
        }
        
        if (this.world) {
            if (this.world.fishGroup) {
                this.world.fishGroup.traverse((child) => {
                    if (child.isLOD) {
                        const currentLevel = child.getCurrentLevel();
                        if (child.levels[currentLevel]) {
                            const fish = child.levels[currentLevel].object;
                            fish.traverse(mesh => {
                                if (mesh.isMesh) pickableObjects.push(mesh);
                            });
                        }
                    }
                });
            }
            
            if (this.world.fishSchools) {
                this.world.fishSchools.forEach(school => {
                    school.boids.forEach(boid => {
                        if (boid.lod) {
                            const currentLevel = boid.lod.getCurrentLevel();
                            if (boid.lod.levels[currentLevel]) {
                                const boidMesh = boid.lod.levels[currentLevel].object;
                                boidMesh.traverse(mesh => {
                                    if (mesh.isMesh) pickableObjects.push(mesh);
                                });
                            }
                        }
                    });
                });
            }
        }
        
        const intersects = this.raycaster.intersectObjects(pickableObjects, false);
        
        if (intersects.length > 0) {
            const intersection = intersects[0];
            let selectedEntity = null;
            let selectedType = null;
            
            // Find parent entity
            if (this.submarine && intersection.object.parent) {
                let parent = intersection.object;
                while (parent && parent !== this.submarine) {
                    parent = parent.parent;
                }
                if (parent === this.submarine) {
                    selectedEntity = this.submarine;
                    selectedType = 'submarine';
                }
            }
            
            if (!selectedEntity && this.world) {
                if (this.world.fishGroup) {
                    this.world.fishGroup.traverse((child) => {
                        if (child.isLOD) {
                            child.traverse(mesh => {
                                if (mesh === intersection.object) {
                                    selectedEntity = child;
                                    selectedType = 'fish';
                                }
                            });
                        }
                    });
                }
                
                if (!selectedEntity && this.world.fishSchools) {
                    this.world.fishSchools.forEach(school => {
                        school.boids.forEach(boid => {
                            if (boid.lod) {
                                boid.lod.traverse(mesh => {
                                    if (mesh === intersection.object) {
                                        selectedEntity = boid;
                                        selectedType = 'boid';
                                    }
                                });
                            }
                        });
                    });
                }
            }
            
            if (selectedEntity) {
                this.selectObject(selectedEntity, selectedType, intersection);
                console.log(`Standard Picking: Selected ${selectedType}`);
            } else {
                // If clicked on something but couldn't identify parent
                console.log('Clicked on empty space - deselecting');
                this.clearSelection();
            }
        } else {
            console.log('No intersection - deselecting');
            this.clearSelection();
        }
    }
    
    selectObject(entity, type, intersection) {
        if (this.selectedObject) {
            const prevEntity = this.selectedObject.entity;
            const prevType = this.selectedObject.type;
            
            if (prevEntity === entity) {
                this.clearSelection();
                return;
            }
            
            if (prevType === 'submarine') {
                this.unhighlightSubmarine(prevEntity);
            } else if (prevType === 'fish') {
                this.unhighlightFish(prevEntity);
            } else if (prevType === 'boid') {
                prevEntity.setSelected(false);
            }
        }
        
        this.selectedObject = { entity, type };
        
        if (type === 'submarine') {
            this.highlightSubmarine(entity);
        } else if (type === 'fish') {
            this.highlightFish(entity);
        } else if (type === 'boid') {
            entity.setSelected(true);
        }
        
        console.log(`Selected ${type}`, entity);
        
        if (this.selectionOutline) {
            this.app.scene.remove(this.selectionOutline);
            if (this.selectionOutline.geometry) this.selectionOutline.geometry.dispose();
            if (this.selectionOutline.material) this.selectionOutline.material.dispose();
        }
        
        if (intersection && intersection.point) {
            this.createSelectionMarker(intersection.point);
        }
    }
    
    clearSelection() {
        if (this.selectedObject) {
            const { entity, type } = this.selectedObject;
            
            if (type === 'submarine') {
                this.unhighlightSubmarine(entity);
            } else if (type === 'fish') {
                this.unhighlightFish(entity);
            } else if (type === 'boid') {
                entity.setSelected(false);
            }
            
            console.log(`Deselected ${type}`);
            this.selectedObject = null;
        }
        
        if (this.selectionOutline) {
            this.app.scene.remove(this.selectionOutline);
            if (this.selectionOutline.geometry) this.selectionOutline.geometry.dispose();
            if (this.selectionOutline.material) this.selectionOutline.material.dispose();
            this.selectionOutline = null;
        }
    }
    
    highlightSubmarine(submarine) {
        submarine.traverse(child => {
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
    }
    
    unhighlightSubmarine(submarine) {
        submarine.traverse(child => {
            if (child.isMesh && child.userData.originalMaterial) {
                if (child.material !== child.userData.originalMaterial) {
                    child.material.dispose();
                    child.material = child.userData.originalMaterial;
                }
                delete child.userData.originalMaterial;
            }
        });
    }
    
    highlightFish(fishLOD) {
        fishLOD.traverse(child => {
            if (child.isMesh && child.material) {
                if (!child.userData.originalMaterial) {
                    child.userData.originalMaterial = child.material;
                }
                const highlightMaterial = child.material.clone();
                if (highlightMaterial.emissive) {
                    highlightMaterial.emissive.set(0xffff00); // cor única para todos
                }
                child.material = highlightMaterial;
            }
        });
    }
    
    unhighlightFish(fishLOD) {
        fishLOD.traverse(child => {
            if (child.isMesh && child.userData.originalMaterial) {
                if (child.material !== child.userData.originalMaterial) {
                    child.material.dispose();
                    child.material = child.userData.originalMaterial;
                }
                delete child.userData.originalMaterial;
            }
        });
    }
    
    createSelectionMarker(position) {
        const geometry = new THREE.SphereGeometry(0.2, 8, 8);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.6,
            wireframe: true
        });
        
        this.selectionOutline = new THREE.Mesh(geometry, material);
        this.selectionOutline.position.copy(position);
        this.app.scene.add(this.selectionOutline);
    }

    toggleBVH(enabled) {
        this.bvhEnabled = enabled;
        this.bvhManager.setEnabled(enabled);
        console.log(`BVH acceleration ${enabled ? 'ENABLED' : 'DISABLED'}`);
    }

    toggleBVHVisualization(enabled) {
        this.bvhVisualize = enabled;
        this.bvhManager.setVisualization(enabled);
    }

    toggleBVHStructureVisualization(enabled) {
        this.bvhVisualizeStructure = enabled;
        this.bvhManager.setBVHStructureVisualization(enabled);
    }

    setBVHDepth(depth) {
        this.bvhDepth = depth;
        this.bvhManager.setBVHDepth(depth);
    }

    setBVHMaxBoxes(max) {
        this.bvhMaxBoxes = max;
        this.bvhManager.setMaxBoxes(max);
    }

    updateWireframe(value) {
        this.wireframe = value
        if (this.world) {
            this.world.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.wireframe = this.wireframe
                }
            })
        }
        if (this.submarine) {
            this.submarine.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.wireframe = this.wireframe
                }
            })
        }
    }

    updateDiffusePlaneColor(value) {
        if (this.world && this.world.oceanFloor) {
            this.world.oceanFloor.updateDiffuseColor(value);
        }
    }

    updateSpecularPlaneColor(value) {
        if (this.world && this.world.oceanFloor) {
            this.world.oceanFloor.updateSpecularColor(value);
        }
    }

    updatePlaneShininess(value) {
        if (this.world && this.world.oceanFloor) {
            this.world.oceanFloor.updateShininess(value);
        }
    }

    updateFlockingParam(param, value) {
        if (this.world && this.world.fishSchools) {
            this.world.fishSchools.forEach(school => {
                school.updateFlockingParam(param, value);
            });
        }
    }

    update() {
        const deltaTime = this.clock.getDelta();
        const time = this.clock.getElapsedTime();
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;

        // Update BVH bounds for moving entities
        if (this.bvhEnabled && this.bvhManager) {
            if (this.submarine) {
                this.bvhManager.updateBounds(this.submarine);
            }
            
            if (this.world && this.world.fishGroup) {
                this.world.fishGroup.traverse((child) => {
                    if (child.isLOD) {
                        this.bvhManager.updateBounds(child);
                    }
                });
            }
            
            if (this.world && this.world.fishSchools) {
                this.world.fishSchools.forEach(school => {
                    if (school.boids) {
                        school.boids.forEach(boid => {
                            if (boid.lod) {
                                this.bvhManager.updateBounds(boid.lod);
                            }
                        });
                    }
                });
            }
        }

        // Animate selection marker
        if (this.selectionOutline) {
            this.selectionOutline.rotation.y += deltaTime * 2;
            this.selectionOutline.scale.setScalar(1 + Math.sin(time * 3) * 0.1);
        }

        if (this.lightRay1) {
            this.lightRay1.material.opacity = 0.03 + Math.sin(time * 0.5) * 0.02;
            this.lightRay1.rotation.z = Math.sin(time * 0.3) * 0.1;
        }
        if (this.lightRay2) {
            this.lightRay2.material.opacity = 0.04 + Math.cos(time * 0.4) * 0.02;
            this.lightRay2.rotation.z = Math.cos(time * 0.25) * 0.1;
        }
        
        // Update LOD
        if (this.world && this.world.fishGroup && this.app.activeCamera) {
            const camera = this.app.activeCamera.camera ?? this.app.activeCamera;
            this.world.fishGroup.children.forEach(lod => {
                if (lod.isLOD) {
                    lod.update(camera);
                    
                    lod.levels.forEach(level => {
                        if (level.object && level.object.animate) {
                            level.object.animate(deltaTime);
                        }
                    });
                }
            });
        }
        
        if (this.world) {
            this.world.traverse((child) => {
                if (child.animate && typeof child.animate === 'function' && !child.isLOD) {
                    child.animate(deltaTime);
                }
            });
    
            if (this.world) {
                this.world.update(time, camera);
            }
        }

        if (this.app.activeCameraName == 'Submarine View' && this.submarine) {
            this.submarine.update();
        }

        if (this.world && this.submarine) {
            if (this.app.activeCameraName === 'Submarine View' && this.submarine.isMoving()) {
                this.world.setDangerousEntities([this.submarine]);
            } else {
                this.world.setDangerousEntities([]);
            }
        }
    }
    
    dispose() {
        window.removeEventListener('click', this.onMouseClick);
        this.clearSelection();
    }
}

export { MyContents };
import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { UnderwaterWorld } from './objects/UnderwaterWorld.js';
import { Submarine } from './objects/Submarine.js';
import { BVHManager } from './objects/BVHManager.js';
import { PickingManager } from './objects/PickingManager.js';
import { UnderwaterVideoSphere} from './VideoTexture.js';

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
        
        this.pickingManager = null;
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
        /*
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
        */

        this.underwaterSphere = new UnderwaterVideoSphere({
            raius: 15,
            videoPath: 'textures/ocean_video.mp4',
            opacity: 1.0,
            blendWithColor: true,
            tintColor: 0x003366,
            emissiveIntensity: 0.6
        });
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
                bvhManager: this.bvhManager ,
                renderer: this.app.renderer
            });
            this.app.scene.add(this.world);
        }
        
        if (!this.submarine) {            
            this.submarine = new Submarine(this.app.cameras['Submarine View']);            
            this.submarine.buildSubmarine();            
            this.app.scene.add(this.submarine);                        
            this.registerSubmarineInBVH();        
        }

        this.initPickingManager();

        this.registerEntitiesInBVH();
        this.registerPickableEntities();
    }

    initPickingManager() {
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
        this.pickingManager = new PickingManager(this.app.scene, camera, this.bvhManager);
        console.log('PickingManager initialized');
    }

    registerPickableEntities() {
        if (!this.pickingManager) {
            console.warn('PickingManager not initialized');
            return;
        }

        if (this.submarine) {
            this.pickingManager.registerPickable(this.submarine, 'submarine', 'mesh');
            console.log('Submarine registered as pickable');
        }

        if (!this.world) return;

        if (this.world.fishGroup) {
            this.world.fishGroup.traverse((child) => {
                if (child.isLOD) {
                    this.pickingManager.registerPickable(child, 'fish', 'lod');
                }
            });
            console.log(`Registered ${this.world.fishGroup.children.length} fish as pickable`);
        }

        if (this.world.fishSchools) {
            let boidCount = 0;
            this.world.fishSchools.forEach(school => {
                if (school.boids) {
                    school.boids.forEach(boid => {
                        this.pickingManager.registerPickable(boid, 'boid', 'boid');
                        boidCount++;
                    });
                }
            });
            console.log(`Registered ${boidCount} boids as pickable`);
        }

        if (this.world.jellyfishGroup) {
            this.world.jellyfishGroup.traverse((child) => {
                if (child.isLOD) {
                    this.pickingManager.registerPickable(child, 'jellyfish', 'lod');
                }
            });
            console.log(`Registered ${this.world.jellyfishGroup.children.length} jellyfish as pickable`);
        }

        if (this.world.axolotlGroup) {
            this.world.axolotlGroup.traverse((child) => {
                if (child.isLOD) {
                    this.pickingManager.registerPickable(child, 'axolotl', 'lod');
                }
            });
            console.log(`Registered ${this.world.axolotlGroup.children.length} axolotls as pickable`);
        }

        if (this.world.coralsGroup) {
            this.world.coralsGroup.traverse((child) => {
                if (child.isLOD) {
                    this.pickingManager.registerPickable(child, 'coral', 'lod');
                }
            });
            console.log(`Registered ${this.world.coralsGroup.children.length} corals as pickable`);
        }

        if (this.world.rocksGroup) {
            this.world.rocksGroup.traverse((child) => {
                if (child.isMesh) {
                    this.pickingManager.registerPickable(child, 'rock', 'mesh');
                }
            });
            console.log(`Registered ${this.world.rocksGroup.children.length} rocks as pickable`);
        }

        if (this.world.seaweedGroup) {
            this.world.seaweedGroup.traverse((child) => {
                if (child.isMesh || child.isGroup) {
                    this.pickingManager.registerPickable(child, 'seaweed', 'scale');
                }
            });
            console.log(`Registered ${this.world.seaweedGroup.children.length} seaweed as pickable`);
        }

        if (this.world.terrainGroup) {
            this.world.terrainGroup.traverse((child) => {
                if (child.isMesh) {
                    this.pickingManager.registerPickable(child, 'terrain', 'mesh');
                }
            });
            console.log(`Registered ${this.world.terrainGroup.children.length} terrain segments as pickable`);
        }

        if (this.world.bubblesGroup) {
            const bubbleStrategy = {
                highlight: (entity) => {
                    if (entity.material) {
                        if (!entity.userData) {
                            entity.userData = {};
                        }
                        if (!entity.userData.originalOpacity) {
                            entity.userData.originalOpacity = entity.material.opacity;
                        }
                        entity.material.opacity = Math.min(1.0, entity.userData.originalOpacity * 2);
                        if (!entity.material.emissive) {
                            entity.material.emissive = new THREE.Color(0x000000);
                        }
                        entity.material.emissive.set(0x00ffff);
                    }
                },
                unhighlight: (entity) => {
                    if (entity.material && entity.userData && entity.userData.originalOpacity !== undefined) {
                        entity.material.opacity = entity.userData.originalOpacity;
                        if (entity.material.emissive) {
                            entity.material.emissive.set(0x000000);
                        }
                        delete entity.userData.originalOpacity;
                    }
                }
            };
            
            this.world.bubblesGroup.traverse((child) => {
                if (child.isMesh) {
                    this.pickingManager.registerPickable(child, 'bubble', bubbleStrategy);
                }
            });
            console.log(`Registered ${this.world.bubblesGroup.children.length} bubbles as pickable`);
        }

        console.log('All pickable entities registered:', this.pickingManager.getStats());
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

    updateAnisotropicFiltering(value) {
        if (this.world && this.world.oceanFloor) {
            this.world.oceanFloor.updateAnisotropicFiltering(value);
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

        if (this.pickingManager && camera) {
            this.pickingManager.setCamera(camera);
        }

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

        if (this.pickingManager) {
            this.pickingManager.update(deltaTime, time);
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
        if (this.pickingManager) {
            this.pickingManager.dispose();
        }
    }
}

export { MyContents };
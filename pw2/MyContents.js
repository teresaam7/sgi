import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { UnderwaterWorld } from './objects/UnderwaterWorld.js';
import { Submarine } from './objects/Submarine.js';
import { BVHManager } from './objects/BVHManager.js';
import { PickingManager } from './objects/PickingManager.js';

import { Coral, CoralSpecies } from './objects/Coral.js';  
import { Fish, FishSpecies } from './objects/Fish.js';
import { Seaweed} from './objects/Seaweed.js';

import { PathGenerator } from './objects/KeyframeAnimation.js';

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
        
        this.clock = new THREE.Clock();
        
        // BVH Manager
        this.bvhManager = new BVHManager(this.app.scene);
        this.bvhEnabled = true;
        this.bvhVisualize = false;
        this.bvhVisualizeStructure = false;
        this.bvhDepth = 10;
        this.bvhMaxBoxes = 5000;
        this.collisionsEnabled = false;
        
        this.pickingManager = null;
    }

    init() {
        if (this.axis === null) {
            this.axis = new MyAxis(this)
            this.axis.visible = true;
            this.app.scene.add(this.axis)
        }

        const mainLight = new THREE.DirectionalLight(0x2e567cff, 1.5);
        mainLight.position.set(0, 15, 0);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.width = 1024;
        mainLight.shadow.mapSize.height = 1024;
        mainLight.shadow.camera.left = -15;
        mainLight.shadow.camera.right = 15;
        mainLight.shadow.camera.top = 15;
        mainLight.shadow.camera.bottom = -15;
        mainLight.shadow.camera.near = 1;
        mainLight.shadow.camera.far = 16;
        this.app.scene.add(mainLight);

        const ambientLight = new THREE.AmbientLight( 0xffffff, 0.2 );  
        this.app.scene.add( ambientLight );

        const hemiLight = new THREE.HemisphereLight(0x7fbce8, 0x0a1f33, 1);
        this.app.scene.add(hemiLight);

        const sphereRadius = 15;    
        const oceanFloorSize = sphereRadius * 2; 
        const maxSpread = oceanFloorSize * 0.7; 
        this.app.scene.fog = new THREE.Fog(0x003d5c, 10, 25);
        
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
                schoolNum: 2,
                bvhManager: this.bvhManager,
                renderer: this.app.renderer
            });
            this.app.scene.add(this.world);

            this.world.collisionsEnabled = this.collisionsEnabled;
        }
        
        if (!this.submarine) {            
            this.submarine = new Submarine(this.app.cameras['Submarine View']);            
            this.submarine.buildSubmarine();            
            this.app.scene.add(this.submarine);                        
            this.registerSubmarineInBVH();        
        }

        //this.createDemoArea();

        this.initPickingManager();

        this.registerEntitiesInBVH();
        this.registerPickableEntities();
    }

    createDemoArea() {
        const demoGroup = new THREE.Group();
        demoGroup.name = 'DemoArea';
        
        const demoX = 8;
        const demoZ = 8;
        
        let demoGroundY = 0;
        if (this.world && this.world.oceanFloor && typeof this.world.oceanFloor.getHeightAt === 'function') {
            demoGroundY = this.world.oceanFloor.getHeightAt(demoX, demoZ);
        }
        
        const stillFish = new Fish({ species: FishSpecies.CLOWNFISH });
        stillFish.position.set(demoX - 1, demoGroundY + 0.5, demoZ);
        demoGroup.add(stillFish);
        this.demoStillFish = stillFish;
        
        const pathFishLOD = new THREE.LOD();
        const pathFish = new Fish({ species: FishSpecies.TANG });
        pathFishLOD.addLevel(pathFish, 0);
        
        const pathCenter = new THREE.Vector3(demoX + 1, demoGroundY + 1.5, demoZ);
        const pathRadius = 1.0;
        const pathInfo = PathGenerator.circular(pathCenter, pathRadius, 0, 8, 0);
        const pathDuration = 8;
        
        const pathClip = PathGenerator.createAnimationClip('demo_path_fish', pathInfo, pathDuration);
        const pathMixer = new THREE.AnimationMixer(pathFishLOD);
        const pathAction = pathMixer.clipAction(pathClip);
        pathAction.play();
        
        if (pathInfo.positionValues.length >= 3) {
            pathFishLOD.position.set(pathInfo.positionValues[0], pathInfo.positionValues[1], pathInfo.positionValues[2]);
        }
        if (pathInfo.rotationValues.length >= 4) {
            pathFishLOD.quaternion.set(pathInfo.rotationValues[0], pathInfo.rotationValues[1], pathInfo.rotationValues[2], pathInfo.rotationValues[3]);
        }
        
        demoGroup.add(pathFishLOD);
        this.demoPathFish = pathFishLOD;
        this.demoPathMixer = pathMixer;
        
        const demoCoral = new Coral({ 
            species: CoralSpecies.FAN, 
            iterations: 3 
        });
        demoCoral.position.set(demoX - 1.5, demoGroundY, demoZ +3);
        demoCoral.scale.setScalar(1.2);
        demoGroup.add(demoCoral);
        this.demoCoral = demoCoral;
        
        const demoSeaweed = new Seaweed({
            height: 1.0,
            segments: 8,
            baseRadius: 0.05,
            topRadius: 0.02,
            color: 0x2d5016
        });
        demoSeaweed.position.set(demoX + 1.5, demoGroundY, demoZ - 1);
        demoGroup.add(demoSeaweed);
        this.demoSeaweed = demoSeaweed;
        
        this.app.scene.add(demoGroup);
        this.demoGroup = demoGroup;
        
        console.log('Demo area created at ground level:', demoX, demoGroundY, demoZ);
    }

    initPickingManager() {
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
        this.pickingManager = new PickingManager(this.app.scene, camera, this.bvhManager);
        const disablePicking = (this.app.activeCameraName === 'Submarine View');
        this.pickingManager.setEnabled(!disablePicking);
        console.log('PickingManager initialized', { enabled: this.pickingManager.enabled });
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
            this.pickingManager.registerGroup(this.world.bubblesGroup, 'bubble', 'mesh');
            console.log(`Registered bubble group as pickable`);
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

    toggleCollisions(enabled) {
        this.collisionsEnabled = enabled;
        
        if (this.world) {
            this.world.collisionsEnabled = enabled;
        }
        
        console.log(`Environment collisions ${enabled ? 'ENABLED' : 'DISABLED'}`);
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

        if (this.demoStillFish) {
            this.demoStillFish.animate(deltaTime);
        }

        if (this.demoPathMixer) {
            this.demoPathMixer.update(deltaTime);
            
            const pathFish = this.demoPathFish.levels[0]?.object;
            if (pathFish && pathFish.animate) {
                pathFish.animate(deltaTime);
            }
        }

        if (this.demoSeaweed && this.demoSeaweed.update) {
            this.demoSeaweed.update(time);
        }

        if (this.demoCoral && this.demoCoral.update) {
            this.demoCoral.update(time);
        }

        if (this.pickingManager) {
            const disablePicking = (this.app.activeCameraName === 'Submarine View');
            this.pickingManager.setEnabled(!disablePicking);
            if (camera) {
                this.pickingManager.setCamera(camera);
            }
        }

        if (this.bvhEnabled && this.collisionsEnabled && this.bvhManager) {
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
                this.world.update(time, camera, this.submarine, this.app.cameraJustChanged);
            }
            if (this.collisionsEnabled) this.app.cameraJustChanged = false;
        }

        if (this.submarine) {
            this.submarine.update(deltaTime); 
            if (this.app.activeCameraName == 'Submarine View') {
                this.submarine.updateMovement(); 
            }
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
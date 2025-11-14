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
        
        // NÃO passar geometria - deixar o BVHManager coletar os child meshes
        this.bvhManager.register(this.submarine, 'submarine', null);
        console.log('Submarine registered in BVH with child meshes');
    }

    registerEntitiesInBVH() {
        if (!this.world || !this.bvhManager) return;

        if (this.world.fishGroup) {
            this.world.fishGroup.traverse((child) => {
                if (child.isLOD) {
                    // Get geometry from highest LOD level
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

        // BVH bounds for moving entities
        if (this.bvhEnabled && this.bvhManager) {
            // submarine bounds
            if (this.submarine) {
                this.submarine.updateMatrixWorld(true);
                this.bvhManager.updateBounds(this.submarine);
            }
            
            // fish bounds
            if (this.world && this.world.fishGroup) {
                this.world.fishGroup.traverse((child) => {
                    if (child.isLOD) {
                        child.updateMatrixWorld(true);
                        this.bvhManager.updateBounds(child);
                    }
                });
            }
            // boid bounds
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
}

export { MyContents };
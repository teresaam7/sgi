import * as THREE from 'three';
import { TerrainSegment } from './TerrainSegment.js';
import { Rock } from './Rock.js';
import { Coral, CoralSpecies } from './Coral.js';  
import { Fish, FishSpecies } from './Fish.js';
import { Jellyfish, JellyfishSpecies } from './Jellyfish.js';
import { Bubble } from './Bubble.js';
import { Seaweed, SeaweedSpecies } from './Seaweed.js';
import { PathGenerator } from './KeyframeAnimation.js';
import { LODManager, LODLevels } from '../LODManager.js';
import { FishSchool } from './FishSchool.js';
import { Axolotl } from './Axolotl.js';

class UnderwaterWorld extends THREE.Object3D {
    constructor({
        terrainCount = 6,
        rockCount = 12,
        coralCount = 10,
        fishCount = 14,
        jellyfishCount = 2,
        bubbleCount = 30,
        seaweedCount = 50,
        axolotlCount = 2,
        axolotlScale = 0.1,
        spread = 8,
        plane_size = 10,
        
        // Fish school
        enableFishSchool = true,
        schoolSize = 20,
        schoolCenter = new THREE.Vector3(3, 2, -3),
        schoolRadius = 3
    } = {}) {
        super();

        this.terrainGroup = new THREE.Group();
        this.terrainGroup.name = 'TerrainGroup';
        this.rocksGroup = new THREE.Group();
        this.rocksGroup.name = 'RocksGroup';
        this.coralsGroup = new THREE.Group();
        this.coralsGroup.name = 'CoralsGroup';
        this.fishGroup = new THREE.Group();
        this.fishGroup.name = 'FishGroup';
        this.jellyfishGroup = new THREE.Group();
        this.jellyfishGroup.name = 'JellyfishGroup';
        this.bubblesGroup = new THREE.Group();
        this.bubblesGroup.name = 'BubblesGroup';
        this.seaweedGroup = new THREE.Group();
        this.seaweedGroup.name = 'SeaweedGroup';
        this.schoolGroup = new THREE.Group();
        this.schoolGroup.name = 'SchoolGroup';
        this.axolotlGroup = new THREE.Group();
        this.axolotlGroup.name = 'AxolotlGroup';

        this.add(this.terrainGroup, this.rocksGroup, this.coralsGroup, this.fishGroup, 
                 this.jellyfishGroup, this.bubblesGroup, this.seaweedGroup, this.schoolGroup, this.axolotlGroup);

        // Store animation mixers
        this.fishMixers = [];
        this.fishSchools = [];
        this.axolotlMixers = [];

        const lodDistances = [0, 10];
        this.lodManager = new LODManager();

        // Populate terrain
        for (let i = 0; i < terrainCount; i++) {
            const width = 2 + Math.random() * 2;
            const depth = 2 + Math.random() * 2;
            const seg = new TerrainSegment({
                width: width,
                depth: depth,
                color: 0x355c45,
            });
            
            const maxX = (plane_size - width) / 2;
            const maxZ = (plane_size - depth) / 2;
            
            seg.position.set(
                (Math.random() - 0.5) * (plane_size - width),
                0.001,
                (Math.random() - 0.5) * (plane_size - depth)
            );
            seg.rotation.y = Math.random() * Math.PI;
            this.terrainGroup.add(seg);
        }

        // Populate rocks
        for (let i = 0; i < rockCount; i++) {
            const size = 0.15 + Math.random() * 0.25;
            const rock = new Rock({ size, color: 0x8b7d6b });
            const x = (Math.random() - 0.5) * plane_size;
            const z = (Math.random() - 0.5) * plane_size;
            
            const terrainHeight = Math.sin(x * 1.5) * Math.cos(z * 1.5) * 0.3 + Math.sin(x * 0.8) * 0.2;
            
            rock.position.set(x, terrainHeight + size * 0.4, z);
            rock.rotation.set(
                (Math.random() - 0.5) * 0.3,
                Math.random() * Math.PI,
                (Math.random() - 0.5) * 0.3
            );
            this.rocksGroup.add(rock);
        }

        // Populate corals
        const coralSpeciesArray = Object.values(CoralSpecies);

        for (let i = 0; i < coralCount; i++) {
            const lod = new THREE.LOD();
            const species = coralSpeciesArray[Math.floor(Math.random() * coralSpeciesArray.length)];
            const iterations = 3 + Math.floor(Math.random() * 3);
            
            const detailedCoral = new Coral({
                species: species,
                iterations: iterations
            });
            lod.addLevel(detailedCoral, LODLevels.HIGH);
            
            const mediumIterations = Math.max(1, iterations - 1);
            const mediumCoral = Coral.createMediumLOD(species, mediumIterations);
            lod.addLevel(mediumCoral, LODLevels.MEDIUM);
            
            const simpleCoral = Coral.createSimpleLOD(mediumCoral.actualHeight, species.color);
            lod.addLevel(simpleCoral, LODLevels.LOW);
            
            lod.position.set(
                (Math.random() - 0.5) * spread,
                0,
                (Math.random() - 0.5) * spread
            );
            lod.rotation.y = Math.random() * Math.PI;
            
            this.coralsGroup.add(lod);
            this.lodManager.register(lod);
        }

        // fish school (Boids algorithm)
        if (enableFishSchool) {
            try {
                const mainSchool = new FishSchool({
                    fishCount: schoolSize,
                    species: FishSpecies.TANG,
                    center: schoolCenter,
                    radius: schoolRadius
                });
                this.schoolGroup.add(mainSchool);
                this.fishSchools.push(mainSchool);
                
                const secondSchool = new FishSchool({
                    fishCount: 15,
                    species: FishSpecies.CLOWNFISH,
                    center: new THREE.Vector3(-3, 1.5, 2),
                    radius: 2.5
                });
                this.schoolGroup.add(secondSchool);
                this.fishSchools.push(secondSchool);
            } catch (error) {
                console.error('Error creating fish schools:', error);
            }
        }

        // Populate individual fish (non-schooling)
        const fishSpeciesArray = Object.values(FishSpecies);

        for (let i = 0; i < fishCount; i++) {
            const lod = new THREE.LOD();
            const species = fishSpeciesArray[Math.floor(Math.random() * fishSpeciesArray.length)];

            const detailedFish = new Fish({ species: species });
            lod.addLevel(detailedFish, LODLevels.HIGH);
            detailedFish.traverse(child => { if (child.isMesh) child.frustumCulled = false; });

            const simpleFish = Fish.createSimpleLOD(species.color, species.bodyLength, species.bodyHeight, species.bodyWidth);
            lod.addLevel(simpleFish, LODLevels.LOW);
            if (simpleFish && simpleFish.isMesh) simpleFish.frustumCulled = false;
            lod.frustumCulled = false;

            if (species === FishSpecies.CLOWNFISH) {
                const center = new THREE.Vector3(
                    (Math.random() - 0.5) * spread * 0.5,
                    1.0 + Math.random() * 1.0,
                    (Math.random() - 0.5) * spread * 0.5
                );
                const radius = 2 + Math.random() * 2;
                const pathInfo = PathGenerator.circular(center, radius, 0, 8 + Math.floor(Math.random() * 4), Math.random() * Math.PI * 2);
                const duration = 10 + Math.random() * 10;

                const clip = PathGenerator.createAnimationClip(`fish_${i}_path`, pathInfo, duration);
                const mixer = new THREE.AnimationMixer(lod);
                const action = mixer.clipAction(clip);
                action.play();

                if (pathInfo.positionValues.length >= 3) {
                    lod.position.set(pathInfo.positionValues[0], pathInfo.positionValues[1], pathInfo.positionValues[2]);
                }
                if (pathInfo.rotationValues.length >= 4) {
                    lod.quaternion.set(pathInfo.rotationValues[0], pathInfo.rotationValues[1], pathInfo.rotationValues[2], pathInfo.rotationValues[3]);
                }

                // Store fish data for avoidance behavior
                lod.userData.fishData = {
                    mixer: mixer,
                    action: action,
                    normalSpeed: 1.0,
                    panicSpeed: 2.5,
                    isPanicking: false,
                    avoidanceVelocity: new THREE.Vector3(),
                    returnToPathTimer: 0
                };

                this.fishMixers.push(mixer);
            } else {
                lod.position.set((Math.random() - 0.5) * spread, 1.0 + Math.random() * 1.0, (Math.random() - 0.5) * spread);
                lod.rotation.y = Math.random() * Math.PI * 2;
            }

            this.fishGroup.add(lod);
            this.lodManager.register(lod);
        }

        // Populate bubbles
        for (let i = 0; i < bubbleCount; i++) {
            const bubble = new Bubble({
                radius: 0.04 + Math.random() * 0.05,
                opacity: 0.25 + Math.random() * 0.25,
            });
            bubble.position.set(
                (Math.random() - 0.5) * (spread * 0.6),
                0.2 + Math.random() * 2.0,
                (Math.random() - 0.5) * (spread * 0.6)
            );
            this.bubblesGroup.add(bubble);
        }

        // Populate seaweed
        const seaweedSpeciesArray = Object.values(SeaweedSpecies);
        for (let i = 0; i < seaweedCount; i++) {
            const species = seaweedSpeciesArray[Math.floor(Math.random() * seaweedSpeciesArray.length)];
            const seaweed = new Seaweed({ species });
            
            seaweed.position.set(
                (Math.random() - 0.5) * spread,
                0,
                (Math.random() - 0.5) * spread
            );
            seaweed.rotation.y = Math.random() * Math.PI * 2;
            
            this.seaweedGroup.add(seaweed);
        }

        // Populate jellyfish 
        const jellyfishSpeciesArray = Object.values(JellyfishSpecies);
        for (let i = 0; i < jellyfishCount; i++) {
            const species = jellyfishSpeciesArray[Math.floor(Math.random() * jellyfishSpeciesArray.length)];

            const lod = new THREE.LOD();

            const detailedJelly = new Jellyfish({ species: species });
            lod.addLevel(detailedJelly, LODLevels.HIGH);
            detailedJelly.traverse(child => { if (child.isMesh) child.frustumCulled = false; });

            const simpleJelly = Jellyfish.createSimpleLOD(species.color, species.bellRadius, species.bellHeight);
            lod.addLevel(simpleJelly, LODLevels.LOW);
            if (simpleJelly && simpleJelly.isMesh) simpleJelly.frustumCulled = false;

            lod.frustumCulled = false;

            lod.position.set(
                (Math.random() - 0.5) * spread * 0.6,
                1.5 + Math.random() * 1.0,
                (Math.random() - 0.5) * spread * 0.6
            );
            lod.rotation.y = Math.random() * Math.PI * 2;

            this.jellyfishGroup.add(lod);
            this.lodManager.register(lod);
        }

        // Populate axolotls
        for (let i = 0; i < axolotlCount; i++) {
            const x = (Math.random() - 0.5) * spread * 0.7;
            const z = (Math.random() - 0.5) * spread * 0.7;
            
            const terrainHeight = Math.sin(x * 1.5) * Math.cos(z * 1.5) * 0.3 + Math.sin(x * 0.8) * 0.2;
            
            const axolotl = new Axolotl({
                scale: axolotlScale + Math.random() * 0.2,
                position: new THREE.Vector3(x, terrainHeight + 0.3, z)
            });
            
            const centerX = (Math.random() - 0.5) * spread * 0.5;
            const centerZ = (Math.random() - 0.5) * spread * 0.5;
            const centerTerrainHeight = Math.sin(centerX * 1.5) * Math.cos(centerZ * 1.5) * 0.3 + Math.sin(centerX * 0.8) * 0.2;
            
            const center = new THREE.Vector3(
                centerX,
                centerTerrainHeight + 0.4,
                centerZ
            );
            const radius = 1.5 + Math.random() * 2;
            const pathInfo = PathGenerator.circular(center, radius, 0, 6 + Math.floor(Math.random() * 3), Math.random() * Math.PI * 2);
            const duration = 15 + Math.random() * 10;

            const clip = PathGenerator.createAnimationClip(`axolotl_${i}_path`, pathInfo, duration);
            const mixer = new THREE.AnimationMixer(axolotl);
            const action = mixer.clipAction(clip);
            action.play();

            if (pathInfo.positionValues.length >= 3) {
                axolotl.position.set(pathInfo.positionValues[0], pathInfo.positionValues[1], pathInfo.positionValues[2]);
            }
            if (pathInfo.rotationValues.length >= 4) {
                axolotl.quaternion.set(pathInfo.rotationValues[0], pathInfo.rotationValues[1], pathInfo.rotationValues[2], pathInfo.rotationValues[3]);
            }

            this.axolotlMixers.push(mixer);
            this.axolotlGroup.add(axolotl);
        }
    }

    setDangerousEntities(entities) {
        this.dangerousEntities = entities;
    }

    update(time, camera) {
        const deltaTime = Math.min(0.016, time * 0.001);
        
        if (camera) {
            this.lodManager.updateAll(camera);
        }
        
        // Update fish schools
        if (this.fishSchools && this.fishSchools.length > 0) {
            const dangerousEntities = this.dangerousEntities || [];
            
            this.fishSchools.forEach(school => {
                if (school && school.update) {
                    school.update(deltaTime, camera, dangerousEntities);
                }
            });
        }

        
        // Update individual fish with avoidance to dangerous stuff :c
        this.fishGroup.children.forEach(lod => {
            if (lod.userData.fishData) {
                const fishData = lod.userData.fishData;
                
                const DANGER_RADIUS = 5.0;
                const WAIT_BEFORE_RETURN = 1.0;

                const dangerInfo = Fish.detectDanger(lod, this.dangerousEntities || [], DANGER_RADIUS);
                
                if (dangerInfo) {                    
                    if (!fishData.isPanicking) {
                        fishData.isPanicking = true;
                        fishData.action.paused = true;
                        fishData.pausedTime = fishData.action.time;
                        fishData.escapedFromPos = lod.position.clone();
                        fishData.escapedFromQuat = lod.quaternion.clone();
                        
                        if (!fishData.avoidanceVelocity) {
                            fishData.avoidanceVelocity = new THREE.Vector3();
                        }
                    }
                    
                    const avoidance = Fish.computeAvoidanceVector(lod, dangerInfo, DANGER_RADIUS);
                    fishData.avoidanceVelocity.lerp(avoidance, 0.3);
                    
                    lod.position.add(fishData.avoidanceVelocity.clone().multiplyScalar(deltaTime * 8.0));
                    
                    const targetDirection = fishData.avoidanceVelocity.clone().normalize();
                    const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                        new THREE.Vector3(1, 0, 0),
                        targetDirection
                    );
                    lod.quaternion.slerp(targetQuaternion, 0.2);
                    
                    const visibleLevel = lod.getCurrentLevel();
                    const fish = lod.levels[visibleLevel]?.object;
                    if (fish && fish.animate) {
                        fish.animationTime += deltaTime * 8.0;
                    }
                    
                    fishData.returnToPathTimer = 0;
                } else if (fishData.isPanicking) {
                    fishData.returnToPathTimer += deltaTime;
                    
                    if (fishData.returnToPathTimer > WAIT_BEFORE_RETURN) {
                        fishData.isPanicking = false;
                        fishData.isReturningToPath = true;
                        fishData.returnProgress = 0;
                        fishData.currentPos = lod.position.clone();
                        fishData.currentQuat = lod.quaternion.clone();
                        fishData.returnDistance = fishData.currentPos.distanceTo(fishData.escapedFromPos);
                        fishData.returnSpeed = 3.0; 
                        fishData.returnTraveled = 0;
                    } else {
                        fishData.avoidanceVelocity.multiplyScalar(0.9);
                        lod.position.add(fishData.avoidanceVelocity.clone().multiplyScalar(deltaTime * 4.0));
                        
                        const visibleLevel = lod.getCurrentLevel();
                        const fish = lod.levels[visibleLevel]?.object;
                        if (fish && fish.animate) {
                            fish.animate(deltaTime);
                        }
                    }
                    
                } else if (fishData.isReturningToPath) {
                    fishData.returnTraveled += fishData.returnSpeed * deltaTime;
                    const returnProgress = Math.min(fishData.returnTraveled / fishData.returnDistance, 1.0);
                    
                    if (returnProgress >= 1.0) {
                        fishData.isReturningToPath = false;
                        fishData.action.paused = false;
                        fishData.avoidanceVelocity.set(0, 0, 0);
                    } else {
                        lod.position.lerpVectors(fishData.currentPos, fishData.escapedFromPos, returnProgress);
                        lod.quaternion.slerpQuaternions(fishData.currentQuat, fishData.escapedFromQuat, returnProgress);
                        
                        const visibleLevel = lod.getCurrentLevel();
                        const fish = lod.levels[visibleLevel]?.object;
                        if (fish && fish.animate) {
                            fish.animate(deltaTime);
                        }
                    }
                }
                
                if (fishData.mixer && !fishData.action.paused) {
                    fishData.mixer.update(deltaTime);
                }
            }
        });
        
        // Update seaweed
        this.seaweedGroup.children.forEach(seaweed => {
            if (seaweed.update) seaweed.update(time);
        });

        // Update jellyfish
        this.jellyfishGroup.children.forEach(jellyfish => {
            if (jellyfish.animate) jellyfish.animate(time / 1000);
        });

        // Update axolotls
        this.axolotlMixers.forEach(mixer => {
            mixer.update(deltaTime);
        });

        this.axolotlGroup.children.forEach(axolotl => {
            if (axolotl.update) {
                axolotl.update(deltaTime);
            }
        });

        // Update corals
        this.coralsGroup.children.forEach(lod => {
            if (lod.isLOD) {
                const visibleLevel = lod.getCurrentLevel();
                const child = lod.levels[visibleLevel]?.object;
                if (child && child.update) {
                    child.update(time);
                }
            }
        });
    }

    dispose() {
        this.lodManager.clear();
    }
    
    updateFishAnimations(deltaTime) {
        this.fishMixers.forEach(mixer => {
            mixer.update(deltaTime);
        });
    }
}

export { UnderwaterWorld };
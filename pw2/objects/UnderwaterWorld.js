import * as THREE from 'three';
import { TerrainSegment } from './TerrainSegment.js';
import { Rock } from './Rock.js';
import { Coral, CoralSpecies } from './Coral.js';  
import { Fish, FishSpecies } from './Fish.js';
import { Jellyfish, JellyfishSpecies } from './Jellyfish.js';
import { BubbleSystem } from './Bubble.js';
import { Seaweed, SeaweedSpecies } from './Seaweed.js';
import { PathGenerator } from './KeyframeAnimation.js';
import { LODManager, LODLevels } from '../LODManager.js';
import { FishSchool } from './FishSchool.js';
import { Axolotl } from './Axolotl.js';
import { AvoidanceBehavior } from './AvoidanceBehavior.js';
import { OceanFloor } from './OceanFloor.js';
import { UnderwaterVideoSphere} from './VideoTexture.js';
import { MarineSnow } from './MarineSnow.js';
import { SandPuffManager } from './SandPuff.js';

class UnderwaterWorld extends THREE.Object3D {
    constructor({
        terrainCount = 6,
        rockCount = 30,
        coralCount = 25,
        fishCount = 14,
        jellyfishCount = 2,
        axolotlCount = 2,
        axolotlScale = 0.1,
        bubbleCount = 60,
    seaweedCount = 300,

        spread = 21,  
        plane_size = 30, 
        sphereRadius = 15, 

        oceanFloorDiffuseColor = "#FFFFFF",
        oceanFloorSpecularColor = "#777777",
        oceanFloorShininess = 30,
        
        // Fish school
        enableFishSchool = true,
        schoolNum = 2,

        bvhManager = null,
        renderer = null
    } = {}) {
        super();

        this.spread = spread;
        this.plane_size = plane_size;
        this.sphereRadius = sphereRadius;
        this.maxHeight = sphereRadius * 0.8;

        this.bvhManager = bvhManager;


        // Create floor and semisphere
        this.oceanFloor = new OceanFloor({
            radius: plane_size / 2, 
            radialSegments: 64,
            circleSegments: 32,
            diffuseColor: oceanFloorDiffuseColor,
            specularColor: oceanFloorSpecularColor,
            shininess: oceanFloorShininess,
            textureRepeat: { x: 8, y: 8 },
            renderer: renderer
        });
        this.add(this.oceanFloor);
        
        this.underwaterSphere = new UnderwaterVideoSphere({
            raius: sphereRadius,
            videoPath: 'textures/videos/ocean_underwater.mp4',
            opacity: 1.0,
            blendWithColor: true,
            tintColor: 0x023569ff,
            emissiveIntensity: 0.6
        });
        this.add(this.underwaterSphere);


        // Add Colisions
        bvhManager.registerStaticCollider('terrain', this.oceanFloor.mesh, {
            avoidanceDistance: 0.2,
            inverted: false
        });

        bvhManager.registerStaticCollider('sphere', this.underwaterSphere.mesh, {
            avoidanceDistance: 0.2,
            inverted: true
        });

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

        this.fishMixers = [];
        this.fishSchools = [];
        this.axolotlMixers = [];

        this.lodManager = new LODManager();

        const fishSpeciesArray = Object.values(FishSpecies);
        const coralSpeciesArray = Object.values(CoralSpecies);
        const jellyfishSpeciesArray = Object.values(JellyfishSpecies);


        // Populate terrain
        for (let i = 0; i < terrainCount; i++) {
            const width = 2 + Math.random() * 2;
            const depth = 2 + Math.random() * 2;
            const seg = new TerrainSegment({
                width: width,
                depth: depth,
                color: 0x355c45,
            });
            
            seg.position.set(
                (Math.random() - 0.5) * (spread - width),
                0.001,
                (Math.random() - 0.5) * (spread - depth)
            );
            seg.rotation.y = Math.random() * Math.PI;

            this.terrainGroup.add(seg);
        }


        // Populate rocks
        for (let i = 0; i < rockCount; i++) {
            const lod = new THREE.LOD();
            const size = 0.15 + Math.random() * 0.25;
            
            const rock = new Rock({ size, color: 0x8b7d6b });
            lod.addLevel(rock, LODLevels.HIGH);
            
            const simpleRock = Rock.createSimpleLOD(size, 0x8b7d6b);
            lod.addLevel(simpleRock, LODLevels.LOW);
            
            const x = (Math.random() - 0.5) * spread;
            const z = (Math.random() - 0.5) * spread;

            let terrainHeight = 0;
            if (this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function') {
                terrainHeight = this.oceanFloor.getHeightAt(x, z);
                if (typeof terrainHeight !== 'number' || Number.isNaN(terrainHeight)) terrainHeight = 0;
            } else {
                terrainHeight = Math.sin(x * 1.5) * Math.cos(z * 1.5) * 0.3 + Math.sin(x * 0.8) * 0.2;
            }

            const embedOffset = Math.max(0.01, size * 0.02);
            lod.position.set(x, terrainHeight + embedOffset, z);
            lod.rotation.set(
                (Math.random() - 0.5) * 0.3,
                Math.random() * Math.PI,
                (Math.random() - 0.5) * 0.3
            );

            bvhManager.registerStaticCollider(`rock_${i}`, rock.mesh, {
                avoidanceDistance: 0.2,
                inverted: false
            });

            this.rocksGroup.add(lod);
            this.lodManager.register(lod);
        }


        // Populate corals
        for (let i = 0; i < coralCount; i++) {
            const lod = new THREE.LOD();
            const species = coralSpeciesArray[Math.floor(Math.random() * coralSpeciesArray.length)];
            
            let iterations = 2 + Math.floor(Math.random() * 3);
            if (species.name == 'Staghorn') {
                iterations = 3 + Math.floor(Math.random() * 3);
            } else if (species.name == 'Brain') {
                iterations = 2 + Math.floor(Math.random() * 2);
            }
            
            const detailedCoral = new Coral({species: species, iterations: iterations});
            lod.addLevel(detailedCoral, LODLevels.HIGH);
            
            const mediumIterations = Math.max(1, iterations - 1);
            const mediumCoral = Coral.createMediumLOD(species, mediumIterations, detailedCoral.mediumLString);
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


        // Fish school (Boids algorithm)
        if (enableFishSchool) {
            try {
                for (let s = 0; s < schoolNum; s++) {
                    const schoolSize = 10 + Math.floor(Math.random() * 10);
                    const schoolSpecies = fishSpeciesArray[Math.floor(Math.random() * fishSpeciesArray.length)];
                    //const schoolCenter = new THREE.Vector3(
                    //    (Math.random() - 0.5) * spread * 0.5,
                    //    2.0 + Math.random() * (this.maxHeight - 4.0),
                    //    (Math.random() - 0.5) * spread * 0.5
                    //);
                    const schoolCenter = new THREE.Vector3(7,1,7);
                    const schoolRadius = 5 + Math.random() * 3;

                    const fishSchool = new FishSchool({
                        fishCount: schoolSize,
                        species: schoolSpecies,
                        center: schoolCenter,
                        radius: schoolRadius
                    });
                    fishSchool.setBVHManager(bvhManager);

                    fishSchool.registerEnvironmentObstacles([
                        {
                            mesh: this.oceanFloor.mesh,
                            avoidanceDistance: 0.8,
                            inverted: false,
                            useBox: true
                        },
                        {
                            center: new THREE.Vector3(0, 0, 0),
                            radius: 15,
                            avoidanceDistance: 0.8,
                            inverted: true,
                            useBox: false
                        }
                    ]);
                    
                    this.schoolGroup.add(fishSchool);
                    this.fishSchools.push(fishSchool);
                }
                
            } catch (error) {
                console.error('Error creating fish schools:', error);
            }
        }


        // Populate individual fish (non-schooling)
        for (let i = 0; i < fishCount; i++) {
            const lod = new THREE.LOD();
            const species = fishSpeciesArray[Math.floor(Math.random() * fishSpeciesArray.length)];

            const detailedFish = new Fish({ species: species});
            lod.addLevel(detailedFish, LODLevels.HIGH);

            const simpleFish = Fish.createSimpleLOD(species.color, species.bodyLength, species.bodyHeight, species.bodyWidth);
            simpleFish.rotation.y = Math.PI;
            lod.addLevel(simpleFish, LODLevels.LOW);

            const centerY = 1.0 + Math.random() * (this.maxHeight - 2.0); 
            const center = new THREE.Vector3(
                (Math.random() - 0.5) * spread * 0.6,
                centerY,
                (Math.random() - 0.5) * spread * 0.6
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

            AvoidanceBehavior.initializeAvoidanceData(lod, mixer, action);
            this.fishMixers.push(mixer);
            
            this.fishGroup.add(lod);
            this.lodManager.register(lod);
        }


        // Populate bubbles - Create bubble emitter sources
        this.bubbleSystem = new BubbleSystem({
            defaultEmitterConfig: {
                riseSpeed: 0.4,
                riseAcceleration: 0.08,
                wobbleStrength: 0.2,
                wobbleFrequency: 1.5,
                maxHeight: this.maxHeight,
                fadeDistance: 2.0,
                minRadius: 0.04,
                maxRadius: 0.08,
                minLifetime: 10.0,
                maxLifetime: 18.0,
                minOpacity: 0.25,
                maxOpacity: 0.45
            }
        });

        // Create 3-5 bubble sources with volcanic vents
        const numSources = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numSources; i++) {
            const x = (Math.random() - 0.5) * spread * 0.6;
            const z = (Math.random() - 0.5) * spread * 0.6;
            
            const terrainHeight = this.oceanFloor.getHeightAt(x, z);
            
            // Small crater
            const bottomRadius = 0.35 + Math.random() * 0.15;
            const topRadius = bottomRadius * 0.4;
            const height = 0.3 + Math.random() * 0.15;
            const craterGeom = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 12, 1, true);
            
            const craterMat = new THREE.MeshPhongMaterial({
                map: this.oceanFloor.sandTexture,
                color: 0xcccccc,
                side: THREE.DoubleSide
            });
            const crater = new THREE.Mesh(craterGeom, craterMat);
            crater.position.set(x, terrainHeight + height / 2, z);
            crater.castShadow = true;
            crater.receiveShadow = true;
            this.bubblesGroup.add(crater);
            
            // Small black circle
            const innerCircleGeom = new THREE.CircleGeometry(topRadius, 16);
            const innerCircleMat = new THREE.MeshBasicMaterial({
                color: 0x000000
            });
            const innerCircle = new THREE.Mesh(innerCircleGeom, innerCircleMat);
            innerCircle.position.set(x, terrainHeight + height * 0.95, z);
            innerCircle.rotation.x = -Math.PI / 2;
            this.bubblesGroup.add(innerCircle);
            
            // Add emitter
            this.bubbleSystem.addEmitter({
                position: new THREE.Vector3(x, terrainHeight + height, z),
                emissionRate: 1.5 + Math.random() * 2.0, 
                bubbleCount: 15 + Math.floor(Math.random() * 10),
                spreadRadius: 0.1 + Math.random() * 0.15
            });
        }

        this.bubblesGroup.add(this.bubbleSystem);


        // Add marine snow
        this.marineSnow = new MarineSnow({
            particleCount: 100,
            radius: this.sphereRadius,
            fallSpeedRange: { min: 0.02, max: 0.05 }
        });
        this.add(this.marineSnow);


        this.sandPuffManager = new SandPuffManager({
            groundY: 0,
            camera: null,
            renderer: renderer,
            seabedMesh: this.oceanFloor.mesh
        });
        this.add(this.sandPuffManager);


        const seaweedSpeciesArray = Object.values(SeaweedSpecies);
        if (seaweedSpeciesArray.length === 0) {
            console.warn('No SeaweedSpecies defined, skipping seaweed population.');
        } else {
            // Weighted placement modes
            const placementModes = [
                { mode: 'random', weight: 0.40 },
                { mode: 'circular', weight: 0.25 },
                { mode: 'spiral', weight: 0.20 },
                { mode: 'mound', weight: 0.15 }
            ];

            function pickMode() {
                const total = placementModes.reduce((s, p) => s + p.weight, 0);
                let r = Math.random() * total;
                for (const p of placementModes) {
                    if (r < p.weight) return p.mode;
                    r -= p.weight;
                }
                return 'random';
            }

            const pathCenters = [];
            const centerAngleOffsets = []; 
            const centerSpiralTicks = []; 
            const numCenters = Math.max(2, Math.floor(seaweedCount / 80));
            for (let c = 0; c < numCenters; c++) {
                pathCenters.push(new THREE.Vector3(
                    (Math.random() - 0.5) * spread * 0.6,
                    0,
                    (Math.random() - 0.5) * spread * 0.6
                ));
                centerAngleOffsets.push(Math.random() * Math.PI * 2);
                centerSpiralTicks.push(Math.random() * 1.0);
            }

            for (let i = 0; i < seaweedCount; i++) {
                const lod = new THREE.LOD();
                const species = seaweedSpeciesArray[Math.floor(Math.random() * seaweedSpeciesArray.length)];

                const detailedSeaweed = new Seaweed({ species });
                lod.addLevel(detailedSeaweed, LODLevels.HIGH);

                const simpleSeaweed = Seaweed.createSimpleLOD(species.height, species.color);
                lod.addLevel(simpleSeaweed, LODLevels.LOW);

                const mode = pickMode();
                let pos = new THREE.Vector3();

                if (mode === 'random') {
                    pos.set(
                        (Math.random() - 0.5) * spread,
                        0,
                        (Math.random() - 0.5) * spread
                    );
                } else if (mode === 'circular') {
                    const ci = Math.floor(Math.random() * pathCenters.length);
                    const center = pathCenters[ci];
                    const baseRadius = 1.2 + Math.random() * Math.min(5, spread * 0.22);
                    const angle = centerAngleOffsets[ci] + (Math.random() * 0.25 - 0.125);
                    centerAngleOffsets[ci] += 0.15 + Math.random() * 0.25; 
                    const radius = baseRadius + (Math.random() - 0.5) * 0.4;
                    pos.set(
                        center.x + Math.cos(angle) * radius,
                        0,
                        center.z + Math.sin(angle) * radius
                    );
                } else if (mode === 'spiral') {
                    const ci = Math.floor(Math.random() * pathCenters.length);
                    const center = pathCenters[ci];
                    const tick = centerSpiralTicks[ci];
                    const angle = centerAngleOffsets[ci] + tick * (Math.PI * 1.5) + (Math.random() * 0.2 - 0.1);
                    centerAngleOffsets[ci] += 0.08 + Math.random() * 0.12;
                    centerSpiralTicks[ci] += 0.02 + Math.random() * 0.06;
                    const radius = 0.3 + centerSpiralTicks[ci] * (1.5 + Math.random() * 1.8);
                    pos.set(
                        center.x + Math.cos(angle) * radius,
                        0,
                        center.z + Math.sin(angle) * radius
                    );
                } else { 
                    const x = (Math.random() - 0.5) * spread * 0.6;
                    const z = (Math.random() - 0.5) * spread * 0.6;
                    pos.set(x, 0, z);
                }

                let terrainY = 0;
                if (this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function') {
                    terrainY = this.oceanFloor.getHeightAt(pos.x, pos.z);
                    if (typeof terrainY !== 'number' || Number.isNaN(terrainY)) terrainY = 0;
                } else if (pos.length() > 0) {
                    terrainY = Math.sin(pos.x * 1.5) * Math.cos(pos.z * 1.5) * 0.15;
                }

                const verticalJitter = (Math.random() - 0.5) * 0.04;
                const baseY = terrainY + 0.03; 
                lod.position.set(pos.x, baseY + verticalJitter, pos.z);

                lod.rotation.y = Math.random() * Math.PI * 2;

                let heightFactor = 0.6 + Math.random() * 0.3; 
                if (species && typeof species.height === 'number') {
                    const h = Math.max(0.5, Math.min(2.0, species.height));
                    heightFactor = 0.45 + (Math.random() * 0.35 * (h / 1.5));
                }
                const sx = 0.6 + Math.random() * 0.5;
                const sy = heightFactor; 
                const sz = 0.6 + Math.random() * 0.5;
                lod.scale.set(sx, sy, sz);

                this.seaweedGroup.add(lod);
                this.lodManager.register(lod);
            }
        }


        // Populate jellyfish 
        for (let i = 0; i < jellyfishCount; i++) {
            const lod = new THREE.LOD();
            const species = jellyfishSpeciesArray[Math.floor(Math.random() * jellyfishSpeciesArray.length)];

            const detailedJelly = new Jellyfish({ species: species });
            lod.addLevel(detailedJelly, LODLevels.HIGH);

            const simpleJelly = Jellyfish.createSimpleLOD(species.color, species.bellRadius, species.bellHeight);
            lod.addLevel(simpleJelly, LODLevels.LOW);

            lod.position.set(
                (Math.random() - 0.5) * spread * 0.6,
                1.5 + Math.random() * (this.maxHeight - 2.5),
                (Math.random() - 0.5) * spread * 0.6
            );
            lod.rotation.y = Math.random() * Math.PI * 2;

            this.jellyfishGroup.add(lod);
            this.lodManager.register(lod);
        }

        // Populate axolotls
        for (let i = 0; i < axolotlCount; i++) {
            const lod = new THREE.LOD();
            const randomScale = axolotlScale + Math.random() * 0.2; 
            
            const axolotl = new Axolotl({
                scale: randomScale,
                position: new THREE.Vector3(0, 0, 0)
            });
            lod.addLevel(axolotl, LODLevels.HIGH);
            
            const simpleAxolotl = Axolotl.createSimpleLOD(randomScale);
            lod.addLevel(simpleAxolotl, LODLevels.LOW);
            
            const centerX = (Math.random() - 0.5) * spread * 0.5;
            const centerZ = (Math.random() - 0.5) * spread * 0.5;
            const centerTerrainHeight = Math.sin(centerX * 1.5) * Math.cos(centerZ * 1.5) * 0.3 + Math.sin(centerX * 0.8) * 0.2;
            
            const center = new THREE.Vector3(
                centerX,
                centerTerrainHeight + 0.4,  
                centerZ
            );
            const radius = 1.5 + Math.random() * 2;
            const pathInfo = PathGenerator.circular(center, radius, 0.5, 6 + Math.floor(Math.random() * 3), Math.random() * Math.PI * 2);  
            const duration = 15 + Math.random() * 10;

            const clip = PathGenerator.createAnimationClip(`axolotl_${i}_path`, pathInfo, duration);
            const mixer = new THREE.AnimationMixer(lod);
            const action = mixer.clipAction(clip);
            action.play();

            if (pathInfo.positionValues.length >= 3) {
                lod.position.set(pathInfo.positionValues[0], pathInfo.positionValues[1], pathInfo.positionValues[2]);
            }
            if (pathInfo.rotationValues.length >= 4) {
                lod.quaternion.set(pathInfo.rotationValues[0], pathInfo.rotationValues[1], pathInfo.rotationValues[2], pathInfo.rotationValues[3]);
            }

            AvoidanceBehavior.initializeAvoidanceData(lod, mixer, action);
            this.axolotlMixers.push(mixer);
            this.axolotlGroup.add(lod);
            this.lodManager.register(lod);
        }
    }


    setDangerousEntities(entities) {
        this.dangerousEntities = entities;
    }

    
    update(time, camera, submarine) {
        const deltaTime = Math.min(0.016, time * 0.001);
        
        if (camera) {
            this.lodManager.updateAll(camera);
        }

        if (this.bvhManager && submarine) {
            this.bvhManager.unregisterStaticCollider('submarine');
            
            this.bvhManager.registerStaticCollider('submarine', submarine, {
                avoidanceDistance: 0.01,
                inverted: false
            });
        }
            
        // Update fish schools
        if (this.bvhManager && this.fishSchools) {  // Register/update boids on BHV
            this.fishSchools.forEach(school => {
                school.boids.forEach(boid => {
                    // Registar se ainda não estiver
                    if (!this.bvhManager.entities.has(boid.lod)) {
                        this.bvhManager.register(boid.lod, 'boid');
                    } else {
                        // Atualizar bounds
                        this.bvhManager.updateBounds(boid.lod);
                    }
                });
            });
        }

        if (this.fishSchools && this.fishSchools.length > 0) {
            const dangers = this.dangerousEntities || [];
            
            this.fishSchools.forEach(school => {
                const schoolDangers = [...dangers];
                
                this.axolotlGroup.children.forEach(axolotlLOD => {
                    const isCloseToAnyBoid = school.boids.some(boid => 
                        boid.position.distanceTo(axolotlLOD.position) < 1
                    );
                    if (isCloseToAnyBoid) {
                        schoolDangers.push(axolotlLOD);
                    }
                });

                school.updateEnvironmentObstacle('submarine', {
                    mesh: submarine,
                    avoidanceDistance: 0.01,
                    useBox: true
                });
                
                if (school && school.update) {
                    school.update(deltaTime, camera, this.bvhManager, schoolDangers);
                }
            });
        }

        
        // Update individual fish with avoidance to dangerous stuff :c
        this.fishGroup.children.forEach(lod => {
            const visibleLevel = lod.getCurrentLevel();
            const fish = lod.levels[visibleLevel]?.object;
            
            if (lod.userData.avoidanceData) {
                const dangers = [];
                
                if (this.dangerousEntities) {
                    dangers.push(...this.dangerousEntities);
                }
                
                this.axolotlGroup.children.forEach(axolotlLOD => {
                    if (lod.position.distanceTo(axolotlLOD.position) < 1) {
                        dangers.push(axolotlLOD);
                    }
                });
                
                AvoidanceBehavior.updateAvoidance(lod, dangers, deltaTime, {
                    dangerRadius: 7.0,  
                    waitBeforeReturn: 0.8,
                    panicSpeed: 8.0,    
                    slowdownSpeed: 3.0,
                    returnSpeed: 2.5,
                    burstDecay: 0.90,
                    bvhManager: this.bvhManager,
                    environmentAvoidanceDistance: 1
                });
            } else if (fish && fish.animate) {
                fish.animate(deltaTime);
            }
        });
        
        // Update seaweed
        this.seaweedGroup.children.forEach(lod => {
            const visibleLevel = lod.getCurrentLevel();
            const seaweed = lod.levels[visibleLevel]?.object;
            if (seaweed && seaweed.update) {
                seaweed.update(time);
            }
        });

        // Update bubble system
        if (this.bubbleSystem) {
            this.bubbleSystem.update(deltaTime, time, camera, submarine, this.bvhManager);
        }

        if (this.marineSnow) {
            this.marineSnow.update(deltaTime, submarine, this.bvhManager);
        }


        if (camera) {
            this.sandPuffManager.setCamera(camera);
        }
        if (this.sandPuffManager) {
            this.sandPuffManager.update(deltaTime);
        }

        // Update jellyfish
        this.jellyfishGroup.children.forEach(jellyfish => {
            if (jellyfish.animate) jellyfish.animate(time / 1000);
        });

        // Update axolotls
        this.axolotlGroup.children.forEach(lod => {
            const visibleLevel = lod.getCurrentLevel();
            const axolotl = lod.levels[visibleLevel]?.object;
            
            // Clamp Y position to prevent going through floor
            const terrainHeight = Math.sin(lod.position.x * 1.5) * Math.cos(lod.position.z * 1.5) * 0.3 
                                + Math.sin(lod.position.x * 0.8) * 0.2;
            const minY = terrainHeight + 0.2; // Small offset above terrain
            if (lod.position.y < minY) {
                lod.position.y = minY;
            }
            
            if (lod.userData.avoidanceData) {
                const dangers = [];
                
                if (this.dangerousEntities && this.dangerousEntities.length > 0) {
                    dangers.push(...this.dangerousEntities);
                }
                
                AvoidanceBehavior.updateAvoidance(lod, dangers, deltaTime, {
                    dangerRadius: 7.0,  
                    waitBeforeReturn: 0.8,
                    panicSpeed: 8.0,    
                    slowdownSpeed: 3.0,
                    returnSpeed: 2.5,
                    burstDecay: 0.90,
                    bvhManager: this.bvhManager,
                    environmentAvoidanceDistance: 1
                });
            } else if (axolotl && axolotl.animate) {
                axolotl.animate(deltaTime);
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

    getBubbleLODStatus() {
        return this.bubbleSystem ? this.bubbleSystem.isLODActive() : false;
    }
}

export { UnderwaterWorld };
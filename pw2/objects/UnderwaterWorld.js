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
        terrainCount = 12,
        rockCount = 80,
        coralCount = 60,
        fishCount = 14,
        jellyfishCount = 2,
        axolotlCount = 2,
        axolotlScale = 0.1,
        bubbleCount = 120,
        seaweedCount = 200,
        spread = 21,  
        plane_size = 30, 
        sphereRadius = 15, 
        oceanFloorDiffuseColor = "#FFFFFF",
        oceanFloorSpecularColor = "#777777",
        oceanFloorShininess = 30,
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
        
        bvhManager.registerStaticCollider('terrain', this.oceanFloor.mesh, {
            avoidanceDistance: 0.2,
            inverted: false
        });

        this.underwaterSphere = new UnderwaterVideoSphere({
            raius: sphereRadius,
            videoPath: 'textures/videos/ocean_underwater.mp4',
            opacity: 1.0,
            blendWithColor: true,
            tintColor: 0x023569ff,
            emissiveIntensity: 0.6
        });
        this.add(this.underwaterSphere);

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

        const coralGardenZone = { center: { x: -6, z: 6 }, radius: 4 };
        const rockyZone = { center: { x: 6, z: 6 }, radius: 4 };
        const seaweedZone = { center: { x: -6, z: -6 }, radius: 4 };
        const deepZone = { center: { x: 6, z: -6 }, radius: 4 };
        const centralZone = { center: { x: 0, z: 0 }, radius: 3 };

        const terrainPositions = [
            { x: -8, z: -8, w: 4, d: 4, rot: 0.3, height: 0.4 },
            { x: 8, z: -8, w: 4, d: 4, rot: -0.3, height: 0.4 },
            { x: -8, z: 8, w: 4, d: 4, rot: 0.8, height: 0.4 },
            { x: 8, z: 8, w: 4, d: 4, rot: -0.8, height: 0.4 },
            { x: -9, z: 0, w: 3, d: 4, rot: 0.2, height: 0.3 },
            { x: 9, z: 0, w: 3, d: 4, rot: -0.2, height: 0.3 },
            { x: 0, z: 9, w: 4, d: 3, rot: 0, height: 0.3 },
            { x: 0, z: -9, w: 4, d: 3, rot: Math.PI, height: 0.3 },
            { x: -5, z: -5, w: 3.5, d: 3.5, rot: 0.5, height: 0.25 },
            { x: 5, z: -5, w: 3.5, d: 3.5, rot: -0.5, height: 0.25 },
            { x: -5, z: 5, w: 3.5, d: 3.5, rot: 1.0, height: 0.25 },
            { x: 5, z: 5, w: 3.5, d: 3.5, rot: -1.0, height: 0.25 },
            { x: -2, z: 0, w: 2.5, d: 2.5, rot: 0.3, height: 0.15 },
            { x: 2, z: 0, w: 2.5, d: 2.5, rot: -0.3, height: 0.15 },
            { x: 0, z: -2, w: 2.5, d: 2.5, rot: 0.7, height: 0.12 },
            { x: 0, z: 2, w: 2.5, d: 2.5, rot: -0.7, height: 0.12 },
            { x: -6, z: -2, w: 2, d: 2, rot: 0.4, height: 0.2 },
            { x: 6, z: -2, w: 2, d: 2, rot: -0.4, height: 0.2 },
            { x: -6, z: 2, w: 2, d: 2, rot: 0.9, height: 0.2 },
            { x: 6, z: 2, w: 2, d: 2, rot: -0.9, height: 0.2 },
            { x: -3, z: -6, w: 1.8, d: 1.8, rot: 0.6, height: 0.1 },
            { x: 3, z: -6, w: 1.8, d: 1.8, rot: -0.6, height: 0.1 },
            { x: -3, z: 6, w: 1.8, d: 1.8, rot: 1.2, height: 0.1 },
            { x: 3, z: 6, w: 1.8, d: 1.8, rot: -1.2, height: 0.1 }
        ];

        terrainPositions.forEach(pos => {
            const seg = new TerrainSegment({ width: pos.w, depth: pos.d, color: 0x355c45 });
            let minVertexZ = 0;
            try {
                const mesh = seg.children.find(c => c.isMesh) || seg.children[0];
                if (mesh && mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position) {
                    const positions = mesh.geometry.attributes.position;
                    minVertexZ = Infinity;
                    for (let i = 0; i < positions.count; i++) {
                        const vz = positions.getZ(i);
                        if (vz < minVertexZ) minVertexZ = vz;
                    }
                    if (minVertexZ === Infinity) minVertexZ = 0;
                }
            } catch (e) {
                minVertexZ = 0;
            }

            const floorY = this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function'
                ? this.oceanFloor.getHeightAt(pos.x, pos.z)
                : 0;

            const segY = floorY - minVertexZ;
            seg.position.set(pos.x, segY, pos.z);
            seg.rotation.y = pos.rot;
            this.terrainGroup.add(seg);
        });

        const rockClusters = [
            { center: rockyZone.center, count: 18, spread: 3.5, sizeRange: [0.2, 0.5] },
            { center: { x: rockyZone.center.x - 2, z: rockyZone.center.z }, count: 12, spread: 2, sizeRange: [0.15, 0.35] },
            { center: { x: rockyZone.center.x + 2, z: rockyZone.center.z }, count: 10, spread: 1.8, sizeRange: [0.2, 0.4] },
            { center: { x: coralGardenZone.center.x - 3, z: coralGardenZone.center.z }, count: 10, spread: 2, sizeRange: [0.15, 0.25] },
            { center: { x: coralGardenZone.center.x + 3, z: coralGardenZone.center.z }, count: 10, spread: 2, sizeRange: [0.15, 0.25] },
            { center: { x: coralGardenZone.center.x, z: coralGardenZone.center.z - 3 }, count: 8, spread: 1.5, sizeRange: [0.12, 0.22] },
            { center: seaweedZone.center, count: 15, spread: 3, sizeRange: [0.15, 0.3] },
            { center: { x: seaweedZone.center.x - 2, z: seaweedZone.center.z - 2 }, count: 8, spread: 1.5, sizeRange: [0.1, 0.25] },
            { center: deepZone.center, count: 12, spread: 2.5, sizeRange: [0.25, 0.45] },
            { center: { x: deepZone.center.x + 1.5, z: deepZone.center.z + 1.5 }, count: 8, spread: 1.5, sizeRange: [0.2, 0.35] },
            { center: { x: -8, z: 0 }, count: 10, spread: 2, sizeRange: [0.2, 0.4] },
            { center: { x: 8, z: 0 }, count: 10, spread: 2, sizeRange: [0.2, 0.4] },
            { center: { x: 0, z: -8 }, count: 10, spread: 2, sizeRange: [0.2, 0.4] },
            { center: { x: 0, z: 8 }, count: 10, spread: 2, sizeRange: [0.2, 0.4] },
            { center: { x: -7, z: -7 }, count: 12, spread: 2.5, sizeRange: [0.15, 0.35] },
            { center: { x: 7, z: -7 }, count: 12, spread: 2.5, sizeRange: [0.15, 0.35] },
            { center: { x: -7, z: 7 }, count: 12, spread: 2.5, sizeRange: [0.15, 0.35] },
            { center: { x: 7, z: 7 }, count: 12, spread: 2.5, sizeRange: [0.15, 0.35] },
            { center: { x: -4, z: -4 }, count: 8, spread: 1.5, sizeRange: [0.12, 0.28] },
            { center: { x: 4, z: -4 }, count: 8, spread: 1.5, sizeRange: [0.12, 0.28] },
            { center: { x: -4, z: 4 }, count: 8, spread: 1.5, sizeRange: [0.12, 0.28] },
            { center: { x: 4, z: 4 }, count: 8, spread: 1.5, sizeRange: [0.12, 0.28] }
        ];

        rockClusters.forEach(cluster => {
            for (let i = 0; i < cluster.count; i++) {
                const t = cluster.count > 1 ? (i / (cluster.count - 1)) : 0.5;
                const size = cluster.sizeRange[0] + t * (cluster.sizeRange[1] - cluster.sizeRange[0]);
                const rock = new Rock({ size, color: 0x8b7d6b });
                const angle = (i / cluster.count) * Math.PI * 2;
                const distance = (0.35 + 0.65 * ((i % 4) / 3)) * cluster.spread;
                const x = cluster.center.x + Math.cos(angle) * distance;
                const z = cluster.center.z + Math.sin(angle) * distance;
                const terrainHeight = this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function'
                    ? this.oceanFloor.getHeightAt(x, z)
                    : (Math.sin(x * 1.5) * Math.cos(z * 1.5) * 0.3 + Math.sin(x * 0.8) * 0.2);
                rock.position.set(x, terrainHeight + size * 0.4, z);
                rock.rotation.set(((i % 5) - 2) * 0.06, (i / cluster.count) * Math.PI * 2, ((i % 7) - 3) * 0.05);
                this.rocksGroup.add(rock);
            }
        });


        const avoidRocks = (origPos, index = 0, maxAttempts = 6) => {
            const margin = 0.12; 
            const pos = { x: origPos.x, z: origPos.z };
            let attempts = 0;
            let moved = false;

            do {
                moved = false;
                for (let r = 0; r < this.rocksGroup.children.length; r++) {
                    const rockObj = this.rocksGroup.children[r];
                    if (!rockObj) continue;
                    const rx = rockObj.position.x;
                    const rz = rockObj.position.z;
                    const rSize = (typeof rockObj.size === 'number') ? rockObj.size : (rockObj.getHeight ? rockObj.getHeight() : 0.5);
                    const dx = pos.x - rx;
                    const dz = pos.z - rz;
                    const dist = Math.sqrt(dx * dx + dz * dz);
                    const minDist = rSize + margin;

                    if (dist < minDist && dist > 1e-6) {
                        const baseAngle = Math.atan2(dz, dx);
                        const angleOffset = (index % 6) * (Math.PI / 6); 
                        const angle = baseAngle + angleOffset;
                        const push = (minDist - dist) + 0.05;
                        const newDist = dist + push;
                        pos.x = rx + Math.cos(angle) * newDist;
                        pos.z = rz + Math.sin(angle) * newDist;
                        moved = true;
                    } else if (dist <= 1e-6) {
                        const angle = (index % 8) * (Math.PI / 4);
                        pos.x = rx + Math.cos(angle) * (minDist + 0.05);
                        pos.z = rz + Math.sin(angle) * (minDist + 0.05);
                        moved = true;
                    }
                }
                attempts++;
            } while (moved && attempts < maxAttempts);

            return pos;
        };

        const coralLayout = [
            ...this.createCircularLayout(coralGardenZone.center, 4, 10, 0),
            ...this.createCircularLayout(coralGardenZone.center, 3, 8, Math.PI / 16),
            ...this.createCircularLayout(coralGardenZone.center, 2, 6, Math.PI / 8),
            ...this.createCircularLayout(coralGardenZone.center, 1, 4, Math.PI / 4),
            ...this.createCircularLayout({ x: -3, z: 3 }, 2.0, 6, 0),
            ...this.createCircularLayout({ x: 3, z: 3 }, 2.0, 6, Math.PI / 12),
            ...this.createCircularLayout({ x: -3, z: -3 }, 1.5, 5, Math.PI / 8),
            ...this.createCircularLayout({ x: 3, z: -3 }, 1.5, 5, -Math.PI / 8),
            ...this.createCircularLayout({ x: -8, z: 0 }, 2, 6, 0),
            ...this.createCircularLayout({ x: 8, z: 0 }, 2, 6, Math.PI / 8),
            ...this.createCircularLayout({ x: 0, z: 0 }, 4.5, 8, 0),
            ...this.createCircularLayout({ x: 0, z: 0 }, 5.5, 10, Math.PI / 14),
            { x: -2, z: 0 }, { x: 2, z: 0 }, { x: 0, z: -2 }, { x: 0, z: 2 },
            { x: -4.5, z: 0 }, { x: 4.5, z: 0 }
        ];


        const coralSpeciesArray = Object.values(CoralSpecies);
        
        coralLayout.forEach((pos, i) => {
 
            const submarineExclusion = { x: 0.8, z: -0.6, radius: 2.0 };
            const dxSub = pos.x - submarineExclusion.x;
            const dzSub = pos.z - submarineExclusion.z;
            const distToSub = Math.sqrt(dxSub * dxSub + dzSub * dzSub);
            if (distToSub < submarineExclusion.radius) {
                const angle = Math.atan2(dzSub, dxSub);
                const offset = 0.25 + (i % 3) * 0.05;
                pos.x = submarineExclusion.x + Math.cos(angle) * (submarineExclusion.radius + offset);
                pos.z = submarineExclusion.z + Math.sin(angle) * (submarineExclusion.radius + offset);
            }

            const finalPos = avoidRocks(pos, i);

            const lod = new THREE.LOD();
            let species;
            const distToCoralGarden = Math.sqrt(Math.pow(finalPos.x - coralGardenZone.center.x, 2) + Math.pow(finalPos.z - coralGardenZone.center.z, 2));
            const distToCenter = Math.sqrt(finalPos.x * finalPos.x + finalPos.z * finalPos.z);
            
            if (distToCoralGarden < 3) {
                species = i % 4 === 0 ? CoralSpecies.STAGHORN : i % 4 === 1 ? CoralSpecies.FAN : i % 4 === 2 ? CoralSpecies.FAN_LOWER : CoralSpecies.STAGHORN;
            } else if (distToCenter < 2) {
                species = coralSpeciesArray[i % coralSpeciesArray.length];
            } else {
                species = i % 3 === 0 ? CoralSpecies.BRAIN : i % 3 === 1 ? CoralSpecies.FAN_LOWER : CoralSpecies.FAN;
            }

            if (i % 8 === 0) {
                species = CoralSpecies.RED_BUSHY;
            }

            let iterations = 1 + (i % 3); 
            if (species === CoralSpecies.STAGHORN) iterations = 3 + (i % 2);
            if (i % 10 === 0) iterations += 2;
            
            const detailedCoral = new Coral({species: species, iterations: iterations});
            lod.addLevel(detailedCoral, LODLevels.HIGH);
            const mediumIterations = Math.max(1, iterations - 1);
            const mediumCoral = Coral.createMediumLOD(species, mediumIterations, detailedCoral.mediumLString);
            lod.addLevel(mediumCoral, LODLevels.MEDIUM);
            const simpleCoral = Coral.createSimpleLOD(mediumCoral.actualHeight, species.color);
            lod.addLevel(simpleCoral, LODLevels.LOW);
            const coralY = this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function'
                ? this.oceanFloor.getHeightAt(finalPos.x, finalPos.z)
                : 0;
            lod.position.set(finalPos.x, coralY, finalPos.z);
            lod.rotation.y = (i * 0.618) * Math.PI * 2;
            this.coralsGroup.add(lod);
            this.lodManager.register(lod);
        });

        if (enableFishSchool) {
            const fishSpeciesArray = Object.values(FishSpecies);
            try {
                for (let s = 0; s < schoolNum; s++) {
                    const schoolSize = 10 + Math.floor(Math.random() * 10);
                    const schoolSpecies = fishSpeciesArray[Math.floor(Math.random() * fishSpeciesArray.length)];
                    const schoolCenter = new THREE.Vector3((Math.random() - 0.5) * spread * 0.5, 2.0 + Math.random() * (this.maxHeight - 4.0), (Math.random() - 0.5) * spread * 0.5);
                    const schoolRadius = 5 + Math.random() * 3;
                    const fishSchool = new FishSchool({ fishCount: schoolSize, species: schoolSpecies, center: schoolCenter, radius: schoolRadius });
                    fishSchool.setBVHManager(bvhManager);
                    this.schoolGroup.add(fishSchool);
                    this.fishSchools.push(fishSchool);
                }
            } catch (error) {
                console.error('Error creating fish schools:', error);
            }
        }

        const fishPaths = [
            { species: FishSpecies.CLOWNFISH, center: { x: coralGardenZone.center.x, y: 2, z: coralGardenZone.center.z }, radius: 2, duration: 12 },
            { species: FishSpecies.CLOWNFISH, center: { x: coralGardenZone.center.x - 1, y: 2.5, z: coralGardenZone.center.z + 1 }, radius: 1.5, duration: 10 },
            { species: FishSpecies.CLOWNFISH, center: { x: coralGardenZone.center.x + 1, y: 1.8, z: coralGardenZone.center.z - 1 }, radius: 1.8, duration: 14 },
            { species: FishSpecies.TANG, center: { x: 0, y: 4, z: 3 }, radius: 3, duration: 15 },
            { species: FishSpecies.TANG, center: { x: 3, y: 5, z: 0 }, radius: 2.5, duration: 13 },
            { species: FishSpecies.TANG, center: { x: -3, y: 4.5, z: -2 }, radius: 2.8, duration: 14 },
            { species: FishSpecies.SWORDFISH, center: { x: 0, y: 6, z: 0 }, radius: 7, duration: 20 },
            { species: FishSpecies.SWORDFISH, center: { x: 0, y: 7, z: 0 }, radius: 6, duration: 18 },
            { species: FishSpecies.PUFFERFISH, center: { x: rockyZone.center.x, y: 1.5, z: rockyZone.center.z }, radius: 2, duration: 16 },
            { species: FishSpecies.PUFFERFISH, center: { x: deepZone.center.x, y: 1.8, z: deepZone.center.z }, radius: 1.8, duration: 14 },
            { species: FishSpecies.PUFFERFISH, center: { x: -4, y: 1.3, z: 4 }, radius: 1.5, duration: 12 }
        ];

        fishPaths.forEach((fishPath, i) => {
            const lod = new THREE.LOD();
            const detailedFish = new Fish({ species: fishPath.species });
            lod.addLevel(detailedFish, LODLevels.HIGH);
            const simpleFish = Fish.createSimpleLOD(fishPath.species.color, fishPath.species.bodyLength, fishPath.species.bodyHeight, fishPath.species.bodyWidth);
            lod.addLevel(simpleFish, LODLevels.LOW);

            if (fishPath.species === FishSpecies.CLOWNFISH) {
                const center = new THREE.Vector3(fishPath.center.x, fishPath.center.y, fishPath.center.z);
                const pathInfo = PathGenerator.circular(center, fishPath.radius, 0, 8 + Math.floor(Math.random() * 4), (i * 0.5) * Math.PI);
                const clip = PathGenerator.createAnimationClip(`fish_${i}_path`, pathInfo, fishPath.duration);
                const mixer = new THREE.AnimationMixer(lod);
                const action = mixer.clipAction(clip);
                action.play();
                if (pathInfo.positionValues.length >= 3) lod.position.set(pathInfo.positionValues[0], pathInfo.positionValues[1], pathInfo.positionValues[2]);
                if (pathInfo.rotationValues.length >= 4) lod.quaternion.set(pathInfo.rotationValues[0], pathInfo.rotationValues[1], pathInfo.rotationValues[2], pathInfo.rotationValues[3]);
                AvoidanceBehavior.initializeAvoidanceData(lod, mixer, action);
                this.fishMixers.push(mixer);
            } else {
                const center = new THREE.Vector3(fishPath.center.x, fishPath.center.y, fishPath.center.z);
                lod.position.copy(center);
                lod.rotation.y = (i * 0.618) * Math.PI * 2;
            }
            this.fishGroup.add(lod);
            this.lodManager.register(lod);
        });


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

        const numSources = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numSources; i++) {
            const x = (Math.random() - 0.5) * spread * 0.6;
            const z = (Math.random() - 0.5) * spread * 0.6;
            
            const terrainHeight = Math.sin(x * 1.5) * Math.cos(z * 1.5) * 0.3 + Math.sin(x * 0.8) * 0.2;
            
            this.bubbleSystem.addEmitter({
                position: new THREE.Vector3(x, terrainHeight + 0.1, z),
                emissionRate: 1.5 + Math.random() * 2.0, 
                bubbleCount: 15 + Math.floor(Math.random() * 10),
                spreadRadius: 0.2 + Math.random() * 0.3
            });
        }

        this.bubblesGroup.add(this.bubbleSystem);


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
        
        const seaweedForestPositions = this.createCircularLayout(seaweedZone.center, 3.5, 40, 0);
        const seaweedForestInner = this.createCircularLayout(seaweedZone.center, 2, 25, Math.PI / 16);
        const seaweedForestCore = this.createCircularLayout(seaweedZone.center, 0.8, 15, Math.PI / 8);
        
        const seaweedAroundCorals = this.createCircularLayout(coralGardenZone.center, 4.5, 20, Math.PI / 12);
        
        const seaweedScattered = [
            ...this.createCircularLayout(rockyZone.center, 3, 10, 0),
            ...this.createCircularLayout(deepZone.center, 2.5, 8, Math.PI / 6),
            { x: -8, z: 0 }, { x: 8, z: 0 }, { x: 0, z: -8 }, { x: 0, z: 8 }
        ];

        const allSeaweedPositions = [
            ...seaweedForestPositions,
            ...seaweedForestInner,
            ...seaweedForestCore,
            ...seaweedAroundCorals,
            ...seaweedScattered
        ];

        allSeaweedPositions.forEach((pos, i) => {
            const species = seaweedSpeciesArray[i % seaweedSpeciesArray.length];
            const seaweed = new Seaweed({ species });
            // Put seaweed at the ocean floor height so it does not float
            const sy = this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function'
                ? this.oceanFloor.getHeightAt(pos.x, pos.z)
                : 0;
            seaweed.position.set(pos.x, sy, pos.z);
            seaweed.rotation.y = (i * 0.618) * Math.PI * 2;
            
            this.seaweedGroup.add(seaweed);
        });

 
        const jellyfishSpeciesArray = Object.values(JellyfishSpecies);
        
        const jellyfishPositions = [
            { x: deepZone.center.x, y: 8, z: deepZone.center.z, species: JellyfishSpecies.BOX_JELLY },
            { x: deepZone.center.x + 2, y: 7, z: deepZone.center.z - 1, species: JellyfishSpecies.FLUORESCENT_PURPLE },
            { x: coralGardenZone.center.x, y: 6, z: coralGardenZone.center.z, species: JellyfishSpecies.FLUORESCENT_PURPLE },
            { x: 0, y: 9, z: 2, species: JellyfishSpecies.BOX_JELLY }
        ];

        jellyfishPositions.forEach((pos, i) => {
            const lod = new THREE.LOD();
            const species = pos.species || jellyfishSpeciesArray[i % jellyfishSpeciesArray.length];

            const detailedJelly = new Jellyfish({ species: species });
            lod.addLevel(detailedJelly, LODLevels.HIGH);

            const simpleJelly = Jellyfish.createSimpleLOD(species.color, species.bellRadius, species.bellHeight);
            lod.addLevel(simpleJelly, LODLevels.LOW);

            lod.position.set(pos.x, pos.y, pos.z);
            lod.rotation.y = (i * 0.5) * Math.PI;

            this.jellyfishGroup.add(lod);
            this.lodManager.register(lod);
        });


        const axolotlPaths = [
            { center: { x: centralZone.center.x, z: centralZone.center.z }, radius: 3, scale: axolotlScale },
            { center: { x: 0, z: 6 }, radius: 2.5, scale: axolotlScale + 0.15 }
        ];

        axolotlPaths.forEach((axoPath, i) => {
            const lod = new THREE.LOD();
            const randomScale = axoPath.scale + Math.random() * 0.1;
            
            const axolotl = new Axolotl({
                scale: randomScale,
                position: new THREE.Vector3(0, 0, 0)
            });
            lod.addLevel(axolotl, LODLevels.HIGH);
            
            const simpleAxolotl = Axolotl.createSimpleLOD(randomScale);
            lod.addLevel(simpleAxolotl, LODLevels.LOW);
            
            const centerX = axoPath.center.x;
            const centerZ = axoPath.center.z;
            // Sample ocean floor to place axolotls on top of floor
            const centerTerrainHeight = this.oceanFloor && typeof this.oceanFloor.getHeightAt === 'function'
                ? this.oceanFloor.getHeightAt(centerX, centerZ)
                : (Math.sin(centerX * 1.5) * Math.cos(centerZ * 1.5) * 0.3 + Math.sin(centerX * 0.8) * 0.2);
            
            const center = new THREE.Vector3(
                centerX,
                centerTerrainHeight + 0.4,
                centerZ
            );
            const pathInfo = PathGenerator.circular(
                center, 
                axoPath.radius, 
                0, 
                6 + Math.floor(Math.random() * 3), 
                (i * Math.PI)
            );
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
        });
    }

    createCircularLayout(center, radius, count, startAngle = 0) {
        const positions = [];
        for (let i = 0; i < count; i++) {
            const angle = startAngle + (i / count) * Math.PI * 2;
            positions.push({
                x: center.x + Math.cos(angle) * radius,
                z: center.z + Math.sin(angle) * radius
            });
        }
        return positions;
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
        if (this.bvhManager && this.fishSchools) {
            this.fishSchools.forEach(school => {
                school.boids.forEach(boid => {
                    if (!this.bvhManager.entities.has(boid.lod)) {
                        this.bvhManager.register(boid.lod, 'boid');
                    } else {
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
                
                if (school && school.update) {
                    school.update(deltaTime, camera, schoolDangers);
                }
            });
        }

        // Update individual fish with avoidance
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
                    dangerRadius: 4.0,
                    waitBeforeReturn: 1.0,
                    panicSpeed: 12.0,
                    slowdownSpeed: 4.0,
                    returnSpeed: 3.0,
                    burstDecay: 0.88
                });
            } else if (fish && fish.animate) {
                fish.animate(deltaTime);
            }
        });

        this.seaweedGroup.children.forEach(seaweed => {
            if (seaweed.update) seaweed.update(time);
        });

        if (this.bubbleSystem) {
            this.bubbleSystem.update(deltaTime, time, camera);
        }

        if (this.marineSnow) {
            this.marineSnow.update(deltaTime);
        }

        if (camera && !this.sandPuffManager.camera) {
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
                    burstDecay: 0.90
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
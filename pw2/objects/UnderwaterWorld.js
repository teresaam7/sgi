import * as THREE from 'three';
import { TerrainSegment } from './TerrainSegment.js';
import { Rock } from './Rock.js';
import { Coral } from './Coral.js';
import { Fish } from './Fish.js';
import { Bubble } from './Bubble.js';

class UnderwaterWorld extends THREE.Object3D {
    constructor({
        terrainCount = 6,
        rockCount = 12,
        coralCount = 10,
        fishCount = 14,
        bubbleCount = 30,
        spread = 8,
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
        this.bubblesGroup = new THREE.Group();
        this.bubblesGroup.name = 'BubblesGroup';

        this.add(this.terrainGroup, this.rocksGroup, this.coralsGroup, this.fishGroup, this.bubblesGroup);

        const lodDistances = [0, 5]; // isto aqui secalhar depois ajustamos pus 5 pa testar

        // Populate terrain
        for (let i = 0; i < terrainCount; i++) {
            const seg = new TerrainSegment({
                width: 2 + Math.random() * 2,
                depth: 2 + Math.random() * 2,
                color: 0x355c45,
            });
            seg.position.set(
                (Math.random() - 0.5) * spread,
                0.001,
                (Math.random() - 0.5) * spread
            );
            seg.rotation.y = Math.random() * Math.PI;
            this.terrainGroup.add(seg);
        }

        // Populate rocks
        for (let i = 0; i < rockCount; i++) {
            const size = 0.3 + Math.random() * 0.7;
            const rock = new Rock({ size, color: 0x6a6a6a });
            rock.position.set(
                (Math.random() - 0.5) * spread,
                size / 2,
                (Math.random() - 0.5) * spread
            );
            rock.rotation.y = Math.random() * Math.PI;
            this.rocksGroup.add(rock);
        }

        // Populate corals
        const stochasticRules = {
            'X': [
                { prob: 0.55, rule: 'F&[+X]F[-X]^X' },
                { prob: 0.25, rule: 'F[+X][-X]FX' },
                { prob: 0.15, rule: 'F&[+X]X' },
                { prob: 0.05, rule: 'F' }
            ],
            'F': [
                { prob: 0.7, rule: 'FF' },
                { prob: 0.2, rule: 'F' },
                { prob: 0.1, rule: 'F[+F][-F]' }
            ]
        };
        const axiom = 'X';
        const coralColors = [0xC27AD2, 0x25E1F7, 0xFAD997, 0xA45DB6];


        for (let i = 0; i < coralCount; i++) {
            const lod = new THREE.LOD();
            const color = coralColors[Math.floor(Math.random() * coralColors.length)];
            const iterations = 3 + Math.floor(Math.random() * 3);
            
            const detailedCoral = new Coral({
                iterations: iterations,
                rules: stochasticRules,
                axiom: axiom,
                color: color
            });
            lod.addLevel(detailedCoral, lodDistances[0]);
            
            const simpleCoral = Coral.createSimpleLOD(detailedCoral.actualHeight, color);
            lod.addLevel(simpleCoral, lodDistances[1]);
            
            lod.position.set(
                (Math.random() - 0.5) * spread,
                0,
                (Math.random() - 0.5) * spread
            );
            lod.rotation.y = Math.random() * Math.PI;
            this.coralsGroup.add(lod);
        }

        // Populate fish
        const fishColors = [0xffcc33, 0x33ccff, 0xff6699, 0x99ff66, 0xffffff];

        for (let i = 0; i < fishCount; i++) {
            const lod = new THREE.LOD();
            const color = fishColors[Math.floor(Math.random() * fishColors.length)];
            const bodyLength = 0.18 + Math.random() * 0.15;
            
            const detailedFish = new Fish({
                bodyLength: bodyLength,
                color: color,
            });
            lod.addLevel(detailedFish, lodDistances[0]);
            
            const simpleFish = Fish.createSimpleLOD(color, bodyLength, 0.15, 0.1);
            lod.addLevel(simpleFish, lodDistances[1]);
            
            lod.position.set(
                (Math.random() - 0.5) * spread,
                0.8 + Math.random() * 1.5,
                (Math.random() - 0.5) * spread
            );
            lod.rotation.y = Math.random() * Math.PI * 2;
            this.fishGroup.add(lod);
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
    }
}

export { UnderwaterWorld };
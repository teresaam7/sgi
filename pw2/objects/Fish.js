import * as THREE from 'three';

export const FishSpecies = {
    CLOWNFISH: {
        name: 'Clownfish',
        bodyLength: 0.30,
        bodyHeight: 0.18,
        bodyWidth: 0.15,  
        tailFinLength: 0.12,
        tailFinHeight: 0.15,
        finSize: 0.12,
        pectoralFinSize: 0.10,
        color: 0xff4500,
        tags: ['tropical', 'small', 'round']
    },
    TANG: {
        name: 'Tang',
        bodyLength: 0.45, 
        bodyHeight: 0.30,
        bodyWidth: 0.10,
        tailFinLength: 0.08,
        tailFinHeight: 0.20,
        finSize: 0,
        pectoralFinSize: 0.10,
        color: 0x1e90ff,
        tags: ['tropical', 'blue', 'oval']
    },
    SWORDFISH: {
        name: 'swordfish',
        bodyLength: 1, 
        bodyHeight: 0.08,
        bodyWidth: 0.08,
        tailFinLength: 0.05,
        tailFinHeight: 0.06,
        finSize: 0.06,
        color: 0x2f4f4f,
        tags: ['elongated']
    },
    PUFFERFISH: {
        name: 'Pufferfish',
        bodyLength: 0.25,
        bodyHeight: 0.25,
        bodyWidth: 0.25,  
        tailFinLength: 0.08,
        tailFinHeight: 0.10,
        finSize: 0.10,
        color: 0x98fb98,
        tags: ['tropical', 'round', 'spiky']
    }
};

class Fish extends THREE.Object3D {
    constructor({ 
        species = null,
        bodyLength = 0.35,
        bodyHeight = 0.15,
        bodyWidth = 0.1,
        tailFinLength = 0.1,
        tailFinHeight = 0.15,
        finSize = 0.12,
        pectoralFinSize = 0.1,
        color = 0xff6600,
        texture = null 
    } = {}) {
        super();
        
        if (species) {
            this.speciesName = species.name;
            this.tags = [...species.tags];
            bodyLength = species.bodyLength;
            bodyHeight = species.bodyHeight;
            bodyWidth = species.bodyWidth;
            tailFinLength = species.tailFinLength;
            tailFinHeight = species.tailFinHeight;
            finSize = species.finSize;
            pectoralFinSize = species.pectoralFinSize;
            color = species.color;
            if(species.texturePath){
                texture = new THREE.TextureLoader().load(species.texturePath);
            }
        }
        
        this.bodyLength = bodyLength;
        this.bodyHeight = bodyHeight;
        this.bodyWidth = bodyWidth;
        this.animationTime = 0;

        const materialOptions = {
            color: color,
            shininess: 70,
            side: THREE.DoubleSide,
            skinning: true
        };

        if (texture) {
            materialOptions.map = texture;
        }

        const fishMaterial = new THREE.MeshPhongMaterial(materialOptions);

        this.createSkinnedBody(bodyLength, bodyHeight, bodyWidth, fishMaterial);

        // fins attached to bones 
        const dorsalFinGeometry = this.createDorsalFinGeometry(finSize);
        this.dorsalFin = new THREE.Mesh(dorsalFinGeometry, fishMaterial);
        this.dorsalFin.position.set(-bodyLength * 0.27, bodyHeight * 0.4, 0);
        this.bones[0].add(this.dorsalFin);

        const pecturalFinGeometryL = this.createPectoralFinGeometry(finSize);
        this.pecturalFinL = new THREE.Mesh(pecturalFinGeometryL, fishMaterial);
        this.pecturalFinL.position.set(-bodyLength * 0.17, 0, bodyWidth * 0.5);
        this.pecturalFinL.scale.set(0.5, 0.5, 1);
        this.pecturalFinL.rotation.set(0, Math.PI / 6, Math.PI / 6);
        this.bones[0].add(this.pecturalFinL);

        const pecturalFinGeometryR = this.createPectoralFinGeometry(finSize);
        this.pecturalFinR = new THREE.Mesh(pecturalFinGeometryR, fishMaterial);
        this.pecturalFinR.position.set(-bodyLength * 0.17, 0, -bodyWidth * 0.5);
        this.pecturalFinR.scale.set(0.5, 0.5, 1);
        this.pecturalFinR.rotation.set(0, -Math.PI / 6, Math.PI / 6);
        this.bones[0].add(this.pecturalFinR);

        const upperTailFinGeometry = this.createTailFinGeometry(tailFinLength, tailFinHeight, true);
        this.upperTailFin = new THREE.Mesh(upperTailFinGeometry, fishMaterial);
        // bone2 is at -length/2 relative to bone1, which is at -length/3 from bone0
        this.upperTailFin.position.set(0, 0, 0);
        this.bones[2].add(this.upperTailFin);

        const lowerTailFinGeometry = this.createTailFinGeometry(tailFinLength, tailFinHeight, false);
        this.lowerTailFin = new THREE.Mesh(lowerTailFinGeometry, fishMaterial);
        this.lowerTailFin.position.set(0, 0, 0);
        this.bones[2].add(this.lowerTailFin);
    }

    createSkinnedBody(length, height, width, material) {
        const geometry = new THREE.BufferGeometry();
        
        // Forma original com segmentação para melhor visualização da onda
        const vertices = new Float32Array([
            // Front section - nose (rígido)
            length/6, 0, 0,                             // 0: nose (ponta)
            
            // Front ring 
            length/12, height/2, 0,                     // 1: top
            length/12, 0, width/2,                      // 2: left
            length/12, -height/2, 0,                    // 3: bottom
            length/12, 0, -width/2,                     // 4: right
            
            // Middle section 
            -length/6, height/2, 0,                     // 5: top mid
            -length/6, 0, width/2,                      // 6: left mid
            -length/6, -height/2, 0,                    // 7: bottom mid
            -length/6, 0, -width/2,                     // 8: right mid
            
            // Back section 
            -length/2, height/3, 0,                     // 9: top back
            -length/2, 0, width/3,                      // 10: left back
            -length/2, -height/3, 0,                    // 11: bottom back
            -length/2, 0, -width/3,                     // 12: right back
            
            // Tail section 
            -(length*5)/6, 0, 0,                        // 13: tail end
        ]);

        const indices = [
            // Nose to front ring
            0, 1, 2,    0, 2, 3,    0, 3, 4,    0, 4, 1,
            
            // Front ring to middle ring
            1, 5, 2,    2, 5, 6,
            2, 6, 3,    3, 6, 7,
            3, 7, 4,    4, 7, 8,
            4, 8, 1,    1, 8, 5,
            
            // Middle ring to back ring
            5, 9, 6,    6, 9, 10,
            6, 10, 7,   7, 10, 11,
            7, 11, 8,   8, 11, 12,
            8, 12, 5,   5, 12, 9,
            
            // Back ring to tail
            9, 13, 10,  10, 13, 11,
            11, 13, 12, 12, 13, 9,
        ];

        const uvs = new Float32Array([
            1, 0.5,      // 0: nose
            0.85, 1,     // 1-4: front ring
            0.85, 0.5,
            0.85, 0,
            0.85, 0.5,
            0.6, 1,      // 5-8: middle ring
            0.6, 0.5,
            0.6, 0,
            0.6, 0.5,
            0.3, 1,      // 9-12: back ring
            0.3, 0.5,
            0.3, 0,
            0.3, 0.5,
            0, 0.5,      // 13: tail
        ]);

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        const bones = [];
        
        // Bone 0: Head/Front
        const bone0 = new THREE.Bone();
        bone0.position.set(length/6, 0, 0);
        bones.push(bone0);
        
        // Bone 1: Middle 
        const bone1 = new THREE.Bone();
        bone1.position.set(-length/3, 0, 0);  
        bone0.add(bone1);
        bones.push(bone1);
        
        // Bone 2: Tail - ondulação máxima
        const bone2 = new THREE.Bone();
        bone2.position.set(-length/2, 0, 0);  
        bone1.add(bone2);
        bones.push(bone2);

        // Skin weights 
        const skinIndices = [];
        const skinWeights = [];
        
        // Vertex 0: nose 
        skinIndices.push(0, 1, 2, 0);
        skinWeights.push(1.0, 0.0, 0.0, 0.0);
        
        // Vertices 1-4: front ring 
        for (let i = 0; i < 4; i++) {
            skinIndices.push(0, 1, 2, 0);
            skinWeights.push(0.95, 0.05, 0.0, 0.0);
        }
        
        // Vertices 5-8: middle ring 
        for (let i = 0; i < 4; i++) {
            skinIndices.push(0, 1, 2, 0);
            skinWeights.push(0.4, 0.5, 0.1, 0.0);
        }
        
        // Vertices 9-12: back ring 
        for (let i = 0; i < 4; i++) {
            skinIndices.push(0, 1, 2, 0);
            skinWeights.push(0.0, 0.4, 0.6, 0.0);
        }
        
        // Vertex 13: tail 
        skinIndices.push(1, 2, 0, 0);
        skinWeights.push(0.1, 0.9, 0.0, 0.0);

        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

        const skeleton = new THREE.Skeleton(bones);

        const skinnedMesh = new THREE.SkinnedMesh(geometry, material);
        skinnedMesh.add(bones[0]);
        skinnedMesh.bind(skeleton);

        this.add(skinnedMesh);
        
        this.skeleton = skeleton;
        this.bones = bones;
        this.skinnedMesh = skinnedMesh;
    }

    animate(deltaTime) {
        if (!this.bones) return;
        
        this.animationTime += deltaTime * 1.5;
        
        const frequency = 4.0;
        const headAmplitude = 0.03;      
        const middleAmplitude = 0.35;    
        const tailAmplitude = 0.65;      
        
        this.bones[0].rotation.y = Math.sin(this.animationTime * frequency) * headAmplitude;
        this.bones[1].rotation.y = Math.sin(this.animationTime * frequency + Math.PI * 0.5) * middleAmplitude;
        this.bones[2].rotation.y = Math.sin(this.animationTime * frequency + Math.PI * 0.9) * tailAmplitude;
    }

    static detectDanger(lodObject, dangerousEntities, dangerRadius = 2.0) {
        if (!dangerousEntities || dangerousEntities.length === 0) return null;
        
        const fishWorldPos = new THREE.Vector3();
        lodObject.getWorldPosition(fishWorldPos);
        
        let closestDanger = null;
        let closestDistance = Infinity;
        
        dangerousEntities.forEach(entity => {
            const entityWorldPos = new THREE.Vector3();
            entity.getWorldPosition(entityWorldPos);
            
            const distance = fishWorldPos.distanceTo(entityWorldPos);
            
            if (distance < dangerRadius && distance < closestDistance) {
                closestDistance = distance;
                closestDanger = {
                    position: entityWorldPos,
                    distance: distance
                };
            }
        });
        console.log(closestDanger);
        return closestDanger;
    }

    static computeAvoidanceVector(lodObject, dangerInfo, dangerRadius = 2.0) {
        const fishWorldPos = new THREE.Vector3();
        lodObject.getWorldPosition(fishWorldPos);
        
        const avoidanceDir = new THREE.Vector3()
            .subVectors(fishWorldPos, dangerInfo.position)
            .normalize();
        
        const urgency = 1.0 - (dangerInfo.distance / dangerRadius);
        const clampedUrgency = Math.max(0.3, urgency); 
        const avoidanceStrength = clampedUrgency * clampedUrgency * 15.0; 
        
        return avoidanceDir.multiplyScalar(avoidanceStrength);
    }

    createTailFinGeometry(tailFinLength, tailFinHeight, isUpper) {
        const geometry = new THREE.BufferGeometry();
        
        const yDirection = isUpper ? 1 : -1;
        
        const vertices = new Float32Array([
            0, 0, 0,
            -tailFinLength * 0.5, 0, 0,
            -tailFinLength, tailFinHeight * 0.5 * yDirection, 0,
        ]);

        const indices = [0, 1, 2, 0, 2, 1];

        const uvs = new Float32Array([
            1, 0.5, 0.5, 0.5, 0, isUpper ? 1 : 0,
        ]);

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        return geometry;
    }

    createDorsalFinGeometry(size) {
        const geometry = new THREE.BufferGeometry();
        
        const frontX = 0;
        const backX = -size;
        
        const frontY = 0;  
        const backY = backX * (-this.bodyHeight * 0.5) / (-(this.bodyLength * 5) / 6);
        
        const vertices = new Float32Array([
            frontX, frontY, 0,
            backX, backY, 0,
            -size * 0.5, size, 0,
        ]);

        const indices = [0, 1, 2, 0, 2, 1];

        const uvs = new Float32Array([1, 0, 0, 0, 0.5, 1]);

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        return geometry;
    }

    createPectoralFinGeometry(size) {
        const geometry = new THREE.BufferGeometry();

        const frontX = 0;
        const backX = -size;
        const frontY = 0;  
        const backY = 0;
        
        const vertices = new Float32Array([
            frontX, frontY, 0,
            backX, backY, 0,
            -size * 0.5, size, 0,
        ]);

        const indices = [0, 1, 2, 0, 2, 1];

        const uvs = new Float32Array([0, 0.5, 0.5, 0.3, 1, 0]);

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        return geometry;
    }

    computeNormals(vertices, indices, normals) {
        for (let i = 0; i < normals.length; i++) {
            normals[i] = 0;
        }

        for (let i = 0; i < indices.length; i += 3) {
            const i0 = indices[i] * 3;
            const i1 = indices[i + 1] * 3;
            const i2 = indices[i + 2] * 3;

            const v0 = new THREE.Vector3(vertices[i0], vertices[i0 + 1], vertices[i0 + 2]);
            const v1 = new THREE.Vector3(vertices[i1], vertices[i1 + 1], vertices[i1 + 2]);
            const v2 = new THREE.Vector3(vertices[i2], vertices[i2 + 1], vertices[i2 + 2]);

            const edge1 = new THREE.Vector3().subVectors(v1, v0);
            const edge2 = new THREE.Vector3().subVectors(v2, v0);
            const normal = new THREE.Vector3().crossVectors(edge1, edge2);

            normals[i0] += normal.x;
            normals[i0 + 1] += normal.y;
            normals[i0 + 2] += normal.z;

            normals[i1] += normal.x;
            normals[i1 + 1] += normal.y;
            normals[i1 + 2] += normal.z;

            normals[i2] += normal.x;
            normals[i2 + 1] += normal.y;
            normals[i2 + 2] += normal.z;
        }

        for (let i = 0; i < normals.length; i += 3) {
            const normal = new THREE.Vector3(normals[i], normals[i + 1], normals[i + 2]);
            normal.normalize();
            normals[i] = normal.x;
            normals[i + 1] = normal.y;
            normals[i + 2] = normal.z;
        }
    }


    static createSimpleLOD(color = 0xff6600, bodyLength = 0.35, bodyHeight = 0.15, bodyWidth = 0.1) {
        const group = new THREE.Group();
        
        const bodyGeometry = new THREE.BufferGeometry();
        const bodyVertices = new Float32Array([
            bodyLength/2, 0, 0,                    // nose
            -bodyLength/2, bodyHeight/2, 0,        // top back
            -bodyLength/2, -bodyHeight/2, 0,       // bottom back
        ]);
        const bodyIndices = [0, 1, 2, 0, 2, 1];
        
        bodyGeometry.setAttribute('position', new THREE.BufferAttribute(bodyVertices, 3));
        bodyGeometry.setIndex(bodyIndices);
        bodyGeometry.computeVertexNormals();
        
        const material = new THREE.MeshPhongMaterial({
            color: color,
            shininess: 70,
            side: THREE.DoubleSide
        });
        
        const bodyMesh = new THREE.Mesh(bodyGeometry, material);
        group.add(bodyMesh);
        
        const tailGeometry = new THREE.BufferGeometry();
        const tailVertices = new Float32Array([
            -bodyLength/2, 0, 0,                   // base
            -bodyLength * 0.8, bodyHeight/3, 0,     // top fin
            -bodyLength * 0.8, -bodyHeight/3, 0,   //bottom fin
        ]);
        const tailIndices = [0, 1, 2, 0, 2, 1];
        
        tailGeometry.setAttribute('position', new THREE.BufferAttribute(tailVertices, 3));
        tailGeometry.setIndex(tailIndices);
        tailGeometry.computeVertexNormals();
        
        const tailMesh = new THREE.Mesh(tailGeometry, material);
        group.add(tailMesh);
        
        return group;
    }
}

export { Fish };

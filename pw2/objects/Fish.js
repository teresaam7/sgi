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

        const materialOptions = {
            color: color,
            shininess: 70,
            side: THREE.DoubleSide
        };

        if (texture) {
            materialOptions.map = texture;
        }

        const fishMaterial = new THREE.MeshPhongMaterial(materialOptions);

        this.skeleton = this.createSkeleton();

        const bodyGeometry = this.createBodyGeometry(bodyLength, bodyHeight, bodyWidth);
        this.body = new THREE.SkinnedMesh(bodyGeometry, fishMaterial);
        
        const rootBone = this.skeleton.bones[0];
        this.body.add(rootBone);
        
        // Bind skeleton to mesh
        this.body.bind(this.skeleton);
        
        this.add(this.body);

        // Fins 
        const dorsalFinGeometry = this.createDorsalFinGeometry(finSize);
        this.dorsalFin = new THREE.Mesh(dorsalFinGeometry, fishMaterial);
        this.dorsalFin.position.set(-bodyLength * 0.1, bodyHeight * 0.4, 0);
        this.add(this.dorsalFin);

        const pecturalFinGeometryL = this.createPectoralFinGeometry(finSize);
        this.pecturalFinL = new THREE.Mesh(pecturalFinGeometryL, fishMaterial);
        this.pecturalFinL.position.set(0, 0, bodyWidth * 0.5);
        this.pecturalFinL.scale.set(0.5, 0.5, 1);
        this.pecturalFinL.rotation.set(0, Math.PI / 6, Math.PI / 6);
        this.add(this.pecturalFinL);

        const pecturalFinGeometryR = this.createPectoralFinGeometry(finSize);
        this.pecturalFinR = new THREE.Mesh(pecturalFinGeometryR, fishMaterial);
        this.pecturalFinR.position.set(0, 0, -bodyWidth * 0.5);
        this.pecturalFinR.scale.set(0.5, 0.5, 1);
        this.pecturalFinR.rotation.set(0, -Math.PI / 6, Math.PI / 6);
        this.add(this.pecturalFinR);

        const upperTailFinGeometry = this.createTailFinGeometry(tailFinLength, tailFinHeight, true);
        this.upperTailFin = new THREE.Mesh(upperTailFinGeometry, fishMaterial);
        this.upperTailFin.position.set(-(bodyLength*5)/6, 0, 0);
        this.add(this.upperTailFin);

        const lowerTailFinGeometry = this.createTailFinGeometry(tailFinLength, tailFinHeight, false);
        this.lowerTailFin = new THREE.Mesh(lowerTailFinGeometry, fishMaterial);
        this.lowerTailFin.position.set(-(bodyLength*5)/6, 0, 0);
        this.add(this.lowerTailFin);
    }


    createSkeleton() {
        const bones = [];
        // Bone 0: Head 
        const headBone = new THREE.Bone();
        headBone.position.set(this.bodyLength / 6, 0, 0);
        bones.push(headBone);

        // Bone 1: Middle 
        const middleBone = new THREE.Bone();
        middleBone.position.set(-this.bodyLength / 3, 0, 0);
        bones.push(middleBone);

        // Bone 2: Tail 
        const tailBone = new THREE.Bone();
        tailBone.position.set(-this.bodyLength / 2, 0, 0);
        bones.push(tailBone);

        headBone.add(middleBone);
        middleBone.add(tailBone);

        const skeleton = new THREE.Skeleton(bones);
        
        return skeleton;
    }

    createBodyGeometry(length, height, width) {
        const geometry = new THREE.BufferGeometry();
        
        // Vértices do corpo (mantendo a mesma estrutura, mas com mais pontos para melhor deformação)
        const vertices = new Float32Array([
            length/6, 0, 0,                             // 0: nose
            
            0, height/2, 0,                             // 1: top
            0, 0, width/2,                              // 2: left
            0, -height/2, 0,                            // 3: bottom
            0, 0, -width/2,                             // 4: right
            
            -(length*5)/6, 0, 0,                        // 5: tail base
        ]);

        const indices = [
            // front faces
            0, 1, 2,    // top-left
            0, 2, 3,    // bottom-left
            0, 3, 4,    // bottom-right
            0, 4, 1,    // top-right
            
            // back faces
            1, 5, 2,    // top-left
            2, 5, 3,    // bottom-left
            3, 5, 4,    // bottom-right
            4, 5, 1,    // top-right
        ];

        const uvs = new Float32Array([
            1, 0.5,     // 0: nose
            0.5, 1,     // 1: top
            0.5, 0.5,   // 2: left
            0.5, 0,     // 3: bottom
            0.5, 0.5,   // 4: right
            0, 0.5,     // 5: tail
        ]);

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        // skin and weights
        const skinIndices = [];
        const skinWeights = [];
        
        const position = geometry.attributes.position;
        const vertexCount = position.count;
        const vertex = new THREE.Vector3();

        const headPos = length / 6;
        const middlePos = -length / 6;
        const tailPos = -(length * 5) / 6;

        for (let i = 0; i < vertexCount; i++) {
            vertex.fromBufferAttribute(position, i);
            const x = vertex.x;

            let bone0 = 0, bone1 = 0, bone2 = 0;
            let weight0 = 0, weight1 = 0, weight2 = 0;

            if (x >= middlePos) {
                const ratio = (x - middlePos) / (headPos - middlePos);
                bone0 = 0;  // head bone
                bone1 = 1;  // middle bone
                weight0 = ratio;
                weight1 = 1 - ratio;
            } else {
                const ratio = (x - tailPos) / (middlePos - tailPos);
                bone0 = 1;  // middle bone
                bone1 = 2;  // tail bone
                weight0 = ratio;
                weight1 = 1 - ratio;
            }

            // Cada vértice pode ter até 4 bones (usando 2 neste caso)
            skinIndices.push(bone0, bone1, bone2, 0);
            skinWeights.push(weight0, weight1, weight2, 0);
        }

        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

        return geometry;
    }

    createTailFinGeometry(tailFinLength, tailFinHeight, isUpper) {
        const geometry = new THREE.BufferGeometry();
        
        const yDirection = isUpper ? 1 : -1;
        
        const vertices = new Float32Array([
            0, 0, 0,                                              // 0: base 
            -tailFinLength * 0.5, 0, 0,                           // 1: mid point
            -tailFinLength, tailFinHeight * 0.5 * yDirection, 0,  // 2: tip
        ]);

        const indices = [
            0, 1, 2,  // front 
            0, 2, 1,  // back 
        ];

        const uvs = new Float32Array([
            1, 0.5,     // 0: base
            0.5, 0.5,   // 1: mid
            0, isUpper ? 1 : 0,  // 2: tip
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
            frontX, frontY, 0,              // 0: base front
            backX, backY, 0,                // 1: base back
            -size * 0.5, size, 0,           // 2: tip
        ]);

        const indices = [
            0, 1, 2,  // front 
            0, 2, 1,  // back 
        ];

        const uvs = new Float32Array([
            1, 0,       // 0: base front
            0, 0,       // 1: base back
            0.5, 1,     // 2: tip
        ]);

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
            frontX, frontY, 0,              // 0: base front
            backX, backY, 0,                // 1: base back
            -size * 0.5, size, 0,           // 2: tip
        ]);

        const indices = [
            0, 1, 2,  // front 
            0, 2, 1,  // back 
        ];

        const uvs = new Float32Array([
            0, 0.5,     // 0: base
            0.5, 0.3,   // 1: mid
            1, 0,       // 2: tip
        ]);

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
        const geometry = new THREE.BoxGeometry(bodyLength, bodyHeight, bodyWidth);
        const material = new THREE.MeshPhongMaterial({
            color: color,
            shininess: 70
        });
        return new THREE.Mesh(geometry, material);
    }
}

export { Fish };
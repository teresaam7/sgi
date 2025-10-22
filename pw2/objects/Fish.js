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
        //texturePath: 'textures/fish_clownfish.jpg',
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
       // texturePath: 'textures/fish_tang.jpg',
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
       // texturePath: 'textures/fish_swordfish.jpg',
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
       // texturePath: 'textures/fish_pufferfish.jpg',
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


        const bodyGeometry = this.createBodyGeometry(bodyLength, bodyHeight, bodyWidth);
        const body = new THREE.Mesh(bodyGeometry, fishMaterial);
        this.add(body);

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

    createBodyGeometry(length, height, width) {
        const geometry = new THREE.BufferGeometry();
        
        const vertices = new Float32Array([
            length/6, 0, 0,                             // 0: nose
            
            0, height/2, 0,                             // 1:top
            0, 0, width/2,                              //2:l
            0, -height/2, 0,                            // 3:bot
            0, 0, -width/2,                             // 4:r
            
            -(length*5)/6, 0, 0,                        // 5:but
        ]);

        const indices = [
            // front 
            0, 1, 2,    // top-l
            0, 2, 3,    // bot-l
            0, 3, 4,    // bot-r
            0, 4, 1,    // top-r
            
            // back 
            1, 5, 2,    // top-l
            2, 5, 3,    // bot-l
            3, 5, 4,    // bot-r
            4, 5, 1,    // top-r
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

        return geometry;
    }

    createTailFinGeometry(tailFinLength, tailFinHeight, isUpper) {
        const geometry = new THREE.BufferGeometry();
        
        const yDirection = isUpper ? 1 : -1;
        
        const vertices = new Float32Array([
            0, 0, 0,                                              // 0: base 
            -tailFinLength * 0.5, 0, 0,                           // 1: mid point
            -tailFinLength, tailFinHeight * 0.5 * yDirection, 0,  // 2:tip (up or down)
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
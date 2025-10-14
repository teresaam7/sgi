import * as THREE from 'three';

class Fish extends THREE.Object3D {
    constructor({ 
        bodyLength = 0.35,
        bodyHeight = 0.15,
        bodyWidth = 0.1,
        tailFinLength = 0.1,
        tailFinHeight = 0.15,
        finSize = 0.12,
        color = 0xff6600,
        texture = null 
    } = {}) {
        super();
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

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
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

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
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

        const normals = new Float32Array(vertices.length);
        this.computeNormals(vertices, indices, normals);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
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

    static createSimpleLOD(color = 0xff6600, bodyLength = this.bodyLength, bodyHeight = this.bodyHeight, bodyWidth = this.bodyWidth) {
        const geometry = new THREE.BoxGeometry(bodyLength, bodyHeight, bodyWidth);
        const material = new THREE.MeshPhongMaterial({
            color: color,
            shininess: 70
        });
        return new THREE.Mesh(geometry, material);
    }
}

export { Fish };
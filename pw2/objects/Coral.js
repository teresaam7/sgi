import * as THREE from 'three';

export const CoralSpecies = {
    STAGHORN: {
        name: 'Staghorn',
        rules: {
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
        },
        axiom: 'X',
        baseAngle: 30,
        variableAngle: 8,
        branchLength: 0.2,
        lengthFactor: 0.7,
        color: 0xD4AF37, //0xD4AF37
        texturePath: 'textures/corals/coral.jpg',
        textureRepeat: { x: 1, y: 1 },
        tags: ['staghorn']
    },

    FAN_LOWER: {
        name: 'Fan_lower',
        rules: {
            'X': [
                { prob: 0.45, rule: 'F[+X][-X]' },
                { prob: 0.35, rule: 'FF[++X][--X]' },
                { prob: 0.2, rule: 'FFF[+X][-X]' },
                { prob: 0.1, rule: 'F' }
            ],
            'F': [
                { prob: 0.7, rule: 'FF' },
                { prob: 0.3, rule: 'F' }
            ]
        },
        axiom: '[X][+X][++X][+++X][-X][--X][---X]',  
        baseAngle: 18,       
        variableAngle: 6,       
        branchLength: 0.2,     
        lengthFactor: 0.70,      
        color: 0xFF7F50,
        texturePath: 'textures/corals/coral.jpg',
        textureRepeat: { x: 1, y: 1 },
        tags: ['fan']
    },
   
    FAN: {
        name: 'Fan',
        rules: {
            'X': [
                { prob: 0.6, rule: 'F[+X][-X]' },    
                { prob: 0.3, rule: 'FF[++X][--X]' },   
                { prob: 0.1, rule: 'FFF' }             
            ],
            'F': [
                { prob: 1, rule: 'F' }
            ]
        },
        axiom: '++++X----X++X--X+++X---X+X-X',  
        baseAngle: 22,        
        variableAngle: 5,        
        branchLength: 0.14,      
        lengthFactor: 0.90,    
        color: 0xFF7900,
        texturePath: 'textures/corals/coral.jpg',
        textureRepeat: { x: 1, y: 1 },
        tags: ['fan']
    },
    
    BRAIN: {
        name: 'Brain',
        rules: {
            'X': [
                { prob: 0.2, rule: 'FF[&+X][&-X][^+X][^-X]' },
                { prob: 0.1, rule: 'FF[+X][-X]' },
                { prob: 0.5, rule: 'F[+X][-X]' },
                { prob: 0.1, rule: 'FF' },
                { prob: 0.2, rule: 'F' }
            ],
            'F': [
               
                { prob: 1, rule: 'F' }
            ]
        },
        axiom: '[X][+X][++X][+++X][-X][--X][---X][&X][&&X][&&&X][^X][^^X][^^^X]',
        baseAngle: 35,
        variableAngle: 25,
        branchLength: 0.25,
        lengthFactor: 0.65,
        color: 0xFF6B9D,
        texturePath: 'textures/corals/coral.jpg',
        textureRepeat: { x: 1, y: 1 },
        tags: ['brain', 'hemisphere']
    },

    RED_BUSHY: {
        name: 'Red_Bushy',
        rules: {
            'X': [
                { prob: 0.40, rule: 'F[&+X][&-X][^+X][^-X]' },  
                { prob: 0.30, rule: 'FF[+X][-X][&X][^X]' },    
                { prob: 0.20, rule: 'F[++X][--X][&&X][^^X]' }, 
                { prob: 0.10, rule: 'FFF[+X][-X]' }             
            ],
            'F': [
                { prob: 0.60, rule: 'FF' },                    
                { prob: 0.30, rule: 'FFF' },                    
                { prob: 0.10, rule: 'F[+F][-F]' }              
            ]
        },
        axiom: '[X][+X][++X][+++X][-X][--X][---X][&X][&&X][^X][^^X]',  
        baseAngle: 28,              
        variableAngle: 10,          
        // Reduced branch length and length factor so red bushy corals
        // are not excessively tall/long as requested.
        branchLength: 0.12,         
        lengthFactor: 0.65,         
        color: 0xFF0000,            
        texturePath: 'textures/corals/coral.jpg',
        textureRepeat: { x: 1, y: 1 },
        tags: ['red', 'bushy', 'robust']
    }
};


class Coral extends THREE.Object3D {
    constructor({ species = CoralSpecies.STAGHORN, iterations = 3, LString = null } = {}) {
        super();

        this.speciesName = species.name;
        this.tags = [...species.tags];
        this.texturePath = species.texturePath || null;
        this.textureRepeat = species.textureRepeat || { x: 2, y: 2 };

        this.iterations = iterations;
        this.rules = species.rules;
        this.axiom = species.axiom;
        this.baseAngle = species.baseAngle * THREE.MathUtils.DEG2RAD;
        this.variableAngle = species.variableAngle * THREE.MathUtils.DEG2RAD;
        this.branchLength = species.branchLength;
        this.lengthFactor = species.lengthFactor;
        this.color = species.color;

        this.mediumLString = null;
        this.LString = null;

        if (LString) {
            this.LString = LString;
        } else {
            this.LString = this.generateLSystemString();
        }

        this.materials = {};
        this.createMaterials();
        this.buildCoral();
        this.enableShadows();
    }

    createMaterials() {
        const materialConfig = {
            color: this.color,
            emissive: this.color,
            emissiveIntensity: 0.8,
            roughness: 0.6,
            metalness: 0.05
        };

        if (this.texturePath) {
            const textureLoader = new THREE.TextureLoader();
            
            // Load color texture
            const texture = textureLoader.load(this.texturePath);
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(this.textureRepeat.x, this.textureRepeat.y);
            materialConfig.map = texture;
            
            // Load bump map
            const bumpMap = textureLoader.load(this.texturePath);
            bumpMap.wrapS = THREE.RepeatWrapping;
            bumpMap.wrapT = THREE.RepeatWrapping;
            bumpMap.repeat.set(this.textureRepeat.x, this.textureRepeat.y);
            materialConfig.bumpMap = bumpMap;
            materialConfig.bumpScale = 0.3;
        }

        this.materials = {
            branch: new THREE.MeshStandardMaterial(materialConfig)
        };
    }
    

    chooseNextRule(options) {
        const total = options.reduce((sum, o) => sum + o.prob, 0);
        let randomValue = Math.random() * total;
        
        for (const opt of options) {
            randomValue -= opt.prob;
            if (randomValue <= 0)
                return opt.rule;
        }
        
        return options[options.length - 1].rule;
    }

    generateLSystemString() {
        let currentString = this.axiom;
        for (let i = 0; i < this.iterations; i++) {
            let nextString = '';
            for (const char of currentString) {
                if (this.rules[char]) {
                    nextString += this.chooseNextRule(this.rules[char]);
                } else {
                    nextString += char;
                }
            }
            currentString = nextString;

            if (i == (this.iterations - 2)) {
                this.mediumLString = currentString;
            }
        }
        return currentString;
    }


    createCylinderSegment(turtle, branchLength, radius, segments, vertices, indices, uvs, vertexIndex) {
        const startPosition = turtle.position.clone();
        const forward = new THREE.Vector3(0, 1, 0).applyQuaternion(turtle.quaternion).multiplyScalar(branchLength);
        const endPosition = startPosition.clone().add(forward);

        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(turtle.quaternion);
        const left = new THREE.Vector3(0, 0, 1).applyQuaternion(turtle.quaternion);

        const startVertices = [];
        const endVertices = [];

        // Create vertices
        for (let i = 0; i < segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const offset = right.clone().multiplyScalar(Math.cos(angle) * radius)
                                .add(left.clone().multiplyScalar(Math.sin(angle) * radius));

            const startVert = startPosition.clone().add(offset);
            const endVert = endPosition.clone().add(offset);

            vertices.push(startVert.x, startVert.y, startVert.z);
            uvs.push(i / segments, 0);
            startVertices.push(vertexIndex++);
            
            vertices.push(endVert.x, endVert.y, endVert.z);
            uvs.push(i / segments, 1);
            endVertices.push(vertexIndex++);
        }

        // Fill sides with triangles
        for (let i = 0; i < segments; i++) {
            const next = (i + 1) % segments;
            indices.push(
                startVertices[i],
                endVertices[i],
                startVertices[next]
            );
            indices.push(
                startVertices[next],
                endVertices[i],
                endVertices[next]
            );
        }

        // Top lid of cylinder
        vertices.push(endPosition.x, endPosition.y, endPosition.z);
        uvs.push(0.5, 0.5);
        const endCenterIndex = vertexIndex++;
        for (let i = 0; i < segments; i++) {
            const next = (i + 1) % segments;
            indices.push(
                endCenterIndex,
                endVertices[next],
                endVertices[i]
            );
        }

        return { endPosition, vertexIndex };
    }


    buildCoral() {
        // Turtle interpretation
        const stack = [];
        let turtle = {
            position: new THREE.Vector3(0, 0, 0),
            quaternion: new THREE.Quaternion(),
        };

        const vertices = [];
        const indices = [];
        const uvs = [];
        let vertexIndex = 0;
        let maxHeight = 0;

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);
        const q = new THREE.Quaternion();

        const randomAngle = (base) => base + (Math.random() * 2 - 1) * this.variableAngle;

        const radius = 0.04;
        const segments = 4;

        let currentString = this.LString;
        for (const char of currentString) {
            switch (char) {
                case 'F': {
                    const { endPosition, vertexIndex: newVertexIndex } = this.createCylinderSegment(
                            turtle, this.branchLength, radius, segments, vertices, indices, uvs, vertexIndex);
                    maxHeight = Math.max(maxHeight, endPosition.y);
                    vertexIndex = newVertexIndex;
                    turtle.position.copy(endPosition);
                    break;
                }
                case '+':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, randomAngle(this.baseAngle)));
                    break;
                case '-':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, -randomAngle(this.baseAngle)));
                    break;
                case '&':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, randomAngle(this.baseAngle)));
                    break;
                case '^':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, -randomAngle(this.baseAngle)));
                    break;
                case '[':
                    stack.push({
                        position: turtle.position.clone(),
                        quaternion: turtle.quaternion.clone(),
                        length: this.branchLength
                    });
                    this.branchLength *= this.lengthFactor;
                    break;
                case ']': {
                    const state = stack.pop();
                    if (!state) break;
                    turtle.position = state.position;
                    turtle.quaternion = state.quaternion;
                    this.branchLength = state.length;
                    break;
                }
                default:
                    break;
            }
        }

        this.actualHeight = maxHeight * 0.5;

        // Create the geomatry for the branches
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); 
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        this.originalPositions = new Float32Array(vertices);
        this.vertexHeights = new Float32Array(vertexIndex);
        for (let i = 0; i < vertexIndex; i++) {
            this.vertexHeights[i] = vertices[i * 3 + 1];   
        }

        const mesh = new THREE.Mesh(geometry, this.materials.branch);
        this.add(mesh);
        this.coralMesh = mesh;

        this.scale.setScalar(0.5);
    }


    static createMediumLOD(species, iterations, mediumLString) {
        const mediumCoral = new Coral({ species: species, iterations: iterations, LString: mediumLString });
        return mediumCoral;
    }

    static createSimpleLOD(height, color) {
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, height, 6);
        geometry.translate(0, height / 2, 0); 
        
        const material = new THREE.MeshStandardMaterial({color: color, emissive: color, 
                                    emissiveIntensity: 0.8, roughness: 0.6, metalness: 0.05});
        const cylinder = new THREE.Mesh(geometry, material);
        
        return cylinder;
    }


    update(time) {
        if (!this.coralMesh || !this.originalPositions) return;
        const positions = this.coralMesh.geometry.attributes.position.array;
        const waveSpeed = 1.2;
        const waveAmplitude = 0.03;
        const waveLength = 2.0;

        for (let i = 0; i < positions.length / 3; i++) {
            const idx = i * 3;
            const height = this.vertexHeights[i];
            
            const wave = Math.sin(time * waveSpeed + height * waveLength) * waveAmplitude * (1 + height);
            positions[idx] = this.originalPositions[idx] + wave;
            positions[idx + 2] = this.originalPositions[idx + 2] + wave * 0.3;
        }

        this.coralMesh.geometry.attributes.position.needsUpdate = true;
        this.coralMesh.geometry.computeVertexNormals();
    }


    enableShadows() {
        this.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
        });
    }
}

export { Coral };

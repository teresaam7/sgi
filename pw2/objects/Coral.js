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
        color: 0xD4AF37,
        tags: ['staghorn']
    },

    FAN_LOWER: {
    name: 'Fan_lower',
    rules: {
        'X': [
            { prob: 0.5, rule: 'F[+X][-X]' },
            { prob: 0.3, rule: 'FF[++X][--X]' },
            { prob: 0.15, rule: 'FFF[+X][-X]' },
            { prob: 0.05, rule: 'F' }
        ],
        'F': [
            { prob: 0.9, rule: 'FF' },
            { prob: 0.1, rule: 'F' }
        ]
    },
    axiom: '[X][+X][++X][+++X][-X][--X][---X]',  
    baseAngle: 18,       
    variableAngle: 6,       
    branchLength: 0.08,     
    lengthFactor: 0.70,      
    color: 0xFF7F50,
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
    tags: ['fan']
}

};


class Coral extends THREE.Object3D {
    constructor({ species = CoralSpecies.STAGHORN, iterations = 3 } = {}) {
        super();

        this.speciesName = species.name;
        this.tags = [...species.tags];

        this.iterations = iterations;
        this.rules = species.rules;
        this.axiom = species.axiom;
        this.baseAngle = species.baseAngle * THREE.MathUtils.DEG2RAD;
        this.variableAngle = species.variableAngle * THREE.MathUtils.DEG2RAD;
        this.branchLength = species.branchLength;
        this.lengthFactor = species.lengthFactor;
        this.color = species.color;

        this.materials = {};
        this.createMaterials();
        
        this.buildCoral();
    }

     createMaterials() {
        this.materials = {
            branch: new THREE.MeshStandardMaterial({color: this.color, emissive: this.color, emissiveIntensity: 0.8, roughness: 0.6, metalness: 0.05})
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


    buildCoral() {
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
        }

        // Turtle interpretation
        const stack = [];
        let turtle = {
            position: new THREE.Vector3(0, 0, 0),
            quaternion: new THREE.Quaternion(),
        };

        const branchMatrices = [];
        const coralMatrices = [];
        let maxHeight = 0; 

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);
        const q = new THREE.Quaternion();

        const randomAngle = (base) => base + (Math.random() * 2 - 1) * this.variableAngle;

        for (const char of currentString) {
            switch (char) {
                case 'F': {
                    const startPosition = turtle.position.clone();
                    const forward = new THREE.Vector3(0, 1, 0)
                        .applyQuaternion(turtle.quaternion)
                        .multiplyScalar(this.branchLength);
                    turtle.position.add(forward);

                    maxHeight = Math.max(maxHeight, turtle.position.y);

                    const instanceMatrix = new THREE.Matrix4();
                    const orientation = new THREE.Quaternion().setFromUnitVectors(axisY, forward.clone().normalize());
                    const scale = new THREE.Vector3(1, this.branchLength, 1);
                    instanceMatrix.compose(startPosition, orientation, scale);
                    branchMatrices.push(instanceMatrix);
                    break;
                }
                case 'A': {
                    // Create coral polyp
                    const coralMatrix = new THREE.Matrix4();
                    coralMatrix.compose(
                        turtle.position,
                        new THREE.Quaternion(),
                        new THREE.Vector3(1, 1, 1)
                    );
                    coralMatrices.push(coralMatrix);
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

        // Coral skeleton (branches)
        const branchGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
        branchGeo.translate(0, 0.5, 0);
        
        const branchMesh = new THREE.InstancedMesh(branchGeo, this.materials.branch, branchMatrices.length);
        branchMesh.name = "branches";
        for (let i = 0; i < branchMatrices.length; i++) {
            branchMesh.setMatrixAt(i, branchMatrices[i]);
        }
        this.add(branchMesh);

        // Coral polyps
        if (coralMatrices.length > 0) {
            const coralGeo = new THREE.IcosahedronGeometry(0.12, 1);
            const coralMesh = new THREE.InstancedMesh(coralGeo, this.materials.polyp, coralMatrices.length);
            coralMesh.name = "polyps";
            for (let i = 0; i < coralMatrices.length; i++) {
                coralMesh.setMatrixAt(i, coralMatrices[i]);
            }
            this.add(coralMesh);
        }

        this.scale.setScalar(0.5);
    }

    static createMediumLOD(species, iterations) {
        const mediumCoral = new Coral({
            species: species,
            iterations: iterations
        });
        
        return mediumCoral;
    }

    static createSimpleLOD(height, color) {
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, height, 6);
        geometry.translate(0, height / 2, 0); 
        
        const material = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color, 
            emissiveIntensity: 0.8, 
            roughness: 0.6, 
            metalness: 0.05
        });
        
        const cylinder = new THREE.Mesh(geometry, material);
        
        return cylinder;
    }

    update(time) {
        const waveAmplitude = 0.08;
        const waveFrequency = 0.6;
        const waveOffset = this.uuid.charCodeAt(0) * 0.1; 

        const swayX = Math.sin(time * waveFrequency + waveOffset) * waveAmplitude;
        const swayZ = Math.sin(time * waveFrequency * 0.7 + waveOffset + Math.PI / 3) * waveAmplitude * 0.6;
        
        this.rotation.x = swayX;
        this.rotation.z = swayZ;
        
        const bob = Math.sin(time * waveFrequency * 0.5 + waveOffset) * 0.01;
        this.position.y = bob;
    }
}

export { Coral };

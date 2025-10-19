import * as THREE from 'three';

class Coral extends THREE.Object3D {
    constructor({ iterations = 3, rules = {}, axiom = 'X', baseAngle = 30, variableAngle = 8, 
                                  branchLength = 0.25, lengthFactor = 0.7, color = 0xFF7F50 } = {}) {
        super();
        
        this.iterations = iterations;
        this.rules = rules;
        this.axiom = axiom;
        this.baseAngle = baseAngle * THREE.MathUtils.DEG2RAD;
        this.variableAngle = variableAngle * THREE.MathUtils.DEG2RAD;
        this.branchLength = branchLength;
        this.lengthFactor = lengthFactor;
        this.color = color;

        this.materials = {};
        this.createMaterials();
        
        this.buildCoral();
    }

     createMaterials() {
        this.materials = {
            branch: new THREE.MeshStandardMaterial({color: 0xD2691E, metalness: 0.05, roughness: 0.9}),
            polyp: new THREE.MeshStandardMaterial({color: this.color, metalness: 0, roughness: 0.7, 
                                                          emissive: 0xFFAAAA, emissiveIntensity: 0.3})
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
        // Expand L-System string with rules for organic coral growth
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

    static createSimpleLOD(height) {
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, height, 6);
        geometry.translate(0, height / 2, 0); 
        
        const material = new THREE.MeshStandardMaterial({
            color: 0xD2691E,
            metalness: 0.05,
            roughness: 0.9
        });
        
        const cylinder = new THREE.Mesh(geometry, material);
        
        return cylinder;
    }
}

export { Coral };

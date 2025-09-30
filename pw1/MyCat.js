import * as THREE from 'three';

/**
 * cat
 */
class MyCat extends THREE.Object3D {
   
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';

        this.catMaterial = new THREE.MeshPhongMaterial({
            color: "#c66300",
            emissive: "#000000",
            flatShading: true,
            map: this.catTexture
        });
        
        this.tailMaterial = new THREE.MeshPhongMaterial({
            color: "#c66300",
            emissive: "#000000",
            flatShading: true,
            map: this.tailTexture
        });
        this.brownMaterial = new THREE.MeshPhongMaterial({
            color: "#641502",
            emissive: "#000000",
            flatShading: true
        });


        this.loadTexture();


        this.buildCat();
    }

    loadTexture() {
            const textureLoader = new THREE.TextureLoader();
            this.catTexture = textureLoader.load(
                'textures/cat.png',
                (texture) => {
                    this.catTexture.wrapS = THREE.MirroredRepeatWrapping;
                    this.catTexture.wrapT = THREE.MirroredRepeatWrapping;
                    this.catTexture.repeat.set(1, 1);
                    this.catMaterial.map = this.catTexture;
                    this.catMaterial.needsUpdate = true;
                },
                undefined,
                (error) => {
                    console.warn('Cat texture not found, building cat with default material');
                    this.buildCat();
                }
            );
            this.tailTexture = textureLoader.load(
                'textures/tail.png',
                (texture) => {
                    this.tailTexture.wrapS = THREE.MirroredRepeatWrapping;
                    this.tailTexture.wrapT = THREE.MirroredRepeatWrapping;
                    this.tailTexture.repeat.set(1, 1);
                    this.tailMaterial.map = this.tailTexture;
                    this.tailMaterial.needsUpdate = true;
                },
                undefined,
                (error) => {
                    console.warn('Cat texture not found, building cat with default material');
                    this.buildCat();
                }
            );
            
        }

    buildBody() {
        const bodyPoints = [];
        for (let i = 0; i < 7; i++) {
            bodyPoints.push(new THREE.Vector2(Math.sin(i * 0.4) * 0.15 + 0.15, (i - 5) * 0.15));
        }

        const bodyGeometry = new THREE.LatheGeometry(bodyPoints, 8, 0, Math.PI * 2);       
        bodyGeometry.rotateX(Math.PI / 2);
        bodyGeometry.rotateY(Math.PI);
        const bodyMesh = new THREE.Mesh(bodyGeometry, this.catMaterial);
        bodyMesh.position.set(0, 0.3, 0); 
        this.add(bodyMesh);

        const backCapGeometry = new THREE.SphereGeometry(0.26, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        backCapGeometry.rotateX(-Math.PI / 2); 
        const backCapMesh = new THREE.Mesh(backCapGeometry, this.catMaterial);
        backCapMesh.position.set(0, 0.3, -0.1);
        this.add(backCapMesh);
    }

    buildHead() {
        // Head 
        const headGeometry = new THREE.SphereGeometry(0.3, 9, 9);
        const headMesh = new THREE.Mesh(headGeometry, this.catMaterial);
        headMesh.position.set(0, 0.4, 0.8);
        this.add(headMesh);

        // Ears (left) 
        const earGeometry = new THREE.ConeGeometry(0.1, 0.18, 3);
        const leftEarMesh = new THREE.Mesh(earGeometry, this.brownMaterial);
        //leftEarMesh.position.set(-0.19, 0.7, 0.8);
        leftEarMesh.position.set(0, 0.7, 0.6);
        leftEarMesh.rotation.x = -0.5;
        this.add(leftEarMesh);

        // Ears (right)
        const rightEarMesh = new THREE.Mesh(earGeometry, this.brownMaterial);
        //rightEarMesh.position.set(0.19, 0.7, 0.8);
        rightEarMesh.position.set(0, 0.7, 1);
        rightEarMesh.rotation.x = 0.5;
        this.add(rightEarMesh);
    }

    buildTail() {
        const tailCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.35, -0.3),
            new THREE.Vector3(0, 0.3, -0.5),
            new THREE.Vector3(0, 0.4, -0.7),
            new THREE.Vector3(0, 0.6, -0.8)
        ]);
        const tailGeometry = new THREE.TubeGeometry(tailCurve, 8, 0.06, 5, false);
        const tailMesh = new THREE.Mesh(tailGeometry, this.tailMaterial);
        this.add(tailMesh);


        const tailCapGeometry = new THREE.SphereGeometry(0.06, 5, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        const tailCapMesh = new THREE.Mesh(tailCapGeometry, this.tailMaterial);
        tailCapMesh.position.set(0, 0.6, -0.8);
        tailCapMesh.rotation.y = Math.PI;
        tailCapMesh.rotation.x = -Math.PI/6.65;
        this.add(tailCapMesh);
    }

    buildLegs() {
        //const legGeometry = new THREE.CylinderGeometry(0.06, 0.05, 0.3, 5);
        const legGeometry = new THREE.CylinderGeometry(0.06, 0.05, 0.5, 5);
        
        // Front left leg
        const frontLeftLeg = new THREE.Mesh(legGeometry, this.brownMaterial);
        //frontLeftLeg.position.set(-0.13, 0.05, 0.5);
        frontLeftLeg.position.set(-0.13, 0.1, 0.8);
        frontLeftLeg.rotation.x = Math.PI/2;
        frontLeftLeg.rotation.z = Math.PI/8;
        this.add(frontLeftLeg);

        // Front right leg
        const frontRightLeg = new THREE.Mesh(legGeometry, this.brownMaterial);
        //frontRightLeg.position.set(0.13, 0.05, 0.5);
        frontRightLeg.position.set(0.13, 0.1, 0.8);
        frontRightLeg.rotation.x = Math.PI/2;
        frontRightLeg.rotation.z = -Math.PI/8;
        this.add(frontRightLeg);

        // Back left leg
        const backLeftLeg = new THREE.Mesh(legGeometry, this.brownMaterial);
        //backLeftLeg.position.set(-0.13, 0.05, -0.1);
        backLeftLeg.position.set(-0.13, 0.1, -0.2);
        backLeftLeg.rotation.x = Math.PI/2;
        backLeftLeg.rotation.z = -Math.PI/8;
        this.add(backLeftLeg);

        // Back right leg
        const backRightLeg = new THREE.Mesh(legGeometry, this.brownMaterial);
        //backRightLeg.position.set(0.13, 0.05, -0.1);
        backRightLeg.position.set(0.13, 0.1, -0.2);
        backRightLeg.rotation.x = Math.PI/2;
        backRightLeg.rotation.z = Math.PI/8;
        this.add(backRightLeg);
    }


    buildCat() {

        this.buildBody();
        this.buildHead();
        this.buildTail();
        this.buildLegs();
    }
    }


MyCat.prototype.isGroup = true;

export { MyCat };
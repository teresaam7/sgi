import * as THREE from 'three';

class Fish extends THREE.Object3D {
    constructor({ size = 0.2, color = 0xff6600 } = {}) {
        super();

        // fish
        const points = [];
        points.push(new THREE.Vector2(0, 0));
        points.push(new THREE.Vector2(size * 0.5, size * 0.3));
        points.push(new THREE.Vector2(size * 0.6, size * 0.6));
        points.push(new THREE.Vector2(size * 0.2, size * 0.8));
        points.push(new THREE.Vector2(0, size * 0.8));

        const bodyGeometry = new THREE.LatheGeometry(points, 16);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: color, shininess: 70, flatShading: false
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.rotation.z = Math.PI * 0.5;
        this.add(body);

        // tail
        const tailShape = new THREE.Shape();
        tailShape.moveTo(0, 0);
        tailShape.quadraticCurveTo(size * 0.8, size * 0.4, 0, size * 0.8);
        tailShape.quadraticCurveTo(size * 0.2, size * 0.4, 0, 0);

        const extrudeSettings = {
            steps: 1,
            depth: size * 0.1,
            bevelEnabled: false
        };

        const tailGeometry = new THREE.ExtrudeGeometry(tailShape, extrudeSettings);
        const tailMaterial = new THREE.MeshPhongMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9
        });
        const tail = new THREE.Mesh(tailGeometry, tailMaterial);
        tail.position.set(-size * 1.2, -size * 0.4, -size * 0.05);
        
        tail.rotation.y = -Math.PI*2 ;
        this.add(tail);

        // Add eyes
        const eyeGeometry = new THREE.SphereGeometry(size * 0.1);
        const eyeMaterial = new THREE.MeshPhongMaterial({
            color: 0xffffff,
            shininess: 100
        });
        
        const pupilGeometry = new THREE.SphereGeometry(size * 0.07);
        const pupilMaterial = new THREE.MeshPhongMaterial({
            color: 0x000000
        });

        // Left eye
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        leftEye.position.set(-size * 0.3, size * 0.1, size * 0.4);
        leftPupil.position.set(-size * 0.25, size * 0.1, size * 0.4);

        // Right eye
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        rightEye.position.set(-size * 0.3, size * 0.1, -size * 0.4);
        rightPupil.position.set(-size * 0.25, size * 0.1, -size * 0.4); 

        this.add(leftEye);
        this.add(leftPupil);
        this.add(rightEye);
        this.add(rightPupil);
    }
}

export { Fish };
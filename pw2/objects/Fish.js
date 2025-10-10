import * as THREE from 'three';

class Fish extends THREE.Object3D {
    constructor({ size = 0.2, color = 0xff6600 } = {}) {
        super();

        // Cfish
        const points = [];
        points.push(new THREE.Vector2(0, 0));
        points.push(new THREE.Vector2(size * 0.5, size * 0.3));
        points.push(new THREE.Vector2(size * 0.7, size * 0.5));
        points.push(new THREE.Vector2(size * 0.3, size * 0.7));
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
    }
}

export { Fish };
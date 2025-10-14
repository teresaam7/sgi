import * as THREE from 'three';

class Fish extends THREE.Object3D {
    constructor({ size = 0.2, color = 0xff6600 } = {}) {
        super();

        const bodyGeometry = new THREE.BoxGeometry(size, size, size);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: color,
            shininess: 70
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.add(body);

    }
}

export { Fish };
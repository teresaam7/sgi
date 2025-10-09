import * as THREE from 'three';

class Bubble extends THREE.Object3D {
    constructor({ radius = 0.06, color = 0x88ccff, opacity = 0.4 } = {}) {
        super();
        const geom = new THREE.SphereGeometry(radius, 16, 16);
        const mat = new THREE.MeshPhongMaterial({
            color,
            transparent: true,
            opacity,
            emissive: 0x000000,
            specular: 0xffffff,
            shininess: 100,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        this.add(mesh);
    }
}

export { Bubble };
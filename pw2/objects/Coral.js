import * as THREE from 'three';

class Coral extends THREE.Object3D {
    constructor({ height = 0.8, radiusTop = 0.08, radiusBottom = 0.18, radialSegments = 12, color = 0xff7f50 } = {}) {
        super();
        const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
        const mat = new THREE.MeshPhongMaterial({
            color,
            specular: 0x333333,
            shininess: 30,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.y = height / 2;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.add(mesh);
    }
}

export { Coral };
import * as THREE from 'three';

class TerrainSegment extends THREE.Object3D {
    constructor({ width = 2, depth = 2, color = 0x406040 } = {}) {
        super();
        const geom = new THREE.PlaneGeometry(width, depth);
        const mat = new THREE.MeshPhongMaterial({
            color,
            specular: 0x111111,
            shininess: 10,
            side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;
        this.add(mesh);
    }
}

export { TerrainSegment };
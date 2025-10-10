import * as THREE from 'three';

class TerrainSegment extends THREE.Object3D {
    constructor({ width = 2, depth = 2, color = 0x406040 } = {}) {
    super();
    
    const geom = new THREE.PlaneGeometry(width, depth, 40, 40);
    const pos = geom.attributes.position;
    
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const h = Math.sin(x * 2) * 0.08 + Math.cos(y * 3) * 0.05 + (Math.random() - 0.5) * 0.03;
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.95, metalness: 0,
    });
    
    const mesh = new THREE.Mesh(geom, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.add(mesh);
  }
}

export { TerrainSegment };
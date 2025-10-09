import * as THREE from 'three';

class Rock extends THREE.Object3D {
  constructor() {
    super();
    
    const geometry = new THREE.DodecahedronGeometry(1, 1);
    
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) * (0.9 + Math.random() * 0.2),
        pos.getY(i) * (0.9 + Math.random() * 0.2),
        pos.getZ(i) * (0.9 + Math.random() * 0.2)
      );
    }
    geometry.computeVertexNormals();
    
    const material = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.9, flatShading: true });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.add(this.mesh);
  }
}

export { Rock };
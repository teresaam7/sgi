import * as THREE from 'three';

class Rock extends THREE.Object3D {
  constructor() {
    super();
    
    const geometry = new THREE.DodecahedronGeometry(0.1, 1);
    const material = new THREE.MeshStandardMaterial({
      color: 0x606060, roughness: 0.95, flatShading: true
    });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.add(this.mesh);
  }
}

export { Rock };
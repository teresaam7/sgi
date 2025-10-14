import * as THREE from 'three';

class Coral extends THREE.Object3D {
  constructor({ height = 1.3, color = 0xff7f50 } = {}) {
    super();

    const geometry = new THREE.CylinderGeometry(0.08, 0.08, height, 32);
    const material = new THREE.MeshStandardMaterial({ 
      color: color, 
      roughness: 0.9, 
      metalness: 0.05 
    });

    const cylinder = new THREE.Mesh(geometry, material);
    cylinder.castShadow = true;
    cylinder.receiveShadow = true;

    cylinder.position.y = height / 2;

    this.add(cylinder);
  }
}

export { Coral };
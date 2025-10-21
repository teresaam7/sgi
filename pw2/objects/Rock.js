import * as THREE from 'three';

class Rock extends THREE.Object3D {
  constructor({ size = 0.5, color = 0x6a6a6a } = {}) {
    super();
    
    const geometry = new THREE.DodecahedronGeometry(size, 1);
    
    const textureLoader = new THREE.TextureLoader();
    const rockTexture = textureLoader.load('textures/rock.jpg');
    rockTexture.wrapS = THREE.RepeatWrapping;
    rockTexture.wrapT = THREE.RepeatWrapping;
    
    const material = new THREE.MeshStandardMaterial({
      map: rockTexture,
      color: color,
      roughness: 0.95, 
      flatShading: true
    });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.add(this.mesh);
    
    this.size = size;
  }
  
  getHeight() {
    return this.size;
  }
}

export { Rock };
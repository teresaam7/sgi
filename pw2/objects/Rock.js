import * as THREE from 'three';

class Rock extends THREE.Object3D {
  constructor({ size = 0.5, color = 0x6a6a6a } = {}) {
    super();
    
    const geometry = new THREE.DodecahedronGeometry(size, 1);
    
    const textureLoader = new THREE.TextureLoader();
    const rockTexture = textureLoader.load('textures/rocks/rock.jpg');
    rockTexture.wrapS = THREE.RepeatWrapping;
    rockTexture.wrapT = THREE.RepeatWrapping;

    const bumpMap = textureLoader.load('textures/rocks/rock_bump_map.jpg', (texture) => {
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = 16;
    });
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(0.5, 0.5);
    bumpMap.offset.set(Math.random(), Math.random());
    
    const material = new THREE.MeshStandardMaterial({
      map: rockTexture,
      bumpMap: bumpMap,
      bumpScale: 0.2,
      color: color,
      roughness: 0.95, 
      flatShading: true
    });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.add(this.mesh);
    
    this.size = size;
  }
  
  getHeight() {
    return this.size;
  }

  static createSimpleLOD(size = 0.5, color = 0x222222) {
    const group = new THREE.Group();
    
    const textureLoader = new THREE.TextureLoader();
    const rockTexture = textureLoader.load('textures/rocks/rock.jpg');
    rockTexture.wrapS = THREE.RepeatWrapping;
    rockTexture.wrapT = THREE.RepeatWrapping;
    
    const geometry = new THREE.CircleGeometry(size, 16);
    const material = new THREE.MeshBasicMaterial({
        map: rockTexture,
        color: 0x2a2a2a,
        side: THREE.DoubleSide
    });
    
    const circle = new THREE.Mesh(geometry, material);
    group.add(circle);
    
    return group;
}
}

export { Rock };
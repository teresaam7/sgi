import * as THREE from 'three';

class TerrainSegment extends THREE.Object3D {
    constructor({ width = 2, depth = 2, color = 0x406040 } = {}) {
    super();
    
    const geom = new THREE.PlaneGeometry(width, depth, 40, 40);
    const pos = geom.attributes.position;
    
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      
      // Sand wave pattern
      const wave = Math.sin(x * 4) * 0.02 + Math.sin(y * 5) * 0.015 + Math.cos(x * 3 + y * 2) * 0.01;
      
      const xNorm = x / (width / 2);  
      const yNorm = y / (depth / 2);  

      const hill1 = Math.exp(-((xNorm - 0.3) * (xNorm - 0.3) + (yNorm - 0.2) * (yNorm - 0.2)) * 3) * 0.35;
      const hill2 = Math.exp(-((xNorm + 0.4) * (xNorm + 0.4) + (yNorm + 0.3) * (yNorm + 0.3)) * 4) * 0.25;
      const hill3 = Math.exp(-((xNorm) * (xNorm) + (yNorm - 0.5) * (yNorm - 0.5)) * 2.5) * 0.3;

      const hill = (hill1 + hill2 + hill3) - 0.15;  


      const h = wave + hill + (Math.random() - 0.5) * 0.02;
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    
    const textureLoader = new THREE.TextureLoader();
    const sandTexture = textureLoader.load('textures/sand.jpg');
    sandTexture.wrapS = THREE.RepeatWrapping;
    sandTexture.wrapT = THREE.RepeatWrapping;
    sandTexture.repeat.set(width * 2, depth * 2);
    
    const mat = new THREE.MeshStandardMaterial({
      map: sandTexture,
      roughness: 0.95, 
      metalness: 0,
    });
    
    const mesh = new THREE.Mesh(geom, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.add(mesh);
  }
}

export { TerrainSegment };
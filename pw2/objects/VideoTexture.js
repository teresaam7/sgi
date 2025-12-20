import * as THREE from 'three';

class VideoTexture {
  constructor({ videoPath = 'textures/ocean_video.mp4', autoplay = true, loop = true } = {}) {
    // Create video
    this.video = document.createElement('video');
    this.video.src = videoPath;
    this.video.loop = loop;
    this.video.muted = true;
    this.video.crossOrigin = 'anonymous';
    
    this.texture = new THREE.VideoTexture(this.video);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.format = THREE.RGBAFormat;
    
    if (autoplay) {
      this.play();
    }
  }
  
  play() {
    const playPromise = this.video.play();
    if (playPromise !== undefined) {
      playPromise.catch(error => {
        console.log('Autoplay prevented. Video will start on user interaction.');
        document.addEventListener('click', () => this.video.play(), { once: true });
      });
    }
  }
  
  pause() {
    this.video.pause();
  }

  getTexture() {
    return this.texture;
  }
  
  dispose() {
    this.video.pause();
    this.video.src = '';
    this.texture.dispose();
  }
}


class UnderwaterVideoSphere extends THREE.Object3D {
  constructor({ radius = 15, videoPath = 'textures/ocean_underwater.mp4', opacity = 0.95, 
                                                blendWithColor = true, tintColor = 0x001a33} = {}) {
    super();
    
    this.videoTexture = new VideoTexture({ videoPath });

    const hemisphereGeometry = new THREE.SphereGeometry(radius, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  
    const materialConfig = {
      side: THREE.BackSide,
      transparent: true,
      opacity: opacity
    };
    
    if (blendWithColor) {
      materialConfig.map = this.videoTexture.getTexture();
      materialConfig.color = new THREE.Color(tintColor);
      materialConfig.combine = THREE.MultiplyOperation;
    } else {
      materialConfig.map = this.videoTexture.getTexture();
    }
    
    const sphereMaterial = new THREE.MeshBasicMaterial(materialConfig);
    this.mesh = new THREE.Mesh(hemisphereGeometry, sphereMaterial);
    this.add(this.mesh);
    
    this.radius = radius;
  }
  
  play() {
    this.videoTexture.play();
  }
  
  pause() {
    this.videoTexture.pause();
  }
  
  dispose() {
    this.videoTexture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}


class WindowVideoCircle extends THREE.Object3D {
  constructor({ radius = 1.5, videoPath = 'textures/videos/window_party.mp4',  
                                blendWithColor = false, tintColor = 0x001a33} = {}) {
    super();
    this.videoTexture = new VideoTexture({ videoPath });

    const windowGeometry = new THREE.CircleGeometry(radius, 32);
    const materialConfig = {side: THREE.FrontSide};
    
    if (blendWithColor) {
      materialConfig.map = this.videoTexture.getTexture();
      materialConfig.color = new THREE.Color(tintColor);
      materialConfig.combine = THREE.MultiplyOperation;
      materialConfig.emissive = new THREE.Color(tintColor);
      materialConfig.emissiveIntensity = 0.6;
    } else {
      materialConfig.map = this.videoTexture.getTexture();
    }
    
    const sphereMaterial = new THREE.MeshBasicMaterial(materialConfig);
    this.mesh = new THREE.Mesh(windowGeometry, sphereMaterial);
    this.add(this.mesh);
    
    this.radius = radius;
  }
  
  play() {
    this.videoTexture.play();
  }
  
  pause() {
    this.videoTexture.pause();
  }
  
  dispose() {
    this.videoTexture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}


export { VideoTexture, UnderwaterVideoSphere, WindowVideoCircle };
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
  
  dispose() {
    this.video.pause();
    this.video.src = '';
    this.texture.dispose();
  }
}



export { VideoTexture, UnderwaterVideoSphere, VideoPlane };
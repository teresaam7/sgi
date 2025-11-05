import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AvoidanceBehavior } from './AvoidanceBehavior.js';

class Axolotl extends THREE.Object3D {
    constructor({
        scale = 0.5,
        position = new THREE.Vector3(0, 0, 0),
        fearSubmarine = true
    } = {}) {
        super();
        
        this.modelLoaded = false;
        this.mixer = null;
        this.fearSubmarine = fearSubmarine;
        
        const loader = new GLTFLoader();
        loader.load(
            './objects/blender/axolotl.glb',
            (gltf) => {
                console.log('Axolotl loaded successfully!');
                
                gltf.scene.scale.set(scale, scale, scale);
                gltf.scene.rotation.y = Math.PI / 2;
                
                this.add(gltf.scene);
                this.modelLoaded = true;
                
                if (gltf.animations && gltf.animations.length > 0) {
                    this.mixer = new THREE.AnimationMixer(gltf.scene);
                    gltf.animations.forEach(clip => {
                        const action = this.mixer.clipAction(clip);
                        action.timeScale = 2.0;
                        action.play();
                    });
                }
                
                console.log('Axolotl stats:', {
                    meshes: this.countMeshes(gltf.scene),
                    triangles: this.countTriangles(gltf.scene)
                });
            },
            (progress) => {
                const percent = (progress.loaded / progress.total * 100).toFixed(0);
                console.log(`Loading axolotl: ${percent}%`);
            },
            (error) => {
                console.error('Error loading axolotl:', error);
            }
        );
        
        this.position.copy(position);
    }
    
    countMeshes(object) {
        let count = 0;
        object.traverse(child => {
            if (child.isMesh) count++;
        });
        return count;
    }
    
    countTriangles(object) {
        let count = 0;
        object.traverse(child => {
            if (child.isMesh) {
                const geometry = child.geometry;
                if (geometry.index) {
                    count += geometry.index.count / 3;
                } else {
                    count += geometry.attributes.position.count / 3;
                }
            }
        });
        return Math.round(count);
    }
    
    update(deltaTime) {
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }
    }
}

export { Axolotl };
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AvoidanceBehavior } from './AvoidanceBehavior.js';

class Axolotl extends THREE.Object3D {
    constructor({
        scale = 0.5,
        position = new THREE.Vector3(0, 0, 0),
    } = {}) {
        super();
        
        this.modelLoaded = false;
        this.mixer = null;
        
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

    animate(deltaTime) {
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }
    }

    static createSimpleLOD(scale = 0.5) {
        const group = new THREE.Group();
        
        const material = new THREE.MeshPhongMaterial({
            color: 0xffb3d9,
            shininess: 30,
            side: THREE.DoubleSide
        });
        
        const gillMaterial = new THREE.MeshPhongMaterial({
            color: 0xff99cc,
            side: THREE.DoubleSide
        });
        
        // HEAD - Circle
        const headGeometry = new THREE.CircleGeometry(0.5, 16);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.x = 0.4;
        group.add(head);
        
        // BODY - Rectangle 
        const bodyGeometry = new THREE.PlaneGeometry(1.2, 0.5);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.x = -0.4;
        group.add(body);
        
        // TAIL - Triangle 
        const tailGeometry = new THREE.BufferGeometry();
        const tailVertices = new Float32Array([
            -1.0, 0.25, 0,       
            -1.0, -0.25, 0,    
            -2.0, 0, 0,        
        ]);
        tailGeometry.setAttribute('position', new THREE.BufferAttribute(tailVertices, 3));
        tailGeometry.setIndex([0, 1, 2]);
        tailGeometry.computeVertexNormals();
        const tail = new THREE.Mesh(tailGeometry, material);
        group.add(tail);
    
        group.scale.set(scale, scale, scale);
        
        return group;
    }
    
    update(deltaTime) {
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }
    }
}

export { Axolotl };
import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { UnderwaterWorld } from './objects/UnderwaterWorld.js';
import { Submarine } from './objects/Submarine.js';

class MyContents  {
    constructor(app) {
        this.app = app
        this.axis = null
        this.wireframe = false

        this.diffusePlaneColor = "#FFFFFF"
        this.specularPlaneColor = "#777777"
        this.planeShininess = 30
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })
        
        this.world = null
        this.submarine = null;
        this.underwaterSphere = null;
        
        this.clock = new THREE.Clock();
    }

    init() {
        if (this.axis === null) {
            this.axis = new MyAxis(this)
            this.app.scene.add(this.axis)
        }

        const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        pointLight.position.set( 0, 20, 0 );
        this.app.scene.add( pointLight );

        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        const ambientLight = new THREE.AmbientLight( 0xffffff, 0.5 );   //0x555555
        this.app.scene.add( ambientLight );

        const sphereGeometry = new THREE.SphereGeometry(15, 32, 32);
        const sphereMaterial = new THREE.MeshBasicMaterial({
            color: 0x001a33,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0.95
        });
        this.underwaterSphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        this.app.scene.add(this.underwaterSphere);

        this.app.scene.fog = new THREE.Fog(0x003d5c, 10, 25);
        
        let plane = new THREE.PlaneGeometry( 10, 10, 40, 40 );

        const pos = plane.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            
            const wave = Math.sin(x * 4) * 0.02 + Math.sin(y * 5) * 0.015 + Math.cos(x * 3 + y * 2) * 0.01;
            
            pos.setZ(i, wave + (Math.random() - 0.5) * 0.01);
        }
        plane.computeVertexNormals();

        const textureLoader = new THREE.TextureLoader();
        const sandTexture = textureLoader.load('textures/sand.jpg');
        sandTexture.wrapS = THREE.RepeatWrapping;
        sandTexture.wrapT = THREE.RepeatWrapping;
        sandTexture.repeat.set(5, 5);

        this.planeMaterial = new THREE.MeshPhongMaterial({ 
            map: sandTexture,
            color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, 
            emissive: "#000000", 
            shininess: this.planeShininess 
        });

        this.planeMesh = new THREE.Mesh( plane, this.planeMaterial );
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = -0;
        this.app.scene.add( this.planeMesh );

        
        if (!this.world) {
            this.world = new UnderwaterWorld({
                terrainCount: 6,
                rockCount: 12,
                coralCount: 10,
                fishCount: 14,
                bubbleCount: 30,
                spread: 8,
                // fish school 
                enableFishSchool: true, 
                schoolSize: 20,
                schoolCenter: new THREE.Vector3(3, 2, -3),
                schoolRadius: 3
            })
            this.app.scene.add(this.world)
        }
        
        this.submarine = new Submarine(this.app.cameras['Submarine View']);
        this.app.scene.add(this.submarine);

        
    }

    updateWireframe(value) {
        this.wireframe = value
        this.planeMaterial.wireframe = this.wireframe
        if (this.world) {
            this.world.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.wireframe = this.wireframe
                }
            })
        }
        if (this.submarine) {
            this.submarine.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.wireframe = this.wireframe
                }
            })
        }
    }
    
    updateDiffusePlaneColor(value) {
        this.diffusePlaneColor = value
        this.planeMaterial.color.set(this.diffusePlaneColor)
    }

    updateSpecularPlaneColor(value) {
        this.specularPlaneColor = value
        this.planeMaterial.specular.set(this.specularPlaneColor)
    }

    updatePlaneShininess(value) {
        this.planeShininess = value
        this.planeMaterial.shininess = this.planeShininess
    }

    updateFlockingParam(param, value) {
        if (this.world && this.world.fishSchools) {
            this.world.fishSchools.forEach(school => {
                school.updateFlockingParam(param, value);
            });
        }
    }

    update() {
        const deltaTime = this.clock.getDelta();
        const time = performance.now() * 0.001;
        const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
        
        if (this.lightRay1) {
            this.lightRay1.material.opacity = 0.03 + Math.sin(time * 0.5) * 0.02;
            this.lightRay1.rotation.z = Math.sin(time * 0.3) * 0.1;
        }
        if (this.lightRay2) {
            this.lightRay2.material.opacity = 0.04 + Math.cos(time * 0.4) * 0.02;
            this.lightRay2.rotation.z = Math.cos(time * 0.25) * 0.1;
        }
        
        if (this.world && this.world.updateFishAnimations) {
            this.world.updateFishAnimations(deltaTime);
        }
        
        // Update LOD
        if (this.world && this.world.fishGroup && this.app.activeCamera) {
            const camera = this.app.activeCamera.camera ?? this.app.activeCamera;
            
            this.world.fishGroup.children.forEach(lod => {
                if (lod.isLOD) {
                    lod.update(camera);
                    
                    lod.levels.forEach(level => {
                        if (level.object && level.object.animate) {
                            level.object.animate(deltaTime);
                        }
                    });
                }
            });
        }
        
        if (this.world) {
            this.world.traverse((child) => {
                if (child.animate && typeof child.animate === 'function' && !child.isLOD) {
                    child.animate(deltaTime);
                }
            });
    
            if (this.world) {
                this.world.update(time, camera);
            }
        }

        if (this.app.activeCameraName == 'Submarine View' && this.submarine) {
            this.submarine.update();
        }

        if (this.world && this.submarine) {
            if (this.app.activeCameraName === 'Submarine View' && this.submarine.isMoving()) {
                this.world.setDangerousEntities([this.submarine]);
            } else {
                this.world.setDangerousEntities([]);
            }
        }
    }
}

export { MyContents };
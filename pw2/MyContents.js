import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { UnderwaterWorld } from './objects/UnderwaterWorld.js';

/**
 *  This class contains the contents of out application
 */
class MyContents  {

    /**
       constructs the object
       @param {MyApp} app The application object
    */ 
    constructor(app) {
        this.app = app
        this.axis = null
        this.wireframe = false

        // plane related attributes
        this.diffusePlaneColor = "#FFFFFF"
        this.specularPlaneColor = "#777777"
        this.planeShininess = 30
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })
        // Add world root
        this.world = null
    }

    /**
     * initializes the contents
     */
    init() {
       
        // create once 
        if (this.axis === null) {
            // create and attach the axis to the scene
            this.axis = new MyAxis(this)
            this.app.scene.add(this.axis)
        }

        // add a point light on top of the model
        const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        pointLight.position.set( 0, 20, 0 );
        this.app.scene.add( pointLight );

        // add a point light helper for the previous point light
        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        // add an ambient light
        const ambientLight = new THREE.AmbientLight( 0x555555 );
        this.app.scene.add( ambientLight );
        
        // Create a Plane Mesh with basic material
        
        let plane = new THREE.PlaneGeometry( 10, 10, 40, 40 );

        //wave plane
        const pos = plane.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            
            const wave = Math.sin(x * 4) * 0.02 + Math.sin(y * 5) * 0.015 + Math.cos(x * 3 + y * 2) * 0.01;
            
            pos.setZ(i, wave + (Math.random() - 0.5) * 0.01);
        }
        plane.computeVertexNormals();

        // Load sand texture
        const textureLoader = new THREE.TextureLoader();
        const sandTexture = textureLoader.load('textures/sand.jpg');
        sandTexture.wrapS = THREE.RepeatWrapping;
        sandTexture.wrapT = THREE.RepeatWrapping;
        sandTexture.repeat.set(5, 5);

        // Update plane material to use texture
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

        // underwater world (scene graph)
        if (!this.world) {
            this.world = new UnderwaterWorld({
                terrainCount: 6,
                rockCount: 12,
                coralCount: 10,
                fishCount: 14,
                bubbleCount: 30,
                spread: 8,
            })
            this.app.scene.add(this.world)
        }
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
    }
    
    
    /**
     * updates the diffuse plane color and the material
     * @param {THREE.Color} value 
     */
    updateDiffusePlaneColor(value) {
        this.diffusePlaneColor = value
        this.planeMaterial.color.set(this.diffusePlaneColor)
    }
    /**
     * updates the specular plane color and the material
     * @param {THREE.Color} value 
     */
    updateSpecularPlaneColor(value) {
        this.specularPlaneColor = value
        this.planeMaterial.specular.set(this.specularPlaneColor)
    }
    /**
     * updates the plane shininess and the material
     * @param {number} value 
     */
    updatePlaneShininess(value) {
        this.planeShininess = value
        this.planeMaterial.shininess = this.planeShininess
    }
    

    /**
     * updates the contents
     * this method is called from the render method of the app
     * 
     */
    update() {
        // update LOD 
        if (this.world && this.world.fishGroup && this.app.activeCamera) {
            const camera = this.app.activeCamera.camera ?? this.app.activeCamera;
            
            this.world.fishGroup.children.forEach(lod => {
                if (lod.isLOD) {
                    lod.update(camera);
                }
            });
        }

        const time = performance.now() * 0.001; 
    
        if (this.world) {
            this.world.update(time);
        }
    }

}

export { MyContents };
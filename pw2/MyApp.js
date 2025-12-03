import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MyContents } from './MyContents.js';
import { MyGuiInterface } from './MyGuiInterface.js';
import Stats from 'three/addons/libs/stats.module.js'
import { MoveCamera } from './MoveCamera.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * This class contains the application object
 */
class MyApp  {
    /**
     * the constructor
     */
    constructor() {
        this.scene = null
        this.stats = null

        // camera related attributes
        this.activeCamera = null
        this.activeCameraName = null
        this.lastCameraName = null
        this.cameras = []
        this.viewingBoxSize = 20

        // other attributes
        this.renderer = null
        this.controls = null
        this.gui = null
        this.axis = null
        this.contents == null
        
        // Post-processing
        this.composer = null
        this.bokehPass = null
        this.outputPass = null
        this.usePostProcessing = false
    }
    /**
     * initializes the application
     */
    init() { 
        // Create an empty scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color( 0x101010 );

        this.stats = new Stats()
        this.stats.showPanel(1) // 0: fps, 1: ms, 2: mb, 3+: custom
        document.body.appendChild(this.stats.dom)

        // Create a renderer with Antialiasing
        this.renderer = new THREE.WebGLRenderer({antialias:true});
        this.renderer.setPixelRatio( window.devicePixelRatio );
        this.renderer.setClearColor("#000000");

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Configure renderer size
        this.renderer.setSize( window.innerWidth, window.innerHeight );

        this.initCameras();
        this.setActiveCamera('Free Fly');
        
        this.initPostProcessing();

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild( this.renderer.domElement );

        // manage window resizes
        window.addEventListener('resize', this.onResize.bind(this));
    }

    /**
     * initializes all the cameras
     */
    initCameras() {
        const aspect = window.innerWidth / window.innerHeight;

        const baseCam = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        baseCam.position.set(0, 1.5, 3);
        this.cameras['Free Fly'] = new MoveCamera(baseCam, this.renderer.domElement);

        const swimCam = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        swimCam.rotation.order = 'YXZ';
        this.cameras['Submarine View'] = swimCam;

        const aquariumCam = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
        aquariumCam.position.set(0, 3, 10);
        aquariumCam.lookAt(0, 1.5, 0);
        this.cameras['Fixed Aquarium View'] = aquariumCam;


        // Orthographic cameras
        const left = -this.viewingBoxSize / 2 * aspect
        const right = this.viewingBoxSize /2 * aspect 
        const top = this.viewingBoxSize / 2 
        const bottom = -this.viewingBoxSize / 2
        const near = -this.viewingBoxSize /2
        const far =  this.viewingBoxSize
        const R = this.viewingBoxSize / 2;

        const orthoLeft = new THREE.OrthographicCamera(left, right, top, bottom, near, far);
        orthoLeft.up = new THREE.Vector3(0, 1, 0);
        orthoLeft.position.set(-R / 2 + 2, R / 2 + 1, 0);
        orthoLeft.lookAt(new THREE.Vector3(0, R / 2, 0));
        this.cameras['Left Aquarium View'] = orthoLeft;

        const orthoRight = new THREE.OrthographicCamera(left, right, top, bottom, near, far);
        orthoRight.up = new THREE.Vector3(0, 1, 0);
        orthoRight.position.set(R / 2 - 2, R / 2 + 1, 0);
        orthoRight.lookAt(new THREE.Vector3(0, R / 2, 0));
        this.cameras['Right Aquarium View'] = orthoRight;

        const orthoFront = new THREE.OrthographicCamera(left, right, top, bottom, near, far);
        orthoFront.up = new THREE.Vector3(0, 1, 0);
        orthoFront.position.set(0, R / 2 + 1, R / 2 - 2);
        orthoFront.lookAt(new THREE.Vector3(0, R / 2, 0));
        this.cameras['Front Aquarium View'] = orthoFront;

        const orthoBack = new THREE.OrthographicCamera(left, right, top, bottom, near, far);
        orthoBack.up = new THREE.Vector3(0, 1, 0);
        orthoBack.position.set(0, R / 2 + 1, -R / 2 + 2);
        orthoBack.lookAt(new THREE.Vector3(0, R / 2, 0));
        this.cameras['Back Aquarium View'] = orthoBack;
    }


    /**
     * sets the active camera by name
     * @param {String} cameraName 
     */
    setActiveCamera(cameraName) {   
        this.activeCameraName = cameraName
        this.activeCamera = this.cameras[this.activeCameraName]
    }

    /**
     * updates the active camera if required
     * this function is called in the render loop
     * when the active camera name changes
     * it updates the active camera and the controls
     */
    updateCameraIfRequired() {
        // Camera changed?
        if (this.lastCameraName !== this.activeCameraName) {
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName]
            document.getElementById("camera").innerHTML = this.activeCameraName
           
            // call on resize to update the camera aspect ratio
            // among other things
            this.onResize()
        }
    }

    initPostProcessing() {
        const freeFlyCamera = this.cameras['Free Fly'].camera;
        
        this.composer = new EffectComposer(this.renderer);
        
        const renderPass = new RenderPass(this.scene, freeFlyCamera);
        this.composer.addPass(renderPass);
        
        this.bokehPass = new BokehPass(this.scene, freeFlyCamera, {
            focus: 5.0,
            aperture: 0.002,
            maxblur: 0.01
        });
        this.bokehPass.enabled = false;
        this.composer.addPass(this.bokehPass);
        
        this.outputPass = new OutputPass();
        this.composer.addPass(this.outputPass);
    }

 
    setDepthOfFieldEnabled(enabled) {
        this.usePostProcessing = enabled;
        if (this.bokehPass) {
            this.bokehPass.enabled = enabled;
        }
    }


    updateBokehPass(params) {
        if (this.bokehPass) {
            if (params.focus !== undefined) {
                this.bokehPass.uniforms['focus'].value = params.focus;
            }
            if (params.aperture !== undefined) {
                this.bokehPass.uniforms['aperture'].value = params.aperture;
            }
            if (params.maxblur !== undefined) {
                this.bokehPass.uniforms['maxblur'].value = params.maxblur;
            }
        }
    }


    onResize() {
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            const camera = this.activeCamera.camera ?? this.activeCamera;
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            this.renderer.setSize( window.innerWidth, window.innerHeight );
            
            if (this.composer) {
                this.composer.setSize(window.innerWidth, window.innerHeight);
            }
        }
    }
    /**
     * 
     * @param {MyContents} contents the contents object 
     */
    setContents(contents) {
        this.contents = contents;
    }

    /**
     * @param {MyGuiInterface} contents the gui interface object
     */
    setGui(gui) {   
        this.gui = gui
    }

    /**
    * the main render function. Called in a requestAnimationFrame loop
    */
    render () {
        this.stats.begin()
        this.updateCameraIfRequired()

        // update the animation if contents were provided
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            this.contents.update()

            // Render the scene
            if (this.cameras[this.activeCameraName].camera !== undefined) {
                this.activeCamera.update(0.016);
                
                // Use composer for Free Fly camera with DoF enabled
                if (this.activeCameraName === 'Free Fly' && this.usePostProcessing) {
                    this.composer.render();
                } else {
                    this.renderer.render(this.scene, this.activeCamera.camera);
                }
            } else {
                this.renderer.render(this.scene, this.activeCamera.camera ?? this.activeCamera);
            }
        }

        // subsequent async calls to the render loop
        requestAnimationFrame( this.render.bind(this) );

        this.lastCameraName = this.activeCameraName
        this.stats.end()
    }
}


export { MyApp };
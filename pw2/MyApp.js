import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js'
import { MoveCamera } from './MoveCamera.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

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
        this.contents = null
        
        // Post-processing
        this.composer = null
        this.composerSubmarine = null
        this.bokehPass = null
        this.outputPass = null
        this.periscopePass = null
        this.usePostProcessing = false
        this.usePeriscopeHUD = true
        
        // Periscope textures
        this.periscopeTextures = {
            scratches: null,
            hud: null
        }
        this.texturesLoaded = false
        
        // Coordinate display
        this.spritesheet = null
        this.coordCanvas = null
        this.coordTexture = null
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

        this.renderer.setSize( window.innerWidth, window.innerHeight );

        this.initCameras();
        this.setActiveCamera('Free Fly');
        
        // Create character spritesheet for coordinates
        this.spritesheet = this.createCharacterSpritesheet();
        
        this.loadPeriscopeTextures(() => {
            this.initPostProcessing();
        });

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild( this.renderer.domElement );

        // manage window resizes
        window.addEventListener('resize', this.onResize.bind(this));
    }

    /**
     * Creates a character spritesheet for rendering coordinates
     */
    createCharacterSpritesheet() {
        const canvas = document.createElement('canvas');
        const spriteSize = 32;
        const chars = '0123456789.-XYZ: ';
        const cols = 8;
        const rows = Math.ceil(chars.length / cols);
        
        canvas.width = cols * spriteSize;
        canvas.height = rows * spriteSize;
        const ctx = canvas.getContext('2d');
        
        // Clear background
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Style for HUD text
        ctx.fillStyle = '#00ff96';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        chars.split('').forEach((char, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = col * spriteSize + spriteSize / 2;
            const y = row * spriteSize + spriteSize / 2;
            ctx.fillText(char, x, y);
        });
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        return { 
            texture, 
            charMap: chars, 
            spriteSize, 
            cols,
            rows 
        };
    }

    /**
     * Updates the coordinate texture with current submarine position
     */
    updateCoordinateTexture(x, y, z) {
        if (!this.coordCanvas) {
            this.coordCanvas = document.createElement('canvas');
            this.coordCanvas.width = 512;
            this.coordCanvas.height = 512;
            this.coordTexture = new THREE.CanvasTexture(this.coordCanvas);
        }
        
        const ctx = this.coordCanvas.getContext('2d');
        const { texture: spriteTexture, charMap, spriteSize, cols } = this.spritesheet;
        
        // Clear canvas with transparency
        ctx.clearRect(0, 0, 512, 512);
        
        // Helper function to draw text using spritesheet
        const drawText = (text, startX, startY, scale = 1.5) => {
            let currentX = startX;
            for (let char of text) {
                const index = charMap.indexOf(char);
                if (index === -1) {
                    currentX += spriteSize * scale * 0.7;
                    continue;
                }
                
                const col = index % cols;
                const row = Math.floor(index / cols);
                
                // Draw character from spritesheet
                ctx.drawImage(
                    spriteTexture.image,
                    col * spriteSize, row * spriteSize,
                    spriteSize, spriteSize,
                    currentX, startY,
                    spriteSize * scale, spriteSize * scale
                );
                
                currentX += spriteSize * scale * 0.7;
            }
        };
        
        // Draw coordinates
        const lineHeight = 50;
        drawText(`X: ${x.toFixed(2)}`, 30, 30);
        drawText(`Y: ${y.toFixed(2)}`, 30, 30 + lineHeight);
        drawText(`Z: ${z.toFixed(2)}`, 30, 30 + lineHeight * 2);
        
        this.coordTexture.needsUpdate = true;
    }

    loadPeriscopeTextures(callback) {
        const textureLoader = new THREE.TextureLoader();
        let loadedCount = 0;
        const totalTextures = 2;
        
        const checkComplete = () => {
            loadedCount++;
            if (loadedCount === totalTextures) {
                this.texturesLoaded = true;
                console.log('Periscope textures loaded!');
                if (callback) callback();
            }
        };
        
        textureLoader.load(
            'textures/periscope_scratches.png',
            (texture) => {
                this.periscopeTextures.scratches = texture;
                console.log('Scratches texture loaded');
                checkComplete();
            },
            undefined,
            (error) => {
                console.error('Error loading scratches texture:', error);
                this.periscopeTextures.scratches = this.createFallbackTexture();
                checkComplete();
            }
        );
        
        textureLoader.load(
            'textures/periscope_hud.png',
            (texture) => {
                this.periscopeTextures.hud = texture;
                console.log('HUD texture loaded');
                checkComplete();
            },
            undefined,
            (error) => {
                console.error('Error loading HUD texture:', error);
                this.periscopeTextures.hud = this.createFallbackHUDTexture();
                checkComplete();
            }
        );
    }

    createFallbackTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = 'rgba(200, 200, 200, 1.0)';
        ctx.fillRect(0, 0, 512, 512);
        
        for (let i = 0; i < 150; i++) {
            ctx.strokeStyle = `rgba(0, 0, 0, ${Math.random() * 0.6 + 0.3})`;
            ctx.lineWidth = Math.random() * 3 + 1;
            ctx.beginPath();
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const length = Math.random() * 150 + 50;
            const angle = Math.random() * Math.PI * 2;
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
            ctx.stroke();
        }
        
        for (let i = 0; i < 30; i++) {
            ctx.fillStyle = `rgba(0, 0, 0, ${Math.random() * 0.4 + 0.2})`;
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const radius = Math.random() * 20 + 5;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    createFallbackHUDTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        const centerX = 256;
        const centerY = 256;
        
        // Crosshair
        ctx.strokeStyle = 'rgba(0, 255, 150, 0.8)';
        ctx.lineWidth = 3;
        
        // Center circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - 50);
        ctx.lineTo(centerX, centerY - 15);
        ctx.moveTo(centerX, centerY + 50);
        ctx.lineTo(centerX, centerY + 15);
        ctx.moveTo(centerX - 50, centerY);
        ctx.lineTo(centerX - 15, centerY);
        ctx.moveTo(centerX + 50, centerY);
        ctx.lineTo(centerX + 15, centerY);
        ctx.stroke();
        
        const texture = new THREE.CanvasTexture(canvas);
        return texture;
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
           
            this.onResize()
        }
    }

    initPostProcessing() {
        const submarineCamera = this.cameras['Submarine View'];
        
        // Composer for Submarine View with periscope effect
        this.composerSubmarine = new EffectComposer(this.renderer);
        
        const renderPass = new RenderPass(this.scene, submarineCamera);
        this.composerSubmarine.addPass(renderPass);
        
        // Bokeh/DoF Pass
        this.bokehPass = new BokehPass(this.scene, submarineCamera, {
            focus: 5.0,
            aperture: 0.002,
            maxblur: 0.01
        });
        this.bokehPass.enabled = true;
        this.composerSubmarine.addPass(this.bokehPass);
        
        // Periscope HUD Shader with Coordinates
        const PeriscopeShader = {
            uniforms: {
                'tDiffuse': { value: null },
                'tScratches': { value: this.periscopeTextures.scratches },
                'tHUD': { value: this.periscopeTextures.hud },
                'tCoordinates': { value: null },
                'resolution': { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                'tintColor': { value: new THREE.Vector3(2.2, 1.2, 0.05) },
                'vignetteRadius': { value: 0.75 },
                'vignetteHardness': { value: 0.8 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse;
                uniform sampler2D tScratches;
                uniform sampler2D tHUD;
                uniform sampler2D tCoordinates;
                uniform vec2 resolution;
                uniform vec3 tintColor;
                uniform float vignetteRadius;
                uniform float vignetteHardness;

                varying vec2 vUv;

                void main() {
                    vec2 center = vec2(0.5, 0.5);
                    vec2 uv = vUv;
                    
                    float aspect = resolution.x / resolution.y;
                    vec2 uvAdjusted = (uv - center) * vec2(aspect, 1.0) + center;

                    vec2 adjustedUV = (uv - center) * vec2(aspect, 1.0);
                    float dist = length(adjustedUV);

                    float clipMask = 1.0 - smoothstep(vignetteRadius - 0.05, vignetteRadius, dist);

                    vec4 color = texture2D(tDiffuse, uv);

                    color.rgb = mix(color.rgb, color.rgb * tintColor, 0.85);

                    vec4 scratches = texture2D(tScratches, uvAdjusted);
                    float scratchIntensity = 1.0 - scratches.r;
                    color.rgb = mix(color.rgb, color.rgb * 0.2, scratchIntensity * 0.9);

                    vec4 hud = texture2D(tHUD, uvAdjusted);
                    color.rgb = mix(color.rgb, hud.rgb, hud.a * 0.8);

                    vec4 coords = texture2D(tCoordinates, uv);
                    if (coords.a > 0.1) {
                        color.rgb = mix(color.rgb, coords.rgb, coords.a * 0.9);
                    }

                    float vignette = smoothstep(vignetteRadius + 0.2, vignetteRadius * 0.3, dist);
                    color.rgb *= vignette * 0.3 + 0.7;

                    color.rgb *= clipMask;

                    if (clipMask < 0.01) {
                        color = vec4(0.0, 0.0, 0.0, 1.0);
                    }

                    gl_FragColor = color;
                }
            `
        };
        
        this.periscopePass = new ShaderPass(PeriscopeShader);
        this.periscopePass.enabled = true;
        this.composerSubmarine.addPass(this.periscopePass);
        
        this.outputPass = new OutputPass();
        this.composerSubmarine.addPass(this.outputPass);
        
        console.log('Post-processing initialized for Submarine View');
    }

 
    setDepthOfFieldEnabled(enabled) {
        this.usePostProcessing = enabled;
        if (this.bokehPass) {
            this.bokehPass.enabled = enabled;
        }
    }

    setPeriscopeHUDEnabled(enabled) {
        this.usePeriscopeHUD = enabled;
        if (this.periscopePass) {
            this.periscopePass.enabled = enabled;
        }
    }

    updatePeriscopeParams(params) {
        if (this.periscopePass && this.periscopePass.uniforms) {
            if (params.tintColor !== undefined) {
                this.periscopePass.uniforms['tintColor'].value.copy(params.tintColor);
            }
            if (params.vignetteRadius !== undefined) {
                this.periscopePass.uniforms['vignetteRadius'].value = params.vignetteRadius;
            }
            if (params.vignetteHardness !== undefined) {
                this.periscopePass.uniforms['vignetteHardness'].value = params.vignetteHardness;
            }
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
            
            if (this.composerSubmarine) {
                this.composerSubmarine.setSize(window.innerWidth, window.innerHeight);
            }
            
            if (this.periscopePass && this.periscopePass.uniforms) {
                this.periscopePass.uniforms['resolution'].value.set(window.innerWidth, window.innerHeight);
            }
        }
    }

    setContents(contents) {
        this.contents = contents;
    }

    setGui(gui) {   
        this.gui = gui
    }

    render () {
        this.stats.begin()
        this.updateCameraIfRequired()

        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            this.contents.update()

            if (this.contents && this.contents.submarine && this.activeCameraName === 'Submarine View') {
                const pos = this.contents.submarine.position;
                this.updateCoordinateTexture(pos.x, pos.y, pos.z);
                
                if (this.periscopePass && this.periscopePass.uniforms && this.coordTexture) {
                    this.periscopePass.uniforms['tCoordinates'].value = this.coordTexture;
                }
            }

            if (this.cameras[this.activeCameraName].camera !== undefined) {
                this.activeCamera.update(0.016);
                this.renderer.render(this.scene, this.activeCamera.camera);
            } else {
                if (this.activeCameraName === 'Submarine View' && this.composerSubmarine) {
                    this.composerSubmarine.render();
                } else {
                    this.renderer.render(this.scene, this.activeCamera);
                }
            }
        }

        requestAnimationFrame( this.render.bind(this) );

        this.lastCameraName = this.activeCameraName
        this.stats.end()
    }
}

export { MyApp };
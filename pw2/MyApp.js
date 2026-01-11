import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js'
import { MoveCamera } from './MoveCamera.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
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

        this.activeCamera = null
        this.activeCameraName = null
        this.lastCameraName = null
        this.cameras = []
        this.cameraJustChanged = true
        this.viewingBoxSize = 20
        this._currentMouseCamEntry = null

        this.renderer = null
        this.controls = null
        this.gui = null
        this.axis = null
        this.contents = null
        
        this.composer = null
        this.composerSubmarine = null
        this.bokehPass = null
        this.outputPass = null
        this.periscopePass = null
        this.usePostProcessing = false
        this.usePeriscopeHUD = true
        
        this.periscopeTextures = {
            scratches: null,
            hud: null
        }
        this.texturesLoaded = false
        
        this.spritesheet = null
        this.spritesheetTexture = null
        this.coordCanvas = null
        this.coordTexture = null
        this.coordScale = 0.40; 
        this.coordCharWidthScale = 0.6;
        this.coordDotWidthScale = 2.0; 
        this.coordDotHeightScale = 1.0; 

    }


    /**
     * initializes the application
     */
    init() { 
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color( 0x101010 );

        this.stats = new Stats()
        this.stats.showPanel(1) 
        document.body.appendChild(this.stats.dom)

        this.renderer = new THREE.WebGLRenderer({antialias:true});
        this.renderer.setPixelRatio( window.devicePixelRatio );
        this.renderer.setClearColor("#000000");

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.renderer.setSize( window.innerWidth, window.innerHeight );

        this.initCameras();
        this.setActiveCamera('Free Fly');
        //this.setActiveCamera('Demo View');
        
        this.loadSpritesheet(() => {
            console.log('Spritesheet loaded!');
        });
        
        this.loadPeriscopeTextures(() => {
            this.initPostProcessing();
        });

        document.getElementById("canvas").appendChild( this.renderer.domElement );
        window.addEventListener('resize', this.onResize.bind(this));
    }


    loadSpritesheet(callback) {
        const textureLoader = new THREE.TextureLoader();
        
        textureLoader.load(
            'textures/spritesheet.png',
            (texture) => {
                const image = texture.image;
                
                const onImageReady = () => {
                    this.spritesheetTexture = texture;
                    texture.minFilter = THREE.NearestFilter;
                    texture.magFilter = THREE.NearestFilter;
                    texture.needsUpdate = true;

                    const charMap = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/?!. ';

                    const rows = 2;
                    const charsPerRow = 26;

                    const spriteWidth = Math.floor(image.width / charsPerRow);
                    const spriteHeight = Math.floor(image.height / rows);

                    this.spritesheet = {
                        texture: texture,
                        charMap: charMap,
                        spriteWidth: spriteWidth,
                        spriteHeight: spriteHeight,
                        charsPerRow: charsPerRow,
                        rows: rows,
                        ready: true
                    };

                    console.log('Image:', image.width, 'x', image.height, 'px');
                    console.log('Sprite tile:', spriteWidth, 'x', spriteHeight, 'px');
                    console.log('Chars per row:', charsPerRow);
                    if (callback) callback();
                };
                
                if (image.complete) {
                    onImageReady();
                } else {
                    image.addEventListener('load', onImageReady);
                }
            },
            (progress) => {
                if (progress.total > 0) {
                    console.log('Loading spritesheet:', (progress.loaded / progress.total * 100).toFixed(0) + '%');
                }
            },
            (error) => {
                console.error('Error loading spritesheet:', error);
                if (callback) callback();
            }
        );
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


    getCharIndex(char) {
        if (!this.spritesheet) return -1;

        const { charMap } = this.spritesheet;

        const upperChar = String(char).toUpperCase();
        let idx = charMap.indexOf(upperChar);
        if (idx !== -1) return idx;

        idx = charMap.indexOf(char);
        if (idx !== -1) return idx;

        const fallbackMap = {
            ':': ' ', 
            '-': '?', 
        };

        if (fallbackMap[char]) return charMap.indexOf(fallbackMap[char]);
        if (fallbackMap[upperChar]) return charMap.indexOf(fallbackMap[upperChar]);

        return charMap.indexOf(' ');
    }


    updateCoordinateTexture(x, y, z) {
        if (!this.spritesheet || !this.spritesheet.ready) return;
        if (!this.spritesheetTexture || !this.spritesheetTexture.image) return;

        if (!this.coordCanvas) {
            this.coordCanvas = document.createElement('canvas');
            this.coordCanvas.width = 512;
            this.coordCanvas.height = 512;
            this.coordTexture = new THREE.CanvasTexture(this.coordCanvas);
            this.coordTexture.minFilter = THREE.NearestFilter;
            this.coordTexture.magFilter = THREE.NearestFilter;
            const coordCtx = this.coordCanvas.getContext('2d');
            coordCtx.imageSmoothingEnabled = false;
        }

        const ctx = this.coordCanvas.getContext('2d');
        const { spriteWidth, spriteHeight, charsPerRow } = this.spritesheet;

        ctx.clearRect(0, 0, 512, 512);
        ctx.imageSmoothingEnabled = false;

        const scale = this.coordScale;
        const glyphWidth = spriteWidth;
        const glyphHeight = spriteHeight;
        const lineHeight = Math.ceil(glyphHeight * scale + 8);

        const drawText = (text, startX, startY) => {
            let currentX = startX;

            for (let i = 0; i < text.length; i++) {
                const ch = text[i];

                if (ch === '-') {
                    const slashIndex = this.spritesheet.charMap.indexOf('/');
                    const col = (slashIndex < charsPerRow) ? slashIndex : (slashIndex - charsPerRow);
                    const row = (slashIndex < charsPerRow) ? 0 : 1;
                    const sx = col * spriteWidth;
                    const sy = (row * spriteHeight) + Math.floor(spriteHeight * 0.15);

                    const dx = Math.round(currentX);
                    const dy = Math.round(startY);
                    const dw = Math.round(glyphWidth * scale);
                    const dh = Math.round(glyphHeight * scale);

                    try {
                        ctx.save();
                        ctx.translate(dx + dw / 2, dy + dh / 2);
                        ctx.rotate(Math.PI / 4);
                        ctx.drawImage(
                            this.spritesheetTexture.image,
                            sx, sy, spriteWidth, spriteHeight,
                            -dw / 2, -dh / 2, dw, dh
                        );
                        ctx.restore();
                    } catch (e) {
                        console.error('Draw rotated slash error:', e);
                    }

                    currentX += Math.round(dw * 1.25) + Math.round(8 * scale);
                    continue;
                }


                const index = this.getCharIndex(ch);
                if (index === -1) {
                    currentX += Math.round(glyphWidth * scale * 0.6);
                    continue;
                }

                const col = (index < charsPerRow) ? index : (index - charsPerRow);
                const row = (index < charsPerRow) ? 0 : 1;

                let sx = col * spriteWidth;
                let sy = (row * spriteHeight) + Math.floor(spriteHeight * 0.08);

                if (ch === 'X' || ch === 'Y' || ch === 'Z') {
                    sy -= Math.floor(spriteHeight * 0.16);
                    sx += Math.floor(spriteWidth * 0.25);
                }

                const dx = Math.round(currentX);
                const dy = Math.round(startY);
                let dw = Math.round(glyphWidth * scale * this.coordCharWidthScale);
                let dh = Math.round(glyphHeight * scale);

                if (ch === '.') {
                    dw = Math.max(3, Math.round(glyphWidth * scale * this.coordCharWidthScale * this.coordDotWidthScale));
                    dh = Math.max(2, Math.round(glyphHeight * scale));
                }

                try {
                    ctx.drawImage(
                        this.spritesheetTexture.image,
                        sx, sy, spriteWidth, spriteHeight,
                        dx, dy, dw, dh
                    );
                } catch (e) {
                    console.error('Draw error:', e);
                }

                if (ch === '.') {
                    currentX += Math.round(dw * 0.6);
                } else {
                    currentX += Math.round(dw * 0.95);
                }
            }
        };

        const marginLeft = 140;
        const marginBottom = 110;
        const startY = 512 - marginBottom - (lineHeight * 3);

        const xStr = `X: ${x.toFixed(2)}`;
        const yStr = `Y: ${y.toFixed(2)}`;
        const zStr = `Z: ${z.toFixed(2)}`;

        drawText(xStr, marginLeft, startY);
        drawText(yStr, marginLeft, startY + lineHeight);
        drawText(zStr, marginLeft, startY + lineHeight * 2);

        this.coordTexture.needsUpdate = true;
    }


    createFallbackTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = 'rgba(200, 200, 200, 0.05)';
        ctx.fillRect(0, 0, 512, 512);
        
        for (let i = 0; i < 150; i++) {
            ctx.strokeStyle = `rgba(0, 0, 0, ${Math.random() * 0.3 + 0.1})`;
            ctx.lineWidth = Math.random() * 2 + 1;
            ctx.beginPath();
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const length = Math.random() * 100 + 30;
            const angle = Math.random() * Math.PI * 2;
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
            ctx.stroke();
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
        
        ctx.strokeStyle = 'rgba(0, 255, 150, 0.6)';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - 40);
        ctx.lineTo(centerX, centerY - 12);
        ctx.moveTo(centerX, centerY + 40);
        ctx.lineTo(centerX, centerY + 12);
        ctx.moveTo(centerX - 40, centerY);
        ctx.lineTo(centerX - 12, centerY);
        ctx.moveTo(centerX + 40, centerY);
        ctx.lineTo(centerX + 12, centerY);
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

        const mouseCam = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        mouseCam.position.set(0, 5, 15);
        mouseCam.lookAt(0, 0, 0);

        const mouseControls = new OrbitControls(mouseCam, this.renderer.domElement);
        mouseControls.target.set(0, 0, 0);
        mouseControls.enableDamping = true;
        mouseControls.dampingFactor = 0.08;
        mouseControls.enablePan = false;
        mouseControls.minDistance = 3;
        mouseControls.maxDistance = 50;
        mouseControls.minPolarAngle = 0.08; 
        mouseControls.maxPolarAngle = Math.PI / 2 - 0.06; 
        mouseControls.enabled = false;

        (function () {
            const MIN_CAM_Y = 0.4; 
            const minDist = mouseControls.minDistance;
            const maxDist = mouseControls.maxDistance;
            const tmpVec = new THREE.Vector3();

            const clampCamera = () => {
                if (mouseCam.position.y < MIN_CAM_Y) {
                    mouseCam.position.y = MIN_CAM_Y;
                    mouseControls.update();
                }

                tmpVec.subVectors(mouseCam.position, mouseControls.target);
                const d = tmpVec.length();
                if (d < minDist) {
                    tmpVec.setLength(minDist);
                    mouseCam.position.copy(mouseControls.target).add(tmpVec);
                    mouseControls.update();
                } else if (d > maxDist) {
                    tmpVec.setLength(maxDist);
                    mouseCam.position.copy(mouseControls.target).add(tmpVec);
                    mouseControls.update();
                }
            };

            clampCamera();

            mouseControls.addEventListener('change', clampCamera);
        })();

        this.cameras['Mouse Control'] = {
            camera: mouseCam,
            controls: mouseControls,
            update: function (dt) { this.controls.update(); }
        };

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

        const demoCamera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        demoCamera.position.set(5, 1, 5); 
        demoCamera.lookAt(8, 0.5, 8);
        this.cameras['Demo View'] = demoCamera;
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
        if (this.lastCameraName !== this.activeCameraName) {
            if (this.lastCameraName === 'Submarine View' && this.activeCameraName !== 'Submarine View') {
                this.cameraJustChanged = true;
            }
            
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName]
            document.getElementById("camera").innerHTML = this.activeCameraName
           
            try {
                const camEntry = this.cameras[this.activeCameraName];
                if (camEntry && camEntry.controls) {
                    camEntry.controls.enabled = true;
                    this._currentMouseCamEntry = camEntry;
                } else {
                    if (this._currentMouseCamEntry && this._currentMouseCamEntry.controls) {
                        this._currentMouseCamEntry.controls.enabled = false;
                    }
                    this._currentMouseCamEntry = null;
                }
            } catch (e) {
                console.warn('Error toggling mouse orbit controls:', e);
            }

            try {
                const freeFly = this.cameras['Free Fly'];
                if (freeFly && typeof freeFly.enable === 'function') {
                    if (this.activeCameraName === 'Free Fly') freeFly.enable();
                    else freeFly.disable();
                }
            } catch (e) {
                console.warn('Error toggling Free Fly MoveCamera enabled state:', e);
            }

            this.onResize()
        }
    }

    initPostProcessing() {
        const submarineCamera = this.cameras['Submarine View'];
        
        this.composerSubmarine = new EffectComposer(this.renderer);
        
        const renderPass = new RenderPass(this.scene, submarineCamera);
        this.composerSubmarine.addPass(renderPass);
        
        this.bokehPass = new BokehPass(this.scene, submarineCamera, {
            focus: 5.0,
            aperture: 0.002,
            maxblur: 0.01
        });
        this.bokehPass.enabled = true;
        this.composerSubmarine.addPass(this.bokehPass);
        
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
                    color.rgb = mix(color.rgb, color.rgb * 0.2, scratchIntensity * 0.5);

                    vec4 hud = texture2D(tHUD, uvAdjusted);
                    color.rgb = mix(color.rgb, hud.rgb, hud.a * 0.7);

                    vec4 coords = texture2D(tCoordinates, uv);
                    if (coords.a > 0.1) {
                        color.rgb = mix(color.rgb, coords.rgb, coords.a);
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

            const camEntry = this.cameras[this.activeCameraName];
            if (camEntry && camEntry.camera !== undefined) {
                if (typeof camEntry.update === 'function') {
                    camEntry.update(0.016);
                }

                this.renderer.render(this.scene, camEntry.camera);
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
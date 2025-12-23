import GUI from 'three/addons/libs/lil-gui.module.min.js';
import * as THREE from 'three';

class MyGuiInterface  {
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
    }

    setContents(contents) {
        this.contents = contents
    }

    init() {
        const data = {  
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
        };
        const paramsAxis = {visible: true};

        const viewFolder = this.datgui.addFolder( 'View' );
        viewFolder.add(this.contents, 'collisionsEnabled').name('Enable Collisions').onChange((value) => {
            this.contents.toggleCollisions(value);
        });
        viewFolder.add(this.contents, 'wireframe').name("wireframe").onChange( (value) => { this.contents.updateWireframe(value) } );
        viewFolder.add(paramsAxis, 'visible').name('axis')
        .onChange((value) => {
            this.contents.axis.visible = value;
        });
        

        const planeFolder = this.datgui.addFolder( 'Plane' );
        planeFolder.addColor( data, 'diffuse color' ).onChange( (value) => { this.contents.updateDiffusePlaneColor(value) } );
        planeFolder.addColor( data, 'specular color' ).onChange( (value) => { this.contents.updateSpecularPlaneColor(value) } );
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updatePlaneShininess(value) } );

        const textureData = { anisotropicFiltering: true };
        planeFolder.add(textureData, 'anisotropicFiltering').name("Anisotropic Filtering").onChange( (value) => { 
            this.contents.updateAnisotropicFiltering(value);
        } );

        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 'Free Fly', 'Mouse Control', 'Submarine View', 'Fixed Aquarium View', 
            'Left Aquarium View', 'Right Aquarium View', 'Front Aquarium View', 'Back Aquarium View',
             //'Demo View'
            ] ).name("Active camera");
        cameraFolder.open();

        const dofFolder = this.datgui.addFolder('Depth of Field');
        
        const dofData = {
            enabled: true,
            focus: 5,
            aperture: 0.002,
            maxblur: 0.01
        };

        const videoFolder = this.datgui.addFolder('Video');

        const windowVideoData = {
            enabled: true
        };

        videoFolder.add(windowVideoData, 'enabled').name('Enable Window Video').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.toggleWindowVideo(value);
            }
        });

        videoFolder.open();

        dofFolder.add(dofData, 'enabled').name('Enable DoF').onChange((value) => {
            this.app.setDepthOfFieldEnabled(value);
        });

        dofFolder.add(dofData, 'focus', 0.001, 10).name('Focus Distance').onChange((value) => {
            this.app.updateBokehPass({ focus: value });
        });

        dofFolder.add(dofData, 'aperture', 0, 10).name('Aperture').onChange((value) => {
            this.app.updateBokehPass({ aperture: value });
        });

        dofFolder.add(dofData, 'maxblur', 0.0, 0.01).name('Max Blur').onChange((value) => {
            this.app.updateBokehPass({ maxblur: value });
        });

        dofFolder.open();

        // Periscope HUD Controls
        const periscopeFolder = this.datgui.addFolder('Periscope HUD');
        
        const periscopeData = {
            enabled: true,
            vignetteRadius: 0.75,
            vignetteHardness: 0.8,
            scratchesIntensity: 0.3,
            hudOpacity: 0.8
        };

        periscopeFolder.add(periscopeData, 'enabled').name('Enable Periscope HUD').onChange((value) => {
            this.app.setPeriscopeHUDEnabled(value);
        });

        periscopeFolder.add(periscopeData, 'vignetteRadius', 0.5, 1.0).name('Viewport Size').onChange((value) => {
            this.app.updatePeriscopeParams({ vignetteRadius: value });
        });

        periscopeFolder.open();

        const lightsFolder = this.datgui.addFolder('Submarine Lights');

        const lightsData = {
            frontLightColor: '#ffdd88',
            frontLightIntensity: 10,
            frontLightDecay: 2.5,
            frontLightDistance: 20,
            warningLightSpeed: 0.1
        };

        lightsFolder.addColor(lightsData, 'frontLightColor').name('Front Light Color').onChange((value) => {
            if (this.contents.submarine && this.contents.submarine.spotlight) {
                this.contents.submarine.spotlight.color.setStyle(value);
            }
        });

        lightsFolder.add(lightsData, 'frontLightIntensity', 0, 20).name('Front Light Intensity').onChange((value) => {
            if (this.contents.submarine && this.contents.submarine.spotlight) {
                this.contents.submarine.spotlight.intensity = value;
            }
        });

        lightsFolder.add(lightsData, 'frontLightDecay', 0.5, 5).name('Front Light Decay').onChange((value) => {
            if (this.contents.submarine && this.contents.submarine.spotlight) {
                this.contents.submarine.spotlight.decay = value;
            }
        });

        lightsFolder.add(lightsData, 'frontLightDistance', 5, 25).name('Front Light Distance').onChange((value) => {
            if (this.contents.submarine && this.contents.submarine.spotlight) {
                this.contents.submarine.spotlight.distance = value;
            }
        });

        lightsFolder.add(lightsData, 'warningLightSpeed', 0.01, 0.3).name('Warning Light Speed').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.warningLightSpeed = value;
            }
        });

        lightsFolder.open();

        // Shield folder with edge controls
        const shieldFolder = this.datgui.addFolder('Shield Effect');

        const shieldData = {
            enabled: false,
            color: '#00ffff',
            intensity: 1.5,
            opacity: 0.4,
            pulseSpeed: 1.0,
            edgeThickness: 0.3
        };

        shieldFolder.add(shieldData, 'enabled').name('Activate Shield').onChange((value) => {
            if (this.contents.submarine) {
                if (value) {
                    this.contents.submarine.activateShield();
                } else {
                    this.contents.submarine.deactivateShield();
                }
            }
        });

        shieldFolder.addColor(shieldData, 'color').name('Shield Color').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldColor(value);
            }
        });

        shieldFolder.add(shieldData, 'intensity', 0, 5).name('Core Intensity').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldIntensity(value);
            }
        });

        shieldFolder.add(shieldData, 'opacity', 0, 1).name('Opacity').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldOpacity(value);
            }
        });

        shieldFolder.add(shieldData, 'pulseSpeed', 0, 3).name('Pulse Speed').onChange((value) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldPulseSpeed(value);
            }
        });

        shieldFolder.add(shieldData, 'edgeThickness', 0.1, 0.8).name('Edge Thickness').onChange((value) => {
            if (this.contents.submarine && this.contents.submarine.shield) {
                this.contents.submarine.shield.setEdgeThickness(value);
            }
        });

        shieldFolder.open();

        const flockingFolder = this.datgui.addFolder('Fish School Behavior');
        
        const flockingData = {
            separationWeight: 1.8,
            alignmentWeight: 1.2,
            cohesionWeight: 0.8,
            avoidanceWeight: 3.5,
            boundaryWeight: 1.5,
            separationDistance: 1.2,
            neighborDistance: 3.0,
            maxSpeed: 0.05,
            maxForce: 0.005,
            dangerRadius: 2.0
        };
        
        flockingFolder.add(flockingData, 'separationWeight', 0, 5).name('Separation').onChange((value) => {
            this.contents.updateFlockingParam('separationWeight', value);
        });
        
        flockingFolder.add(flockingData, 'alignmentWeight', 0, 5).name('Alignment').onChange((value) => {
            this.contents.updateFlockingParam('alignmentWeight', value);
        });
        
        flockingFolder.add(flockingData, 'cohesionWeight', 0, 5).name('Cohesion').onChange((value) => {
            this.contents.updateFlockingParam('cohesionWeight', value);
        });
        
        flockingFolder.add(flockingData, 'avoidanceWeight', 0, 10).name('Danger Avoidance').onChange((value) => {
            this.contents.updateFlockingParam('avoidanceWeight', value);
        });
        
        flockingFolder.add(flockingData, 'boundaryWeight', 0, 5).name('Boundary Force').onChange((value) => {
            this.contents.updateFlockingParam('boundaryWeight', value);
        });
        
        flockingFolder.add(flockingData, 'separationDistance', 0.5, 3).name('Personal Space').onChange((value) => {
            this.contents.updateFlockingParam('separationDistance', value);
        });
        
        flockingFolder.add(flockingData, 'neighborDistance', 1, 8).name('Neighbor Range').onChange((value) => {
            this.contents.updateFlockingParam('neighborDistance', value);
        });
        
        flockingFolder.add(flockingData, 'maxSpeed', 0.05, 0.5).name('Max Speed').onChange((value) => {
            this.contents.updateFlockingParam('maxSpeed', value);
        });
        
        flockingFolder.add(flockingData, 'maxForce', 0.001, 0.05).name('Turning Force').onChange((value) => {
            this.contents.updateFlockingParam('maxForce', value);
        });
        
        flockingFolder.add(flockingData, 'dangerRadius', 2, 10).name('Danger Detection').onChange((value) => {
            this.contents.updateFlockingParam('dangerRadius', value);
        });

        
        const bubblesFolder = this.datgui.addFolder('Bubble Emitters');

        const bubblesData = {
            emissionRate: 2.5,
            riseSpeed: 0.4,
            riseAcceleration: 0.08,
            wobbleStrength: 0.2,
            wobbleFrequency: 1.5,
            minRadius: 0.04,
            maxRadius: 0.08,
            minOpacity: 0.25,
            maxOpacity: 0.45,
            fadeDistance: 2.0
        };

        bubblesFolder.add(bubblesData, 'emissionRate', 0.5, 10).name('Emission Rate').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.emissionRate = value;
                });
            }
        });

        bubblesFolder.add(bubblesData, 'riseSpeed', 0.1, 2).name('Rise Speed').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.riseSpeed = value;
                });
            }
        });

        bubblesFolder.add(bubblesData, 'riseAcceleration', 0, 0.3).name('Acceleration').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.riseAcceleration = value;
                });
            }
        });

        bubblesFolder.add(bubblesData, 'wobbleStrength', 0, 1).name('Wobble Strength').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.wobbleStrength = value;
                });
            }
        });

        bubblesFolder.add(bubblesData, 'wobbleFrequency', 0.5, 5).name('Wobble Speed').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.wobbleFrequency = value;
                });
            }
        });

        bubblesFolder.add(bubblesData, 'fadeDistance', 0.5, 5).name('Fade Distance').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.emitters.forEach(emitter => {
                    emitter.fadeDistance = value;
                });
            }
        });

        
        const bubbleLODData = {
            lodDistance: 20.0,
            lodRatio: 0.4,
            status: 'OFF'
        };

        bubblesFolder.add(bubbleLODData, 'lodDistance', 10, 50).name('LOD Distance').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.lodDistanceThreshold = value;
                const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
                if (camera) {
                    this.contents.world.bubbleSystem.forceUpdateLOD(camera);
                }
            }
        });

        bubblesFolder.add(bubbleLODData, 'lodRatio', 0.0, 1.0).name('LOD Keep %').onChange((value) => {
            if (this.contents.world && this.contents.world.bubbleSystem) {
                this.contents.world.bubbleSystem.lodReducedRatio = value;
                const camera = this.app.activeCamera?.camera ?? this.app.activeCamera;
                if (camera) {
                    this.contents.world.bubbleSystem.forceUpdateLOD(camera);
                }
            }
        });

        bubblesFolder.add(bubbleLODData, 'status').name('LOD Active').listen().disable();

        this.bubbleLODData = bubbleLODData;

        setInterval(() => {
            if (this.contents && this.contents.bvhManager) {
                const stats = this.contents.bvhManager.getStats()
                bvhStats.totalEntities = stats.totalEntities
                bvhStats.submarine = stats.submarine
                bvhStats.fish = stats.fish
                bvhStats.boids = stats.boids
                bvhStats.status = stats.enabled ? 'Enabled' : 'Disabled'
            }
            
            if (this.bubbleLODData && this.contents && this.contents.world) {
                const isActive = this.contents.world.getBubbleLODStatus();
                this.bubbleLODData.status = isActive ? 'ON' : 'OFF';
            }
        }, 500)
        
        const bvhFolder = this.datgui.addFolder('BVH Acceleration')

        
        bvhFolder.add(this.contents, 'bvhEnabled').name('Enable BVH').onChange((value) => {
            this.contents.toggleBVH(value)
        })

        bvhFolder.add(this.contents, 'bvhVisualize').name('Show Bounding Boxes').onChange((value) => {
            this.contents.toggleBVHVisualization(value)
        })

        /*
        bvhFolder.add(this.contents, 'bvhVisualizeStructure').name('Show Submarine BVH Structure').onChange((value) => {
           this.contents.toggleBVHStructureVisualization(value)
        })

        bvhFolder.add(this.contents, 'bvhDepth', 1, 20, 1).name('Submarine BVH Depth').onChange((value) => {
            this.contents.setBVHDepth(value)
        })
        
        bvhFolder.add(this.contents, 'bvhMaxBoxes', 500, 20000, 500).name('Max Boxes (Submarine)').onChange((value) => {
            this.contents.setBVHMaxBoxes(value)
        })
            */
        
        bvhFolder.open()

        const bvhStats = {
            totalEntities: 0,
            submarine: 0,
            fish: 0,
            boids: 0,
            status: 'Disabled'
        }
        
        bvhFolder.add(bvhStats, 'status').name('Status').listen().disable()
        bvhFolder.add(bvhStats, 'totalEntities').name('Total Entities').listen().disable()
        bvhFolder.add(bvhStats, 'submarine').name('Submarine').listen().disable()
        bvhFolder.add(bvhStats, 'fish').name('Large Fish').listen().disable()
        bvhFolder.add(bvhStats, 'boids').name('Boids').listen().disable()
        
        this.bvhStats = bvhStats
        setInterval(() => {
            if (this.contents && this.contents.bvhManager) {
                const stats = this.contents.bvhManager.getStats()
                bvhStats.totalEntities = stats.totalEntities
                bvhStats.submarine = stats.submarine
                bvhStats.fish = stats.fish
                bvhStats.boids = stats.boids
                bvhStats.status = stats.enabled ? 'Enabled' : 'Disabled'
            }
        }, 500)

        viewFolder.close();
        planeFolder.close();
        //cameraFolder.close();
        videoFolder.close();
        //dofFolder.close();
        //periscopeFolder.close();
        lightsFolder.close();
        //shieldFolder.close();
        flockingFolder.close();
        bubblesFolder.close();
        bvhFolder.close();
    }
}

export { MyGuiInterface };
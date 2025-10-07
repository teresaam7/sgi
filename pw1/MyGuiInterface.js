import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface  {

    /**
     * 
     * @param {MyApp} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects 
     */
    setContents(contents) {
        this.contents = contents
    }

    /**
     * Initialize the gui interface
     */
    init() {
        
        const data = {  
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
            'table diffuse color': this.contents.table ? this.contents.table.diffuseColor : "#876856",
            'table specular color': this.contents.table ? this.contents.table.specularColor : "#000000",
        };

        // Se já o adicionaste antes
        const paramsAxis = {visible: false};
        const axisFolder = this.datgui.addFolder('Axis');
        axisFolder.add(paramsAxis, 'visible').name('Visible')
        .onChange((value) => {
            this.contents.axis.visible = value;
        });


        // adds a folder to the gui interface for the plane
        const planeFolder = this.datgui.addFolder( 'Plane' );
        planeFolder.addColor( data, 'diffuse color' ).onChange( (value) => { this.contents.updateDiffusePlaneColor(value) } );
        planeFolder.addColor( data, 'specular color' ).onChange( (value) => { this.contents.updateSpecularPlaneColor(value) } );
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updatePlaneShininess(value) } );
        planeFolder.open();

        // adds a folder to the gui interface for the table
        const tableFolder = this.datgui.addFolder( 'Table' );
        tableFolder.addColor( data, 'table diffuse color' ).onChange( (value) => { this.contents.updateTableDiffuseColor(value) } );
        tableFolder.addColor( data, 'table specular color' ).onChange( (value) => { this.contents.updateTableSpecularColor(value) } );
        tableFolder.add(this.contents.table || { shininess: 90 }, 'shininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updateTableShininess(value) } );
        tableFolder.open();

        // adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 'Perspective','Perspective2', 'Left', 'Right', 'Top', 'Front', 'Back' ] ).name("active camera");
        // note that we are using a property from the app 
        cameraFolder.add(this.app.activeCamera.position, 'x', 0, 10).name("x coord")
        cameraFolder.open()

        // adds a folder to the gui interface for the laptop
        const laptopFolder = this.datgui.addFolder('Laptop');
        laptopFolder.add(this.contents.laptop.position, 'x', -1.5, 1.5).name("X Position");
        laptopFolder.add(this.contents.laptop.position, 'z', -1, 1).name("Z Position");
        laptopFolder.add(this.contents.laptop.rotation, 'y', 0, Math.PI * 2).name("Rotation");
        laptopFolder.open();

        const windowFolder = this.datgui.addFolder('Window');
        windowFolder.add(this.contents, 'windowWrapMode', ['Clamp to Edge', 'Repeat']).name("Wrap Mode").onChange((value) => {
            this.contents.updateWindowWrapMode(value);
        });
        windowFolder.open();
        const windowRotationData = { rotation: 0 };
        windowFolder.add(windowRotationData, 'rotation', 0, 360).name("Rotation (degrees)").onChange((value) => {
            this.contents.windowMaterial.map.rotation = value * (Math.PI / 180);
            this.contents.windowMaterial.map.needsUpdate = true;
        });
        windowFolder.add(this.contents, 'useWindowTexture').name("Use Window Texture").onChange((value) => {
            this.contents.updateUseWindowTexture(value);
        });

        // adds a folder to the gui interface for the laptop
        const paramsSpotlight = {visible: true, visibleHelper: false, angle: 20};
        const spotlightFolder = this.datgui.addFolder('Spotlight');
        spotlightFolder.add(paramsSpotlight, 'visible').name('Visible')
        .onChange((value) => {
            this.contents.lamp.spotLight.visible = value;
        });
        spotlightFolder.add(paramsSpotlight, 'visibleHelper').name('Helper Visible')
        .onChange((value) => {
            this.contents.lamp.spotLightHelper.visible = value;
        });

        spotlightFolder.addColor(this.contents.lamp.spotLight, 'color').name("Color");
        spotlightFolder.add(this.contents.lamp.spotLight, 'intensity', 0, 30).name("Intensity");
        spotlightFolder.add(this.contents.lamp.spotLight, 'distance', 0, 5).name("Limit distance").onChange(() => { this.contents.lamp.spotLightHelper.update();});
        spotlightFolder.add(paramsSpotlight, 'angle', 0, 50).name("Angle (°)")
        .onChange((value) => {
            const rad_angle = value / (180 / Math.PI);
            this.contents.lamp.spotLight.angle = rad_angle;
            this.contents.lamp.spotLightHelper.update();
        });
        spotlightFolder.add(this.contents.lamp.spotLight, 'penumbra', 0, 1).step(0.01).name("Penumbra")
        spotlightFolder.add(this.contents.lamp.spotLight, 'decay', 0, 4).step(0.1).name("Decay");
        spotlightFolder.open();
    }
}

export { MyGuiInterface };
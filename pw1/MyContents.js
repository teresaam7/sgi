import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';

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

        // box related attributes
        /*
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = true
        this.lastBoxEnabled = null
        this.boxDisplacement = new THREE.Vector3(0,2,0)
        */

        // plane related attributes
        this.diffusePlaneColor = "#da9a5e"
        this.specularPlaneColor = "#ffbe6ff"
        this.planeShininess = 30
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })

        // table related attributes
        this.diffuseTableColor = "#8B4513"
        this.specularTableColor = "#000000"
        this.tableShininess = 90
        this.tableTopMaterial = null
        this.tableLegMaterial = null
        this.tableTopMesh = null
        this.tableLegs = []
    }

    /**
     * builds the box mesh with material assigned
     */
    /*
    buildBox() {    
        let boxMaterial = new THREE.MeshPhongMaterial({ color: "#ffff77", 
        specular: "#000000", emissive: "#000000", shininess: 90 })

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(  this.boxMeshSize,  this.boxMeshSize,  this.boxMeshSize );
        this.boxMesh = new THREE.Mesh( box, boxMaterial );
        
        this.boxMesh.position.y = this.boxDisplacement.y;
        
        //this.boxMesh.rotation.x = Math.PI / 6;
        //this.boxMesh.rotation.x = Math.PI / 6;
        this.boxMesh.rotateX(Math.PI / 6);
        this.boxMesh.rotateX(Math.PI / 6);

        this.boxMesh.scale.x = 3;
        this.boxMesh.scale.y = 2;
        this.boxMesh.scale.z = 1;
    }
    */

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

        // this.buildBox()
        
        // Create a Plane Mesh with basic material
        
        let plane = new THREE.PlaneGeometry( 10, 10 );
        this.planeMesh = new THREE.Mesh( plane, this.planeMaterial );
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = -0;
        this.app.scene.add( this.planeMesh );

        this.buildWalls()
        this.buildTable()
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
     * rebuilds the box mesh if required
     * this method is called from the gui interface
     */
    /*
    rebuildBox() {
        // remove boxMesh if exists
        if (this.boxMesh !== undefined && this.boxMesh !== null) {  
            this.app.scene.remove(this.boxMesh)
        }
        this.buildBox();
        this.lastBoxEnabled = null
    }
    */
    
    /**
     * updates the box mesh if required
     * this method is called from the render method of the app
     * updates are trigered by boxEnabled property changes
     */
    /*
    updateBoxIfRequired() {
        if (this.boxEnabled !== this.lastBoxEnabled) {
            this.lastBoxEnabled = this.boxEnabled
            if (this.boxEnabled) {
                this.app.scene.add(this.boxMesh)
            }
            else {
                this.app.scene.remove(this.boxMesh)
            }
        }
    }
    */

    /**
     * updates the contents
     * this method is called from the render method of the app
     * 
     */
    update() {
        // check if box mesh needs to be updated
        // this.updateBoxIfRequired()

        // sets the box mesh position based on the displacement vector
        /*
        this.boxMesh.position.x = this.boxDisplacement.x
        this.boxMesh.position.y = this.boxDisplacement.y
        this.boxMesh.position.z = this.boxDisplacement.z
        */
    }

    buildWalls() {
        let wallGeometry = new THREE.PlaneGeometry( 10, 5 );

        const wallMaterial = new THREE.MeshPhongMaterial({ 
            color: this.diffusePlaneColor, specular: this.specularPlaneColor, emissive: "#000000", 
            shininess: this.planeShininess, side: THREE.DoubleSide });

        // Wall 1
        this.wall1Mesh = new THREE.Mesh( wallGeometry, wallMaterial );
        this.wall1Mesh.rotation.y = -Math.PI / 2;
        this.wall1Mesh.position.set(-5, 2.5, 0);
        this.app.scene.add( this.wall1Mesh );

        // Wall 2
        this.wall2Mesh = new THREE.Mesh( wallGeometry, wallMaterial );
        this.wall2Mesh.rotation.y = Math.PI / 2;
        this.wall2Mesh.position.set(5, 2.5, 0);
        this.app.scene.add( this.wall2Mesh );

        // Wall 3
        this.wall3Mesh = new THREE.Mesh( wallGeometry, wallMaterial );
        this.wall3Mesh.position.set(0, 2.5, -5);
        this.app.scene.add( this.wall3Mesh );

        // Wall 4
        this.wall4Mesh = new THREE.Mesh( wallGeometry, wallMaterial );
        this.wall4Mesh.rotation.y = Math.PI;
        this.wall4Mesh.position.set(0, 2.5, 5);
        this.app.scene.add( this.wall4Mesh );
    }

    updateTableColors() {
        if (this.tableTopMaterial) {
            this.tableTopMaterial.color.set(this.diffuseTableColor)
            this.tableTopMaterial.specular.set(this.specularTableColor)
            this.tableTopMaterial.shininess = this.tableShininess
        }
        if (this.tableLegMaterial) {
            this.tableLegMaterial.color.set(this.diffuseTableColor)
            this.tableLegMaterial.specular.set(this.specularTableColor)
            this.tableLegMaterial.shininess = this.tableShininess
        }
    }

    updateTableDiffuseColor(value) {
        this.diffuseTableColor = value
        this.updateTableColors()
    }

    updateTableSpecularColor(value) {
        this.specularTableColor = value
        this.updateTableColors()
    }

    updateTableShininess(value) {
        this.tableShininess = value
        this.updateTableColors()
    }

    buildTable() {
        // Table top
        let tableTopGeometry = new THREE.BoxGeometry( 3, 0.1, 2 );
        this.tableTopMaterial = new THREE.MeshPhongMaterial({ 
            color: this.diffuseTableColor, 
            specular: this.specularTableColor, 
            emissive: "#000000", 
            shininess: this.tableShininess 
        });
        this.tableTopMesh = new THREE.Mesh( tableTopGeometry, this.tableTopMaterial );
        this.tableTopMesh.position.set(0, 1, 0);
        this.app.scene.add( this.tableTopMesh );

        // Table legs
        let legGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 16);
        this.tableLegMaterial = new THREE.MeshPhongMaterial({ 
            color: this.diffuseTableColor, 
            specular: this.specularTableColor, 
            emissive: "#000000", 
            shininess: this.tableShininess 
        });

        let legPositions = [
            [-1.4, 0.5, -0.9],
            [1.4, 0.5, -0.9],
            [-1.4, 0.5, 0.9],
            [1.4, 0.5, 0.9]
        ];

        this.tableLegs = [];
        legPositions.forEach(pos => {
            let legMesh = new THREE.Mesh( legGeometry, this.tableLegMaterial );
            legMesh.position.set(pos[0], pos[1], pos[2]);
            this.tableLegs.push(legMesh);
            this.app.scene.add( legMesh );
        });
    }

}

export { MyContents };
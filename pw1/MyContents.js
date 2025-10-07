import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable } from './MyTable.js';
import { MyLaptop } from './MyLaptop.js';
import { MyMug } from './MyMug.js';
import { MyNotebook } from './MyNotebook.js';
import { MyPen } from './MyPen.js';
import { MyPlant } from './MyPlant.js';
import { MyLamp } from './MyLamp.js';
import { MyPainting } from './MyPainting.js';
import { MyWindow } from './MyWindow.js';
import { MyCat } from './MyCat.js';
import { MyChair } from './MyChair.js';
import { MyBookshelf } from './MyBookshelf.js';
import { MyLofiGirl } from './MyLofiGirl.js';
import { MyLights} from './MyLights.js';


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

        // plane related attributes
        this.diffusePlaneColor = "#da9a5e"    // "#808080" 
        this.specularPlaneColor = "#ffbe6f"   // "#808080"
        this.planeShininess = 30                // #100

        const textureLoader = new THREE.TextureLoader();
        const floorTexture = textureLoader.load("textures/floor.png");
        floorTexture.wrapS = THREE.RepeatWrapping;
        floorTexture.wrapT = THREE.RepeatWrapping;
        floorTexture.repeat.set(10, 10); 

        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, map: floorTexture,
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })

        const windowTexture = textureLoader.load("textures/window.jpg");
        windowTexture.wrapS = THREE.ClampToEdgeWrapping;
        windowTexture.wrapT = THREE.ClampToEdgeWrapping;
        this.windowMaterial = new THREE.MeshPhongMaterial({ 
            map: windowTexture,
            color:" #ffffff", 
            specular: this.specularPlaneColor, 
            emissive: "#000000", 
            shininess: this.planeShininess,
             side: THREE.DoubleSide
        });
        this.windowWrapMode = 'Clamp to Edge';
        this.useWindowTexture = false;


        this.columnsMaterial = new THREE.MeshStandardMaterial({ 
                        color: 0xc87b48,
                        specular: this.specularPlaneColor, 
                        shininess: this.planeShininess
                    });

        const wallTexture = textureLoader.load("textures/wall.png");
        wallTexture.wrapS = THREE.RepeatWrapping;
        wallTexture.wrapT = THREE.RepeatWrapping;
        wallTexture.repeat.set(20, 10); 
        wallTexture.center.set(0.5, 0.5); 

        const wallTexture2 = textureLoader.load("textures/wall2.png");
        wallTexture.wrapS = THREE.RepeatWrapping;
        wallTexture.wrapT = THREE.RepeatWrapping;
        wallTexture.repeat.set(20, 10); 
        wallTexture.center.set(0.5, 0.5); 

        this.wallMaterial = new THREE.MeshPhongMaterial({ 
            color: "#ffffff", 
            map: wallTexture,
            specular: this.specularPlaneColor, 
            shininess: this.planeShininess,
            side: THREE.DoubleSide 
        });
        this.wallTextureRepeatX = 20;
        this.wallTextureRepeatY = 10;

        this.wallMaterial2 = new THREE.MeshPhongMaterial({ 
            color: "#ffffff", 
            map: wallTexture2,
            specular: this.specularPlaneColor, 
            shininess: this.planeShininess,
            side: THREE.DoubleSide 
        });

        // At the desk
        this.table = null
        this.laptop = null
        this.mug = null
        this.notebook = null
        this.pen = null
        this.plant = null;
        this.lamp = null;
        this.chair = null;
        this.lofiGirl = null;

        // Paintings
        this.painting1 = null
        this.painting2 = null

        // Window and friendly cat
        this.window = null
        this.cat = null

        // Decorations
        this.bookshelves = [];
        this.lights = null;
    }

    /**
     * initializes the contents
     */
    init() {
       
        // create once 
        if (this.axis === null) {
            // create and attach the axis to the scene
            this.axis = new MyAxis(this)
            this.axis.visible = false;
            this.app.scene.add(this.axis)
        }

        // Add an ambient light
        const ambientLight = new THREE.AmbientLight( 0xffffff ); 
        this.app.scene.add( ambientLight );

        // Create a Plane Mesh with basic material
        let plane = new THREE.PlaneGeometry( 10, 10 );
        this.planeMesh = new THREE.Mesh( plane, this.planeMaterial );
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = -0;
        this.app.scene.add( this.planeMesh );

        // Build scene
        this.buildWalls()
        this.buildTable()
        this.buildLaptop()
        this.buildMug()
        this.buildNotebook()
        this.buildPen()
        this.buildPlant()
        this.buildLamp()
        this.buildPaintings()
        this.buildCat()
        this.buildChair()
        this.buildBookshelves()
        this.buildLofiGirl()
        this.buildLights()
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


    updateWindowWrapMode(value) {
        this.windowWrapMode = value;
        if (this.windowMaterial && this.windowMaterial.map) {
            const wrapMode = value === 'Repeat' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            this.windowMaterial.map.wrapS = wrapMode;
            this.windowMaterial.map.wrapT = wrapMode;
            this.windowMaterial.map.needsUpdate = true;
        }
    }

    updateUseWindowTexture(value) {
        this.useWindowTexture = value;
        if (this.wall1Mesh) {
            if (value) {
                this.wall1Mesh.material = this.windowMaterial;
            } else {
                const wallMaterial = new THREE.MeshPhongMaterial({ 
                    color: this.diffusePlaneColor, 
                    side: THREE.DoubleSide 
                });
                this.wall1Mesh.material = wallMaterial;
            }
        }
    }
    

    update() {}

    updateTableDiffuseColor(value) {
        if (this.table) {
            this.table.updateDiffuseColor(value);
        }
    }

    updateTableSpecularColor(value) {
        if (this.table) {
            this.table.updateSpecularColor(value);
        }
    }

    updateTableShininess(value) {
        if (this.table) {
            this.table.updateShininess(value);
        }
    }


    buildWalls() {
        let wallGeometry = new THREE.PlaneGeometry(10, 5);
        const columnGeometry = new THREE.BoxGeometry(0.2, 5, 0.2);



        const wallMaterial = this.wallMaterial;
        const wallMaterial2 = this.wallMaterial2;

        const pinkWallMaterial = new THREE.MeshPhongMaterial({ 
            color: "#C37D92", 
            specular: this.specularPlaneColor, 
            emissive: "#000000", 
            shininess: this.planeShininess,
            side: THREE.DoubleSide 
        });


        // Wall 1
        this.wall1Mesh = new THREE.Mesh(wallGeometry, wallMaterial);
        this.wall1Mesh.rotation.y = -Math.PI / 2;
        this.wall1Mesh.position.set(-5, 2.5, 0);
        const windowSize = 1;
        this.windowMaterial.map.repeat.set(windowSize*4, windowSize*2);
        this.windowMaterial.map.offset.set((1 - windowSize * 4) / 2, (1 - windowSize * 2) / 2);
        this.app.scene.add(this.wall1Mesh);

        const windowWidth = 4;
        const windowHeight = 3;
        const windowPosY = 2.8;

        // Wall 2
        
        // above the window
        const topWallHeight = 5 - (windowPosY + windowHeight/2);
        if (topWallHeight > 0) {
            const topWallGeometry = new THREE.PlaneGeometry(10, topWallHeight);
            // Adjust UVs based on the portion of the wall
            const uvAttribute = topWallGeometry.attributes.uv;
            for (let i = 0; i < uvAttribute.count; i++) {
                uvAttribute.setXY(i, 
                    uvAttribute.getX(i) * (10/10), 
                    uvAttribute.getY(i) * (topWallHeight/5)
                );
            }
            const topWallMesh = new THREE.Mesh(topWallGeometry, wallMaterial);
            topWallMesh.rotation.y = Math.PI / 2;
            topWallMesh.position.set(5, 5 - topWallHeight/2, 0);
            this.app.scene.add(topWallMesh);
        }

        // below the window
        const bottomWallHeight = windowPosY - windowHeight/2;
        if (bottomWallHeight > 0) {
            const bottomWallGeometry = new THREE.PlaneGeometry(10, bottomWallHeight);
            const uvAttribute = bottomWallGeometry.attributes.uv;
            for (let i = 0; i < uvAttribute.count; i++) {
                uvAttribute.setXY(i, 
                    uvAttribute.getX(i) * (10/10), 
                    uvAttribute.getY(i) * (bottomWallHeight/5)
                );
            }
            const bottomWallMesh = new THREE.Mesh(bottomWallGeometry, wallMaterial2);
            bottomWallMesh.rotation.y = Math.PI / 2;
            bottomWallMesh.position.set(5, bottomWallHeight/2, 0);
            this.app.scene.add(bottomWallMesh);
        }

        // left wall
        const leftWallWidth = 5 - windowWidth/2;
        if (leftWallWidth > 0) {
            const leftWallGeometry = new THREE.PlaneGeometry(leftWallWidth, windowHeight);
            const uvAttribute = leftWallGeometry.attributes.uv;
            for (let i = 0; i < uvAttribute.count; i++) {
                uvAttribute.setXY(i, 
                    uvAttribute.getX(i) * (leftWallWidth/10), 
                    uvAttribute.getY(i) * (windowHeight/5)
                );
            }
            const leftWallMesh = new THREE.Mesh(leftWallGeometry, wallMaterial);
            leftWallMesh.rotation.y = Math.PI / 2;
            leftWallMesh.position.set(5, windowPosY, -5 + leftWallWidth/2);
            this.app.scene.add(leftWallMesh);
        }

        // right wall
        const rightWallWidth = 5 - windowWidth/2;
        if (rightWallWidth > 0) {
            const rightWallGeometry = new THREE.PlaneGeometry(rightWallWidth, windowHeight);
            const uvAttribute = rightWallGeometry.attributes.uv;
            for (let i = 0; i < uvAttribute.count; i++) {
                uvAttribute.setXY(i, 
                    uvAttribute.getX(i) * (rightWallWidth/10), 
                    uvAttribute.getY(i) * (windowHeight/5)
                );
            }
            const rightWallMesh = new THREE.Mesh(rightWallGeometry, wallMaterial);
            rightWallMesh.rotation.y = Math.PI / 2;
            rightWallMesh.position.set(5, windowPosY, 5 - rightWallWidth/2);
            this.app.scene.add(rightWallMesh);


        // Landscape outside the window -- Wall 2
        if (this.window === null) {
            this.window = new MyWindow(this.app, 'textures/landscape.png', 4, 3);
            this.window.position.set(4.95, 2.8, 0);
            this.window.rotation.y = -Math.PI / 2;
            this.app.scene.add(this.window);
        }

        // Wall 3
        this.wall3Mesh = new THREE.Mesh(wallGeometry, wallMaterial);
        this.wall3Mesh.position.set(0, 2.5, -5);
        this.app.scene.add(this.wall3Mesh);

        // Wall 4
        this.wall4Mesh = new THREE.Mesh(wallGeometry, wallMaterial);
        this.wall4Mesh.rotation.y = Math.PI;
        this.wall4Mesh.position.set(0, 2.5, 5);
        this.app.scene.add(this.wall4Mesh);

        //Columns
        const column1 = new THREE.Mesh(columnGeometry, this.columnsMaterial);
        column1.position.set(4.88, 2.5, -4.88);
        this.app.scene.add(column1);

        const column2 = new THREE.Mesh(columnGeometry, this.columnsMaterial);
        column2.position.set(-4.88, 2.5, -4.88);
        this.app.scene.add(column2);

        const column3 = new THREE.Mesh(columnGeometry, this.columnsMaterial);
        column3.position.set(-4.88, 2.5, 4.88);
        this.app.scene.add(column3);

        const column4 = new THREE.Mesh(columnGeometry, this.columnsMaterial);
        column4.position.set(4.88, 2.5, 4.88);
        this.app.scene.add(column4);
        }
    }

    buildTable() {
        if (this.table === null) {
            this.table = new MyTable(this.app);
            this.app.scene.add(this.table);
        }
    }

    buildLaptop() {
        if (this.laptop === null) {
            this.laptop = new MyLaptop(this.app);
            this.app.scene.add(this.laptop);
        }
    }

    buildMug() {
        if (this.mug === null) {
            this.mug = new MyMug(this.app);
            this.mug.position.set(0.8, 1.15, 0.5); 
            this.app.scene.add(this.mug);
        }
    }

    buildNotebook() {
        if (this.notebook === null) {
            this.notebook = new MyNotebook(this.app);
            this.app.scene.add(this.notebook);
        }
    }

    buildPen() {
        if (this.pen === null) {
            this.pen = new MyPen(this.app);
            this.app.scene.add(this.pen);
        }
    }

    buildPlant() {
        if (this.plant === null) {
            this.plant = new MyPlant(this.app);
            this.app.scene.add(this.plant);
        }
    }

    buildLamp() {
        if (this.lamp === null) {
            this.lamp = new MyLamp(this.app);
            this.app.scene.add(this.lamp);
        }
    }

    buildPaintings() {
        if (this.painting1 === null) {
            this.painting1 = new MyPainting(this.app, 'textures/grouppic.jpeg', 2, 2);
            this.painting1.position.set(-2, 3, -4.97);
            this.app.scene.add(this.painting1);
        }

        if (this.painting2 === null) {
            this.painting2 = new MyPainting(this.app, 'textures/girls.png', 3, 2);
            this.painting2.position.set(2, 3, -4.97);
            this.app.scene.add(this.painting2);
        }
    }

    buildCat() {
        if (this.cat === null) {
            this.cat = new MyCat(this.app);
            this.cat.position.set(4.7, 1.3, 0.6); 
            this.cat.scale.set(0.6, 0.6, 0.6);

            this.cat.rotation.y = Math.PI; 
            this.app.scene.add(this.cat);
        }
    }

    buildBookshelves() {
        // Left 
        const bookshelf1 = new MyBookshelf(this.app);
        bookshelf1.position.set(-4.7, 1.5, -2.5);
        bookshelf1.rotation.y = Math.PI / 2;
        this.app.scene.add(bookshelf1);
        this.bookshelves.push(bookshelf1);

        // Right 
        const bookshelf2 = new MyBookshelf(this.app);
        bookshelf2.position.set(-4.7, 1.5, 2.5);
        bookshelf2.rotation.y = Math.PI / 2;
        this.app.scene.add(bookshelf2);
        this.bookshelves.push(bookshelf2);
    }

    buildChair() {
        if (this.chair === null) {
            this.chair = new MyChair();
            this.app.scene.add(this.chair);
        }
    }

    buildLofiGirl() {
        if (this.lofiGirl === null) {
            this.lofiGirl = new MyLofiGirl();
            this.lofiGirl.position.set(0, 0.5, 1.3);
            this.lofiGirl.rotation.y = Math.PI;
            this.lofiGirl.scale.set(0.7, 0.7, 0.7);
            this.app.scene.add(this.lofiGirl);
        }
    }

    buildLights() {
        if (this.lights === null) {
            this.lights = new MyLights();
            this.app.scene.add(this.lights);
        }
    }
}

export { MyContents };
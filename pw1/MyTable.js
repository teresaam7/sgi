import * as THREE from 'three';

/**
 * This class represents a 3D table object
 */
class MyTable extends THREE.Object3D {
   
    constructor(app, diffuseColor = "#876856", specularColor = "#000000", shininess = 90) {
        super();
        this.app = app;
        this.type = 'Group';

        // Material properties for table top
        this.diffuseColor = diffuseColor;
        this.specularColor = specularColor;
        this.shininess = shininess;

        // Material properties for legs 
        this.legDiffuseColor = "#FFD700"; 
        this.legSpecularColor = "#FFFFFF";  
        this.legShininess = 100;           

        // Material instances
        this.tableTopMaterial = null;
        this.tableLegMaterial = null;

        // Meshes
        this.tableTopMesh = null;
        this.tableLegs = [];

        this.loadTexture();
        // Build the table
        this.buildTable();
    }

    loadTexture() {
            const textureLoader = new THREE.TextureLoader();
            this.tableTopTexture = textureLoader.load(
                'textures/table_top.png',
                (texture) => {
                    this.tableTopTexture.wrapS = THREE.MirroredRepeatWrapping;
                    this.tableTopTexture.wrapT = THREE.MirroredRepeatWrapping;
                    this.tableTopTexture.repeat.set(1, 1);
                    this.buildTable();
                },
                undefined,
                (error) => {
                    console.warn('Table top texture not found, building table with default material');
                    this.buildTable();
                }
            );
        }

    /**
     * Creates the table with its components
     */
    buildTable() {
        // Create materials
        this.tableTopMaterial = new THREE.MeshPhongMaterial({ 
            color: this.diffuseColor, 
            map: this.tableTopTexture,
            specular: this.specularColor, 
            roughness: 0.3,
            metalness: 0.0,
            emissive: "#000000", 
            shininess: this.shininess 
        });

        this.tableLegMaterial = new THREE.MeshStandardMaterial({ 
            color: this.legDiffuseColor,
            specular: this.legSpecularColor, 
            metalness: 1.0,   
            roughness: 0.2,   
            emissive: "#000000",
            shininess: this.legShininess

        });

        // Table top
        const tableTopGeometry = new THREE.BoxGeometry(3, 0.1, 2);
        this.tableTopMesh = new THREE.Mesh(tableTopGeometry, this.tableTopMaterial);
        this.tableTopMesh.position.set(0, 1, 0);
        this.add(this.tableTopMesh);

        // Table legs
        const legGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 16);
        const legPositions = [
            [-1.4, 0.5, -0.9],
            [1.4, 0.5, -0.9],
            [-1.4, 0.5, 0.9],
            [1.4, 0.5, 0.9]
        ];

        legPositions.forEach(pos => {
            const legMesh = new THREE.Mesh(legGeometry, this.tableLegMaterial);
            legMesh.position.set(pos[0], pos[1], pos[2]);
            this.tableLegs.push(legMesh);
            this.add(legMesh);
        });
    }

    updateMaterials() {
        if (this.tableTopMaterial) {
            this.tableTopMaterial.color.set(this.diffuseColor);
            this.tableTopMaterial.specular.set(this.specularColor);
            this.tableTopMaterial.shininess = this.shininess;
        }
        if (this.tableLegMaterial) {
            this.tableLegMaterial.color.set(this.legDiffuseColor);
        }
    }

    updateDiffuseColor(color) {
        this.diffuseColor = color;
        this.updateMaterials();
    }

    updateSpecularColor(color) {
        this.specularColor = color;
        this.updateMaterials();
    }


    updateShininess(value) {
        this.shininess = value;
        this.updateMaterials();
    }
}

MyTable.prototype.isGroup = true;

export { MyTable };
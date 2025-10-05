import * as THREE from 'three';

/**
 *  Lamp object
 */
class MyLights extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';
        
        this.materials = {};
        this.leafTexture = null;

        this.stringCurve = null;
        this.buildLights();
    }
    
    createMaterials() {
        this.materials = {
            string: new THREE.MeshStandardMaterial({color: 0x333333, roughness: 0.5})
        };
    }

    
    buildCurve() {
        const stringPoints = [];
        const numSegments = 100;
        for (let i = 0; i < numSegments; i++) {
            const t = i / numSegments;
            const x = t * 2.5 - 1.25;
            const frequency = 4;
            const y = Math.cos(t * Math.PI * frequency) * 0.3 + 0.1;
            const z = -0.4;
            stringPoints.push(new THREE.Vector3(x, y, z));
        }
        this.stringCurve = new THREE.CatmullRomCurve3(stringPoints);
    }


    buildString() {
        const stringGeometry = new THREE.TubeGeometry(this.stringCurve, 100, 0.02, 8, false);
        const stringMesh = new THREE.Mesh(stringGeometry, this.materials.string);
        this.add(stringMesh);
    }

    buildBulbs() {
        const numLights = 15;
        const colors = [0xff6b6b, 0x4ecdc4, 0xffe66d, 0xa8e6cf, 0xff8c94, 0xc7ceea];

        const vertices = [
            1, 0, 0,  -1, 0, 0,  0, 1, 0,
            0, -1, 0,  0, 0, 1,  0, 0, -1
        ];
        const indices = [
            0, 2, 4,  0, 4, 3,  0, 3, 5,  0, 5, 2,
            1, 2, 5,  1, 5, 3,  1, 3, 4,  1, 4, 2
        ];
        const bulbGeometry = new THREE.PolyhedronGeometry(vertices, indices, 0.08, 0);

        for (let i = 1; i < numLights-1; i++) {
            const t = i / (numLights - 1);
            const point = this.stringCurve.getPoint(t);
            const color = colors[i % colors.length];

            const bulbMaterial = new THREE.MeshStandardMaterial({color: color, emissive: color, emissiveIntensity: 0.3, roughness: 0.5, metalness: 0.2});
            const bulbMesh = new THREE.Mesh(bulbGeometry, bulbMaterial);
            bulbMesh.position.copy(point);
            bulbMesh.position.y -= 0.18;
            this.add(bulbMesh);

            const pointLight = new THREE.PointLight(color, 0.1, 3);
            pointLight.position.copy(bulbMesh.position);
            this.add(pointLight);
        }
    }


    
    buildLights() {
        this.createMaterials();
        
        this.buildCurve();
        this.buildString();
        this.buildBulbs();
        
        this.position.set(-4.3, 2, 0);
        this.scale.set(1.2, 1, 1);
        this.rotation.y = Math.PI / 2;
    }
    
    dispose() {
        this.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
    }
}

MyLights.prototype.isGroup = true;
export { MyLights };
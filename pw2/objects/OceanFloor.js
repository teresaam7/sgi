import * as THREE from 'three';

class OceanFloor extends THREE.Object3D {
    constructor({
        width = 40,
        height = 40,
        widthSegments = 80,
        heightSegments = 80,
        diffuseColor = "#FFFFFF",
        specularColor = "#777777",
        shininess = 30,
        texturePath = 'textures/sand.jpg',
        textureRepeat = { x: 10, y: 10 }
    } = {}) {
        super();

        this.width = width;
        this.height = height;
        this.diffuseColor = diffuseColor;
        this.specularColor = specularColor;
        this.shininess = shininess;

        const planeGeometry = new THREE.PlaneGeometry(
            this.width, 
            this.height, 
            widthSegments, 
            heightSegments
        );

        this.applyWaveDisplacement(planeGeometry);

        const textureLoader = new THREE.TextureLoader();
        const sandTexture = textureLoader.load(texturePath);
        sandTexture.wrapS = THREE.RepeatWrapping;
        sandTexture.wrapT = THREE.RepeatWrapping;
        sandTexture.repeat.set(textureRepeat.x, textureRepeat.y);

        this.material = new THREE.MeshPhongMaterial({
            map: sandTexture,
            color: this.diffuseColor,
            specular: this.specularColor,
            emissive: "#000000",
            shininess: this.shininess
        });

        this.mesh = new THREE.Mesh(planeGeometry, this.material);
        this.mesh.rotation.x = -Math.PI / 2; 
        this.mesh.position.y = 0;
        this.mesh.receiveShadow = true;

        this.add(this.mesh);
    }

    applyWaveDisplacement(geometry) {
        const pos = geometry.attributes.position;
        
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            
            const wave = Math.sin(x * 4) * 0.02 + 
                        Math.sin(y * 5) * 0.015 + 
                        Math.cos(x * 3 + y * 2) * 0.01;
            
            const displacement = wave + (Math.random() - 0.5) * 0.01;
            
            pos.setZ(i, displacement);
        }
        
        geometry.computeVertexNormals();
    }

    updateDiffuseColor(color) {
        this.diffuseColor = color;
        this.material.color.set(color);
    }

    updateSpecularColor(color) {
        this.specularColor = color;
        this.material.specular.set(color);
    }


    updateShininess(value) {
        this.shininess = value;
        this.material.shininess = value;
    }


    updateWireframe(value) {
        this.material.wireframe = value;
    }


    getHeightAt(worldX, worldZ) {
        const localX = worldX;
        const localZ = worldZ;
        
        const wave = Math.sin(localX * 4) * 0.02 + 
                    Math.sin(localZ * 5) * 0.015 + 
                    Math.cos(localX * 3 + localZ * 2) * 0.01;
        
        return wave;
    }
}

export { OceanFloor };

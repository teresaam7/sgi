import * as THREE from 'three';

class OceanFloor extends THREE.Object3D {
    constructor({
        radius = 15,
        radialSegments = 64,
        circleSegments = 32,
        diffuseColor = "#FFFFFF",
        specularColor = "#777777",
        shininess = 30,
        texturePath = 'textures/sand.jpg',
        displacementMapPath = 'textures/sand_displacement.jpg',
        displacementScale = 0.3,
        textureRepeat = { x: 10, y: 10 },
        renderer = null
    } = {}) {
        super();

        this.radius = radius;
        this.diffuseColor = diffuseColor;
        this.specularColor = specularColor;
        this.shininess = shininess;
        this.renderer = renderer;
        this.anisotropicFiltering = true;

        const planeGeometry = new THREE.PlaneGeometry(
            this.radius * 2,
            this.radius * 2,
            radialSegments, 
            radialSegments   
        );

        this.applyWaveDisplacement(planeGeometry);

        const circleGeometry = planeGeometry; 

        const textureLoader = new THREE.TextureLoader();
        const sandTexture = textureLoader.load(texturePath);
        sandTexture.wrapS = THREE.RepeatWrapping;
        sandTexture.wrapT = THREE.RepeatWrapping;
        sandTexture.repeat.set(textureRepeat.x, textureRepeat.y);
        this.sandTexture = sandTexture;
        
        if (this.renderer && this.anisotropicFiltering) {
            this.sandTexture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        }

        const displacementMap = textureLoader.load(displacementMapPath);
        displacementMap.wrapS = THREE.RepeatWrapping;
        displacementMap.wrapT = THREE.RepeatWrapping;
        displacementMap.repeat.set(textureRepeat.x, textureRepeat.y);
        this.displacementMap = displacementMap;
        
        if (this.renderer && this.anisotropicFiltering) {
            this.displacementMap.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        }

        // Use alphaTest with transparent=false to avoid blending/sorting issues in post-processing
        this.material = new THREE.MeshPhongMaterial({
            map: sandTexture,
            displacementMap: displacementMap,
            displacementScale: displacementScale,
            color: this.diffuseColor,
            specular: this.specularColor,
            emissive: "#000000",
            shininess: this.shininess,
            alphaTest: 0.5,
            transparent: false,
            depthWrite: true,
            side: THREE.DoubleSide
        });

        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = 'rgba(0, 0, 0, 0)';
        ctx.fillRect(0, 0, size, size);

        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();

        const alphaMap = new THREE.CanvasTexture(canvas);
        this.material.alphaMap = alphaMap;

        this.mesh = new THREE.Mesh(circleGeometry, this.material);
        this.mesh.rotation.x = -Math.PI / 2; 
        this.mesh.position.y = 0;
        this.mesh.receiveShadow = true;

        this.add(this.mesh);

        this.mesh.position.y = 0;
        this.mesh.receiveShadow = true;

        this.add(this.mesh);

        // Adicionar borda tipo tubo circular
        const borderCurve = new THREE.EllipseCurve(
            0, 0,           // centro
            this.radius, this.radius,  // raios x e y
            0, 2 * Math.PI, // ângulo inicial e final
            false,          // sentido horário
            0               // rotação
        );
        
        const points = borderCurve.getPoints(64);
        const borderPath = new THREE.CatmullRomCurve3(
            points.map(p => new THREE.Vector3(p.x, 0, p.y))
        );
        borderPath.closed = true;
        
        const tubeGeometry = new THREE.TubeGeometry(
            borderPath,
            64,      // segmentos tubulares
            0.15,    // raio do tubo
            8,       // segmentos radiais
            true     // fechado
        );
        
        const borderMaterial = new THREE.MeshPhongMaterial({
            color: "#666666",
            specular: "#333333",
            shininess: 25
        });
        
        this.borderMesh = new THREE.Mesh(tubeGeometry, borderMaterial);
        this.borderMesh.position.y = 0.05;
        this.borderMesh.receiveShadow = true;
        this.borderMesh.castShadow = true;
        
        this.add(this.borderMesh);
    }

    applyWaveDisplacement(geometry) {
        const pos = geometry.attributes.position;
        
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            
            if (z < -999) continue;
            
            const distanceFromCenter = Math.sqrt(x * x + y * y);
            
            if (distanceFromCenter <= this.radius) {
                const angle = Math.atan2(y, x);
                
                const wave = Math.sin(x * 4) * 0.02 + 
                            Math.sin(y * 5) * 0.015 + 
                            Math.cos(x * 3 + y * 2) * 0.01 +
                            Math.sin(distanceFromCenter * 3 + angle * 2) * 0.015; 
                
                const displacement = wave + (Math.random() - 0.5) * 0.01;
                
                pos.setZ(i, displacement);
            }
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

    updateAnisotropicFiltering(value) {
        this.anisotropicFiltering = value;
        if (this.renderer) {
            const maxAnisotropy = value ? this.renderer.capabilities.getMaxAnisotropy() : 1;
            if (this.sandTexture) {
                this.sandTexture.anisotropy = maxAnisotropy;
                this.sandTexture.needsUpdate = true;
            }
            if (this.displacementMap) {
                this.displacementMap.anisotropy = maxAnisotropy;
                this.displacementMap.needsUpdate = true;
            }
        }
    }

    getHeightAt(worldX, worldZ) {
        const localX = worldX;
        const localZ = worldZ;
        
        const distanceFromCenter = Math.sqrt(localX * localX + localZ * localZ);
        const angle = Math.atan2(localZ, localX);
        
        const wave = Math.sin(localX * 4) * 0.02 + 
                    Math.sin(localZ * 5) * 0.015 + 
                    Math.cos(localX * 3 + localZ * 2) * 0.01 +
                    Math.sin(distanceFromCenter * 3 + angle * 2) * 0.015;
        
        return wave;
    }
}

export { OceanFloor };
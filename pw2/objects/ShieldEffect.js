import * as THREE from 'three';

/**
 * Shield effect with Fresnel-based edge glow
 */
class ShieldEffect extends THREE.Object3D {
    constructor(options = {}) {
        super();

        this.shieldRadius = options.radius || 2.5;
        this.glowColor = new THREE.Color(options.color || 0x00ffff);
        this.intensity = options.intensity || 1.5;
        this.opacity = options.opacity || 0.4;
        this.pulseSpeed = options.pulseSpeed || 1.0;
        
        this.time = 0;
        this.isActive = false;

        this.createShieldMaterial();
        this.createShield();
    }

    createShieldMaterial() {
        // Vertex shader with Fresnel calculation
        const vertexShader = `
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        // Fragment shader with Fresnel edge glow
        const fragmentShader = `
            uniform vec3 glowColor;
            uniform float intensity;
            uniform float opacity;
            uniform float time;
            
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            
            void main() {
                // Fresnel effect - more glow at edges
                vec3 viewDir = normalize(vViewPosition);
                float fresnel = dot(viewDir, vNormal);
                fresnel = clamp(1.0 - fresnel, 0.0, 1.0);
                
                // Enhanced edge glow with power function
                float glowStrength = pow(fresnel, 2.5);
                
                // Pulsing effect
                float pulse = 0.8 + 0.2 * sin(time * 2.0);
                glowStrength *= pulse;
                
                // Animated energy patterns
                float pattern = sin(vNormal.y * 10.0 + time * 3.0) * 0.1 + 0.9;
                glowStrength *= pattern;
                
                // Calculate final color
                vec3 finalColor = glowColor * glowStrength * intensity;
                float finalOpacity = glowStrength * opacity;
                
                gl_FragColor = vec4(finalColor, finalOpacity);
            }
        `;

        this.shieldMaterial = new THREE.ShaderMaterial({
            uniforms: {
                glowColor: { value: this.glowColor },
                intensity: { value: this.intensity },
                opacity: { value: this.opacity },
                time: { value: 0.0 }
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            transparent: true,
            side: THREE.FrontSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
    }

    createShield() {
        // Create ellipsoid shield to match submarine shape
        const geometry = new THREE.SphereGeometry(1, 32, 32);
        
        this.shieldMesh = new THREE.Mesh(geometry, this.shieldMaterial);
        this.shieldMesh.scale.set(
            this.shieldRadius * 1.8,  // Elongated along submarine length
            this.shieldRadius * 0.8,   // Narrower vertically
            this.shieldRadius * 0.8    // Narrower on sides
        );
        
        this.shieldMesh.visible = false;
        this.add(this.shieldMesh);

        // Add back face for double-sided glow effect
        const backMaterial = this.shieldMaterial.clone();
        backMaterial.side = THREE.BackSide;
        
        this.shieldMeshBack = new THREE.Mesh(geometry, backMaterial);
        this.shieldMeshBack.scale.copy(this.shieldMesh.scale);
        this.shieldMeshBack.visible = false;
        this.add(this.shieldMeshBack);
    }

    activate() {
        this.isActive = true;
        if (this.shieldMesh) this.shieldMesh.visible = true;
        if (this.shieldMeshBack) this.shieldMeshBack.visible = true;
    }

    deactivate() {
        this.isActive = false;
        if (this.shieldMesh) this.shieldMesh.visible = false;
        if (this.shieldMeshBack) this.shieldMeshBack.visible = false;
    }

    toggle() {
        if (this.isActive) {
            this.deactivate();
        } else {
            this.activate();
        }
    }

    setColor(color) {
        this.glowColor.set(color);
        this.shieldMaterial.uniforms.glowColor.value = this.glowColor;
        if (this.shieldMeshBack) {
            this.shieldMeshBack.material.uniforms.glowColor.value = this.glowColor;
        }
    }

    setIntensity(value) {
        this.intensity = value;
        this.shieldMaterial.uniforms.intensity.value = value;
        if (this.shieldMeshBack) {
            this.shieldMeshBack.material.uniforms.intensity.value = value;
        }
    }

    setOpacity(value) {
        this.opacity = value;
        this.shieldMaterial.uniforms.opacity.value = value;
        if (this.shieldMeshBack) {
            this.shieldMeshBack.material.uniforms.opacity.value = value;
        }
    }

    setPulseSpeed(value) {
        this.pulseSpeed = value;
    }

    update(deltaTime) {
        if (!this.isActive) return;
        
        this.time += deltaTime * this.pulseSpeed;
        
        // Update shader uniforms
        this.shieldMaterial.uniforms.time.value = this.time;
        if (this.shieldMeshBack) {
            this.shieldMeshBack.material.uniforms.time.value = this.time;
        }
    }

    dispose() {
        if (this.shieldMesh) {
            this.shieldMesh.geometry.dispose();
            this.shieldMesh.material.dispose();
        }
        if (this.shieldMeshBack) {
            this.shieldMeshBack.geometry.dispose();
            this.shieldMeshBack.material.dispose();
        }
    }
}

export { ShieldEffect };
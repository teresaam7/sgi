import * as THREE from 'three';

class ShieldEffect extends THREE.Object3D {
    constructor(options = {}) {
        super();

        this.shieldRadius = options.radius || 2.5;
        this.glowColor = new THREE.Color(options.color || 0x00ffff);
        this.intensity = options.intensity || 1.5;
        this.opacity = options.opacity || 0.4;
        this.pulseSpeed = options.pulseSpeed || 1.0;
        this.edgeThickness = options.edgeThickness || 0.3;
        
        this.time = 0;
        this.isActive = false;

        this.createShieldMaterial();
        this.createShield();
    }

    createShieldMaterial() {
        const vertexShader = `
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;
            
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        const fragmentShader = `
            uniform vec3 glowColor;
            uniform float intensity;
            uniform float opacity;
            uniform float time;
            uniform float edgeThickness;
            uniform float edgeIntensity;
            
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;
            
            void main() {
                vec3 N = normalize(vNormal);
                vec3 viewDir = normalize(vViewPosition);
                
                float fresnel = dot(viewDir, N);
                fresnel = clamp(1.0 - fresnel, 0.0, 1.0);
                
                float edgeFactor = pow(fresnel, 3.0);
                float edge = smoothstep(1.0 - edgeThickness, 1.0, edgeFactor);
                
                float baseOpacity = 0.2;
                float glowStrength = baseOpacity + pow(fresnel, 2.0) * (1.0 - baseOpacity);
                
                float pulse = 0.85 + 0.15 * sin(time * 2.0);
                glowStrength *= pulse;
                
                float pattern = sin(N.y * 10.0 + time * 3.0) * 0.08 + 0.92;
                glowStrength *= pattern;
                
                vec3 baseColor = glowColor * intensity;
                vec3 edgeColor = glowColor * intensity * edgeIntensity;
                vec3 finalColor = mix(baseColor, edgeColor, edge);
                
                float edgeGlow = edge * edgeIntensity * 0.3;
                float finalOpacity = (glowStrength + edgeGlow) * opacity;
                finalOpacity = max(finalOpacity, 0.03);
                
                gl_FragColor = vec4(finalColor, finalOpacity);
            }
        `;

        this.shieldMaterial = new THREE.ShaderMaterial({
            uniforms: {
                glowColor: { value: this.glowColor },
                intensity: { value: this.intensity },
                opacity: { value: this.opacity },
                time: { value: 0.0 },
                edgeThickness: { value: this.edgeThickness },
                edgeIntensity: { value: this.edgeIntensity }
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            transparent: true,
            depthWrite: false,
            depthTest: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
    }

    createShield() {
        const geometry = new THREE.SphereGeometry(1, 32, 32);
        
        this.shieldMesh = new THREE.Mesh(geometry, this.shieldMaterial);
        this.shieldMesh.scale.set(
            this.shieldRadius * 1.6,
            this.shieldRadius * 1.2,
            this.shieldRadius * 0.6
        );
        
        this.shieldMesh.visible = false;
        this.shieldMesh.renderOrder = 999;
        this.add(this.shieldMesh);
    }

    activate() {
        this.isActive = true;
        if (this.shieldMesh) this.shieldMesh.visible = true;
    }

    deactivate() {
        this.isActive = false;
        if (this.shieldMesh) this.shieldMesh.visible = false;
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
    }

    setIntensity(value) {
        this.intensity = value;
        this.shieldMaterial.uniforms.intensity.value = value;
    }

    setOpacity(value) {
        this.opacity = value;
        this.shieldMaterial.uniforms.opacity.value = value;
    }

    setPulseSpeed(value) {
        this.pulseSpeed = value;
    }

    setEdgeThickness(value) {
        this.edgeThickness = value;
        this.shieldMaterial.uniforms.edgeThickness.value = value;
    }

    setEdgeIntensity(value) {
        this.edgeIntensity = value;
        this.shieldMaterial.uniforms.edgeIntensity.value = value;
    }

    update(deltaTime) {
        if (!this.isActive) return;
        
        this.time += deltaTime * this.pulseSpeed;
        this.shieldMaterial.uniforms.time.value = this.time;
    }

    dispose() {
        if (this.shieldMesh) {
            this.shieldMesh.geometry.dispose();
            this.shieldMesh.material.dispose();
        }
    }
}

export { ShieldEffect };
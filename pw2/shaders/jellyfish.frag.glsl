uniform float uTime;
uniform vec3 uColor;
uniform vec3 uGlowColor;

varying vec3 vPosition;
varying vec3 vNormal;

void main() {
    // Padrão de linhas holográficas
    float stripes = mod(vPosition.y * 20.0 - uTime * 2.0, 1.0);
    stripes = smoothstep(0.4, 0.5, stripes) - smoothstep(0.5, 0.6, stripes);

    // Padrão circular
    float angle = atan(vPosition.z, vPosition.x);
    float rings = sin(angle * 8.0 + uTime) * 0.5 + 0.5;

    // Fresnel para efeito de brilho nas bordas
    vec3 viewDirection = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - abs(dot(viewDirection, vNormal)), 2.0);

    // Combinar efeitos
    vec3 hologram = mix(uColor, uGlowColor, stripes * 0.5 + rings * 0.3);
    hologram = mix(hologram, uGlowColor, fresnel * 0.6);

    float alpha = 0.3 + stripes * 0.2 + fresnel * 0.3;

    gl_FragColor = vec4(hologram, alpha);
}

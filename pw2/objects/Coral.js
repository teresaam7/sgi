import * as THREE from 'three';

class Coral extends THREE.Object3D {
  constructor({ height = 1.3, color = 0xff7f50, branchCount = 5, subBranches = 3 } = {}) {
    super();

    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.05, flatShading: false});

    const makeCurve = (angle = 0, height = 1.3, sway = 0.2) =>
        // curve from a series of points using the Catmull-Rom algorithm
        new THREE.CatmullRomCurve3(
            Array.from({ length: 8 }, (_, i) => {
            const t = i / 7;
            const r = (1 - t) * sway;
            const x = Math.sin(angle) * r * Math.sin(t * Math.PI);
            const z = Math.cos(angle) * r * Math.sin(t * Math.PI);
            const y = t * height;
            return new THREE.Vector3(x, y, z);
            })
        );

        const makeBranch = (curve, radius = 0.08) => {
        const geom = new THREE.TubeGeometry(curve, 30, radius, 8, false);

        // random perturbation of vertices 
        const pos = geom.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const n = Math.sin(pos.getY(i) * 10) * 0.015 + Math.random() * 0.008;
            pos.setXYZ(
            i,
            pos.getX(i) + n * Math.sin(i * 0.15),
            pos.getY(i),
            pos.getZ(i) + n * Math.cos(i * 0.15)
            );
        }
        pos.needsUpdate = true;
        geom.computeVertexNormals();

        const mesh = new THREE.Mesh(geom, mat.clone());
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // color variation
        const hsl = {};
        mesh.material.color.getHSL(hsl);
        mesh.material.color.setHSL(
            hsl.h + Math.random() * 0.04 - 0.02, hsl.s, hsl.l + Math.random() * 0.05 - 0.02
        );

        return mesh;
        };

        // main branches
        for (let i = 0; i < branchCount; i++) {
        const angle = (i / branchCount) * Math.PI * 2;
        const mainCurve = makeCurve(angle, height, 0.25);
        const mainBranch = makeBranch(mainCurve, 0.09);
        this.add(mainBranch);

        // sub-branches
        for (let j = 0; j < subBranches; j++) {
            const t = 0.3 + 0.5 * Math.random();
            const point = mainCurve.getPoint(t);
            const dir = new THREE.Vector3().subVectors(
            mainCurve.getPoint(t + 0.05 < 1 ? t + 0.05 : t),
            point
            );

            const subCurve = new THREE.CatmullRomCurve3([
            point.clone(),
            point.clone().add(
                dir
                .multiplyScalar(0.5)
                .add(
                    new THREE.Vector3( Math.random() * 0.3 - 0.15, Math.random() * 0.3 + 0.1, Math.random() * 0.3 - 0.15 )
                )
            ),
            point.clone().add(new THREE.Vector3(0, 0.3, 0))
            ]);

            const subBranch = makeBranch(subCurve, 0.04 + Math.random() * 0.02);
            this.add(subBranch);
        }
    }
  }
}

export { Coral };

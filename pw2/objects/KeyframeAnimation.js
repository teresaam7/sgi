import * as THREE from 'three';
const { VectorKeyframeTrack, QuaternionKeyframeTrack } = THREE;

class PathGenerator {
    static circular(center, radius, height, numPoints = 8, startAngle = 0) {
        const times = [];
        const positionValues = [];
        const rotationValues = [];
        let prevQuat = null;

        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            const angle = startAngle + t * Math.PI * 2;
            
            const x = center.x + Math.cos(angle) * radius;
            const z = center.z + Math.sin(angle) * radius;
            const y = center.y + height + Math.sin(t * Math.PI * 4) * 0.3;
            
            times.push(t);
            positionValues.push(x, y, z);
            
            const tangent = new THREE.Vector3(-Math.sin(angle) * radius, 0, Math.cos(angle) * radius).normalize();
            let quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), tangent);
            if (prevQuat && quat.dot(prevQuat) < 0) {
                quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
            }
            rotationValues.push(quat.x, quat.y, quat.z, quat.w);
            prevQuat = quat.clone();
        }
        
        return { times, positionValues, rotationValues };
    }
    
  
    static createAnimationClip(name, pathData, duration) {
        const times = pathData.times.map(t => t * duration);

        const positionKF = new VectorKeyframeTrack('.position', times, pathData.positionValues, THREE.InterpolateSmooth);
        const rotationKF = new QuaternionKeyframeTrack('.quaternion', times, pathData.rotationValues, THREE.InterpolateLinear);

        return new THREE.AnimationClip(name, duration, [positionKF, rotationKF]);
    }
}

export { PathGenerator };
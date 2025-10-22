import * as THREE from 'three';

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
    
    static figureEight(center, radiusX, radiusZ, height, numPoints = 16) {
        const times = [];
        const positionValues = [];
        const rotationValues = [];
        let prevQuat = null;
        
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            const angle = t * Math.PI * 2;
            
            const x = center.x + Math.sin(angle) * radiusX;
            const z = center.z + Math.sin(angle * 2) * radiusZ;
            const y = center.y + height + Math.sin(angle * 3) * 0.2;
            
            times.push(t);
            positionValues.push(x, y, z);
            
            const dx = Math.cos(angle) * radiusX;
            const dz = Math.cos(angle * 2) * 2 * radiusZ;
            const direction = new THREE.Vector3(dx, 0, dz).normalize();
            if (typeof prevQuat === 'undefined') prevQuat = null;
            let quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), direction);
            if (prevQuat && quat.dot(prevQuat) < 0) quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
            rotationValues.push(quat.x, quat.y, quat.z, quat.w);
            prevQuat = quat.clone();
        }
        
        return { times, positionValues, rotationValues };
    }
    
    static randomWander(bounds, numPoints = 8, height = 1.5) {
        const times = [];
        const positionValues = [];
        const rotationValues = [];
        const points = [];
        let prevQuat = null;
        
        for (let i = 0; i < numPoints; i++) {
            const x = (Math.random() - 0.5) * bounds.x;
            const z = (Math.random() - 0.5) * bounds.z;
            const y = height + (Math.random() - 0.5) * 1.0;
            points.push(new THREE.Vector3(x, y, z));
        }
        
        points.push(points[0].clone());
        
        for (let i = 0; i < points.length; i++) {
            const t = i / (points.length - 1);
            const current = points[i];
            const next = points[(i + 1) % points.length];
            
            times.push(t);
            positionValues.push(current.x, current.y, current.z);
            
            // Calculate direction to next point
            const direction = new THREE.Vector3().subVectors(next, current).normalize();
            // Quaternion from +X to direction
            if (typeof prevQuat === 'undefined') prevQuat = null;
            let quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), direction);
            if (prevQuat && quat.dot(prevQuat) < 0) quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
            rotationValues.push(quat.x, quat.y, quat.z, quat.w);
            prevQuat = quat.clone();
        }
        
        return { times, positionValues, rotationValues };
    }
    

    static spiral(center, startRadius, endRadius, height, numPoints = 12) {
        const times = [];
        const positionValues = [];
        const rotationValues = [];
        let prevQuat = null;
        
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            const angle = t * Math.PI * 4; // 2 full rotations
            const radius = startRadius + (endRadius - startRadius) * t;
            
            // Position
            const x = center.x + Math.cos(angle) * radius;
            const z = center.z + Math.sin(angle) * radius;
            const y = center.y + height + t * 2;
            
            times.push(t);
            positionValues.push(x, y, z);
            
            // Rotation - tangent to spiral
            const dr = (endRadius - startRadius) / numPoints;
            const dx = -Math.sin(angle) * radius * 4 * Math.PI / numPoints + Math.cos(angle) * dr;
            const dz = Math.cos(angle) * radius * 4 * Math.PI / numPoints + Math.sin(angle) * dr;
            const direction = new THREE.Vector3(dx, 0, dz).normalize();
            if (typeof prevQuat === 'undefined') prevQuat = null;
            let quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), direction);
            if (prevQuat && quat.dot(prevQuat) < 0) quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
            rotationValues.push(quat.x, quat.y, quat.z, quat.w);
            prevQuat = quat.clone();
        }
        
        return { times, positionValues, rotationValues };
    }
    
  
    static createAnimationClip(name, pathData, duration) {
        const positionKF = new THREE.KeyframeTrack(
            '.position',
            pathData.times.map(t => t * duration),
            pathData.positionValues,
            THREE.InterpolateSmooth
        );
        
        const rotationKF = new THREE.KeyframeTrack(
            '.quaternion',
            pathData.times.map(t => t * duration),
            pathData.rotationValues,
            THREE.InterpolateLinear
        );
        
        return new THREE.AnimationClip(name, duration, [positionKF, rotationKF]);
    }
}

export { PathGenerator };
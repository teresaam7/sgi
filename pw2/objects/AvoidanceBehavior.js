import * as THREE from 'three';

class AvoidanceBehavior {
    static detectDanger(entity, dangerousEntities, dangerRadius) {
        if (!dangerousEntities || dangerousEntities.length === 0) return null;
        
        let closestDanger = null;
        let closestDistance = Infinity;
        
        for (const danger of dangerousEntities) {
            const distance = entity.position.distanceTo(danger.position);
            if (distance < dangerRadius && distance < closestDistance) {
                closestDistance = distance;
                closestDanger = danger;
            }
        }
        
        return closestDanger ? { entity: closestDanger, distance: closestDistance } : null;
    }
    
    static computeAvoidanceVector(entity, dangerInfo, dangerRadius) {
        const avoidDir = new THREE.Vector3()
            .subVectors(entity.position, dangerInfo.entity.position)
            .normalize();
        
        const distanceFactor = dangerInfo.distance / dangerRadius;
        const urgency = Math.pow(1.0 - distanceFactor, 3); 
        
        const strength = urgency * 25.0; 
        
        return avoidDir.multiplyScalar(strength);
    }
    
    static initializeAvoidanceData(entity, mixer, action) {
        entity.userData.avoidanceData = {
            mixer: mixer,
            action: action,
            isPanicking: false,
            isReturningToPath: false,
            avoidanceVelocity: new THREE.Vector3(),
            returnToPathTimer: 0,
            pausedTime: 0,
            escapedFromPos: null,
            escapedFromQuat: null,
            currentPos: null,
            currentQuat: null,
            returnProgress: 0,
            returnDistance: 0,
            returnSpeed: 3.0,
            returnTraveled: 0
        };
        return entity.userData.avoidanceData;
    }
    
    static updateAvoidance(entity, dangerousEntities, deltaTime, config = {}) {
        const {
            dangerRadius = 7.0,
            waitBeforeReturn = 0.8,
            panicSpeed = 8.0,
            slowdownSpeed = 3.0,
            returnSpeed = 2.5,
            avoidanceLerp = 0.3,
            rotationSlerp = 0.2,
            burstDecay = 0.9 
        } = config;
        
        const data = entity.userData.avoidanceData;
        if (!data) return;
        
        // ALWAYS check for danger, even during normal behavior
        const dangerInfo = this.detectDanger(entity, dangerousEntities, dangerRadius);
        
        if (dangerInfo) {
            if (!data.isPanicking) {
                data.isPanicking = true;
                
                if (data.action && !data.action.paused) {
                    data.action.paused = true;
                    data.pausedTime = data.action.time;
                }
                
                data.escapedFromPos = entity.position.clone();
                data.escapedFromQuat = entity.quaternion.clone();
                
                data.isReturningToPath = false;
            }
            
            const avoidance = this.computeAvoidanceVector(entity, dangerInfo, dangerRadius);
            
            data.avoidanceVelocity.add(avoidance.multiplyScalar(deltaTime * 2.0));
            
            const maxBurstVelocity = 3.0;
            if (data.avoidanceVelocity.length() > maxBurstVelocity) {
                data.avoidanceVelocity.normalize().multiplyScalar(maxBurstVelocity);
            }
            
            entity.position.add(data.avoidanceVelocity.clone().multiplyScalar(deltaTime * panicSpeed));
            
            const targetDirection = data.avoidanceVelocity.clone().normalize();
            const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(1, 0, 0),
                targetDirection
            );
            entity.quaternion.slerp(targetQuaternion, rotationSlerp);
            
            this._animateEntity(entity, deltaTime * panicSpeed);
            
            data.returnToPathTimer = 0;
            
        } else if (data.isPanicking) {
            data.returnToPathTimer += deltaTime;
            
            if (data.returnToPathTimer > waitBeforeReturn) {
                data.isPanicking = false;
                data.isReturningToPath = true;
                data.returnProgress = 0;
                data.currentPos = entity.position.clone();
                data.currentQuat = entity.quaternion.clone();
                data.returnDistance = data.currentPos.distanceTo(data.escapedFromPos);
                data.returnSpeed = returnSpeed;
                data.returnTraveled = 0;
            } else {
                data.avoidanceVelocity.multiplyScalar(burstDecay);
                entity.position.add(data.avoidanceVelocity.clone().multiplyScalar(deltaTime * slowdownSpeed));
                this._animateEntity(entity, deltaTime);
            }
            
        } else if (data.isReturningToPath) {
            data.returnTraveled += data.returnSpeed * deltaTime;
            const returnProgress = Math.min(data.returnTraveled / data.returnDistance, 1.0);
            
            if (returnProgress >= 1.0) {
                data.isReturningToPath = false;
                
                if (data.action) {
                    data.action.paused = false;
                }
                
                data.avoidanceVelocity.set(0, 0, 0);
            } else {
                entity.position.lerpVectors(data.currentPos, data.escapedFromPos, returnProgress);
                entity.quaternion.slerpQuaternions(data.currentQuat, data.escapedFromQuat, returnProgress);
                this._animateEntity(entity, deltaTime);
            }
        }
        
        if (data.mixer && data.action && !data.action.paused) {
            data.mixer.update(deltaTime);
        }
    }
        
    static _animateEntity(entity, deltaTime) {
        if (entity.mixer) {
            entity.mixer.update(deltaTime);
        }
        
        if (entity.isLOD) {
            const visibleLevel = entity.getCurrentLevel();
            const child = entity.levels[visibleLevel]?.object;
            if (child && child.animate) {
                child.animate(deltaTime);
            }
        } else if (entity.children && entity.children.length > 0) {
            entity.traverse(child => {
                if (child.animate && typeof child.animate === 'function') {
                    child.animate(deltaTime);
                }
            });
        }
    }
}

export { AvoidanceBehavior };
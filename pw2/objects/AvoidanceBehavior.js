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
            returnTraveled: 0,
            targetReturnQuat: null, 
            returnPhase: null,      
            rotationProgress: 0   
        };
        return entity.userData.avoidanceData;
    }
    
    static updateAvoidance(entity, dangerousEntities, deltaTime, config = {}) {
        const {
            dangerRadius = 0,
            waitBeforeReturn = 1.0,
            panicSpeed = 8.0,
            slowdownSpeed = 4.0,
            returnSpeed = 3.0,
            avoidanceLerp = 0.3,
            rotationSlerp = 0.2,
            burstDecay = 0.85 
        } = config;
        
        const data = entity.userData.avoidanceData;
        if (!data) return;
        
        // ALWAYS check for danger, even during normal behavior
        const dangerInfo = this.detectDanger(entity, dangerousEntities, dangerRadius);
        
        if (dangerInfo) {
            // ENTERING PANIC or CONTINUING PANIC
            if (!data.isPanicking) {
                // Start panicking
                data.isPanicking = true;
                
                // Only pause action if it exists and is playing
                if (data.action && !data.action.paused) {
                    data.action.paused = true;
                    data.pausedTime = data.action.time;
                }
                
                data.escapedFromPos = entity.position.clone();
                data.escapedFromQuat = entity.quaternion.clone();
                
                // Reset return state
                data.isReturningToPath = false;
            }
            
            const avoidance = this.computeAvoidanceVector(entity, dangerInfo, dangerRadius);
            
            data.avoidanceVelocity.add(avoidance.multiplyScalar(deltaTime * 2.0));
            
            const maxBurstVelocity = 3.0;
            if (data.avoidanceVelocity.length() > maxBurstVelocity) {
                data.avoidanceVelocity.normalize().multiplyScalar(maxBurstVelocity);
            }
            
            entity.position.add(data.avoidanceVelocity.clone().multiplyScalar(deltaTime * panicSpeed));
            
            // FIXED: Flatten direction to XZ plane only (no tilting)
            const flatDirection = new THREE.Vector3(
                data.avoidanceVelocity.x,
                0,
                data.avoidanceVelocity.z
            ).normalize();
            
            if (flatDirection.length() > 0.01) {
                const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(
                    new THREE.Vector3(1, 0, 0),
                    flatDirection
                );
                entity.quaternion.slerp(targetQuaternion, rotationSlerp);
            }
            
            this._animateEntity(entity, deltaTime * panicSpeed);
            
            data.returnToPathTimer = 0;
            
        } else if (data.isPanicking) {
            // NO DANGER but still panicking - coast and prepare to return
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
                
                // FIXED: Calculate target rotation to face return direction
                const returnDirection = new THREE.Vector3()
                    .subVectors(data.escapedFromPos, data.currentPos)
                    .normalize();
                
                // Flatten to XZ plane
                returnDirection.y = 0;
                returnDirection.normalize();
                
                if (returnDirection.length() > 0.01) {
                    data.targetReturnQuat = new THREE.Quaternion().setFromUnitVectors(
                        new THREE.Vector3(1, 0, 0),
                        returnDirection
                    );
                } else {
                    data.targetReturnQuat = data.escapedFromQuat.clone();
                }
                
                // Start with rotation phase
                data.returnPhase = 'rotating'; // 'rotating' or 'moving'
                data.rotationProgress = 0;
            } else {
                data.avoidanceVelocity.multiplyScalar(burstDecay);
                entity.position.add(data.avoidanceVelocity.clone().multiplyScalar(deltaTime * slowdownSpeed));
                this._animateEntity(entity, deltaTime);
            }
            
        } else if (data.isReturningToPath) {
            // FIXED: Two-phase return - rotate first, then move
            
            if (data.returnPhase === 'rotating') {
                // Phase 1: Rotate to face target
                data.rotationProgress += deltaTime * 3.0; // Rotation speed
                
                if (data.rotationProgress >= 1.0) {
                    // Rotation complete, switch to moving phase
                    entity.quaternion.copy(data.targetReturnQuat);
                    data.returnPhase = 'moving';
                    data.returnTraveled = 0;
                } else {
                    // Smoothly rotate towards target direction
                    entity.quaternion.slerpQuaternions(
                        data.currentQuat, 
                        data.targetReturnQuat, 
                        data.rotationProgress
                    );
                }
                
                this._animateEntity(entity, deltaTime);
                
            } else if (data.returnPhase === 'moving') {
                // Phase 2: Move forward to target
                data.returnTraveled += data.returnSpeed * deltaTime;
                const returnProgress = Math.min(data.returnTraveled / data.returnDistance, 1.0);
                
                if (returnProgress >= 1.0) {
                    // Return complete
                    data.isReturningToPath = false;
                    data.returnPhase = null;
                    
                    // Restore original position and rotation
                    entity.position.copy(data.escapedFromPos);
                    entity.quaternion.copy(data.escapedFromQuat);
                    
                    // Only unpause action if it exists
                    if (data.action) {
                        data.action.paused = false;
                    }
                    
                    data.avoidanceVelocity.set(0, 0, 0);
                } else {
                    // Move towards target while maintaining forward-facing rotation
                    entity.position.lerpVectors(data.currentPos, data.escapedFromPos, returnProgress);
                }
                
                this._animateEntity(entity, deltaTime);
            }
        }
        
        // Only update mixer if it exists and action is not paused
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
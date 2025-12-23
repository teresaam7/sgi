export const LODLevels = {
    HIGH: 0,      // Full detail
    MEDIUM: 6,    // Intermediate 
    LOW: 10,      // Simple 
    CULLED: 30    // Not rendered
};

class LODManager {
    constructor() {
        this.lods = [];
    }

    register(lod) {
        if (lod.isLOD) {
            this.lods.push(lod);
        }
    }

    unregister(lod) {
        const index = this.lods.indexOf(lod);
        if (index !== -1) {
            this.lods.splice(index, 1);
        }
    }

    updateAll(camera) {
        for (const lod of this.lods) {
            lod.update(camera);
            
            const currentLevel = lod.getCurrentLevel();
            if (currentLevel !== undefined && lod.levels[currentLevel]) {
                const levelDistance = lod.levels[currentLevel].distance;
                
                if (levelDistance === LODLevels.LOW) {
                    const lodObject = lod.levels[currentLevel].object;
                    if (lodObject && camera) {
                        const dx = camera.position.x - lod.position.x;
                        const dz = camera.position.z - lod.position.z;
                        const angle = Math.atan2(dx, dz);
                        
                        lodObject.rotation.y = angle;
                    }
                }
            }
        }
    }

    clear() {
        this.lods = [];
    }

    get count() {
        return this.lods.length;
    }
}

export { LODManager };
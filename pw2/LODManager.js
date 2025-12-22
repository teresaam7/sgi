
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
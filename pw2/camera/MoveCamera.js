/**
 * FreeFlyCamera.js
 * Sistema de câmara free-fly para Three.js
 * Permite voo livre com controlos WASD + rato
 */

class MoveCamera {
    constructor(camera, domElement, swimView) {
        this.camera = camera;
        this.domElement = domElement || document.body;
        this.swimView = swimView;
        
        // Movement
        this.moveSpeed = 5.0;
        this.lookSpeed = 0.0025;        // mouse sensibility
        this.movementSmoothing = 0.12;  // lerp factor (0..1)
        this.velocity = { x: 0, y: 0, z: 0 };

        // Controls
        this.keys = {};
        this.mouseDown = false;

        // Rotation
        this.pitch = camera.rotation.x || 0; 
        this.yaw = camera.rotation.y || 0;

        // State
        this.enabled = true;
        this.pointerLocked = false;

        // Events bind
        this._onKeyDown = this.onKeyDown.bind(this);
        this._onKeyUp = this.onKeyUp.bind(this);
        this._onMouseMove = this.onMouseMove.bind(this);
        this._onMouseDown = this.onMouseDown.bind(this);
        this._onMouseUp = this.onMouseUp.bind(this);
        this._onPointerLockChange = this.onPointerLockChange.bind(this);
        this._onPointerLockError = this.onPointerLockError.bind(this);
        this._onBlur = this.onBlur.bind(this);

        this.connect();
    }

    connect() {
        this.disconnect();

        document.addEventListener('keydown', this._onKeyDown);
        document.addEventListener('keyup', this._onKeyUp);

        this.domElement.addEventListener('mousemove', this._onMouseMove);
        this.domElement.addEventListener('mousedown', this._onMouseDown);
        this.domElement.addEventListener('mouseup', this._onMouseUp);

        document.addEventListener('pointerlockchange', this._onPointerLockChange);
        document.addEventListener('pointerlockerror', this._onPointerLockError);

        window.addEventListener('blur', this._onBlur);

        this._clickHandler = () => {
            if (this.enabled && !this.pointerLocked) {
                try {
                    this.domElement.requestPointerLock();
                } catch (e) {
                    console.warn('pointerLock request falhou:', e);
                }
            }
        };
        this.domElement.addEventListener('click', this._clickHandler);
    }

    disconnect() {
        document.removeEventListener('keydown', this._onKeyDown);
        document.removeEventListener('keyup', this._onKeyUp);
        this.domElement.removeEventListener('mousemove', this._onMouseMove);
        this.domElement.removeEventListener('mousedown', this._onMouseDown);
        this.domElement.removeEventListener('mouseup', this._onMouseUp);
        document.removeEventListener('pointerlockchange', this._onPointerLockChange);
        document.removeEventListener('pointerlockerror', this._onPointerLockError);
        window.removeEventListener('blur', this._onBlur);
        if (this._clickHandler) {
            this.domElement.removeEventListener('click', this._clickHandler);
            this._clickHandler = null;
        }
    }

    onBlur() {
        this.keys = {};
        this.mouseDown = false;
    }

    onKeyDown(event) {
        if (!this.enabled) return;
        const code = event.code;
        this.keys[code] = true;
    }

    onKeyUp(event) {
        if (!this.enabled) return;
        const code = event.code;
        this.keys[code] = false;
    }

    onMouseMove(event) {
        if (!this.enabled) return;

        if (this.pointerLocked) {
            this.yaw -= event.movementX * this.lookSpeed;
            this.pitch -= event.movementY * this.lookSpeed;

            const maxPitch = Math.PI / 2 - 0.01;
            this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
        }
        else if (this.mouseDown) {
            this.yaw -= event.movementX * this.lookSpeed * 0.6;
            this.pitch -= event.movementY * this.lookSpeed * 0.6;
            const maxPitch = Math.PI / 2 - 0.01;
            this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
        }
    }

    onMouseDown(event) {
        if (!this.enabled) return;
        this.mouseDown = true;
    }

    onMouseUp(event) {
        this.mouseDown = false;
    }

    onPointerLockChange() {
        this.pointerLocked = (document.pointerLockElement === this.domElement);
    }

    onPointerLockError() {
        console.error('Erro ao ativar pointer lock');
        this.pointerLocked = false;
    }

  
    update(deltaTime = 1 / 60) {
        if (!this.enabled) return;

        this.camera.rotation.order = 'YXZ'; // Use YXZ order - (yaw, pitch, roll)
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;

        let dirX = 0, dirY = 0, dirZ = 0;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) dirZ -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) dirZ += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) dirX -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) dirX += 1;
        if (this.keys['KeyQ']) dirY -= 1;
        if (this.keys['KeyE']) dirY += 1;

        const isControl = this.keys['ShiftRight'] || this.keys['ShiftLeft'];
        const speedMultiplier = isControl ? 2.0 : 1.0;

        const len = Math.hypot(dirX, dirY, dirZ);
        if (len > 0) {
            dirX /= len; dirY /= len; dirZ /= len;
        }

        const cos = Math.cos(this.yaw);
        const sin = Math.sin(this.yaw);
        const moveX = dirX * cos + dirZ * sin;
        const moveZ = -dirX * sin + dirZ * cos;
        const moveY = dirY;

        const targetVx = moveX * this.moveSpeed * speedMultiplier;
        const targetVy = moveY * this.moveSpeed * speedMultiplier;
        const targetVz = moveZ * this.moveSpeed * speedMultiplier;

        const t = 1 - Math.pow(1 - this.movementSmoothing, deltaTime * 60);     // frame-rate
        this.velocity.x += (targetVx - this.velocity.x) * t;
        this.velocity.y += (targetVy - this.velocity.y) * t;
        this.velocity.z += (targetVz - this.velocity.z) * t;

        this.camera.position.x += this.velocity.x * deltaTime;
        this.camera.position.y += this.velocity.y * deltaTime;
        this.camera.position.z += this.velocity.z * deltaTime;


        if (this.swimView) {
            this.limits = {
                x: { min: -5, max: 5 },
                y: { min: 0.5, max: 5 },
                z: { min: -5, max: 5 }
            };

            this.camera.position.x = Math.max(this.limits.x.min, Math.min(this.limits.x.max, this.camera.position.x));
            this.camera.position.y = Math.max(this.limits.y.min, Math.min(this.limits.y.max, this.camera.position.y));
            this.camera.position.z = Math.max(this.limits.z.min, Math.min(this.limits.z.max, this.camera.position.z));
        }
    }

    setMoveSpeed(speed) { this.moveSpeed = speed; }
    setLookSpeed(speed) { this.lookSpeed = speed; }
    setPosition(x, y, z) { this.camera.position.set(x, y, z); }
    setRotation(pitch, yaw) { this.pitch = pitch; this.yaw = yaw; }

    lookAt(x, y, z) {
        const dx = x - this.camera.position.x;
        const dy = y - this.camera.position.y;
        const dz = z - this.camera.position.z;

        this.yaw = Math.atan2(dx, dz);
        const horiz = Math.hypot(dx, dz);
        this.pitch = -Math.atan2(dy, horiz);
    }

    enable() { this.enabled = true; }
    disable() { this.enabled = false; this.keys = {}; this.velocity = { x:0,y:0,z:0 }; }

    dispose() {
        this.disconnect();
    }
}

export { MoveCamera };

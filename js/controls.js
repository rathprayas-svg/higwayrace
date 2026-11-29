window.InputController = class InputController {
    constructor(canvas, actions) {
        this.canvas = canvas;
        this.actions = actions;
        this.keys = {};
        this.touchStartX = 0;
        this.touchSteeringThreshold = 12;
        this.bindKeyboard();
        this.bindTouchSteering();
        this.bindButtons();
    }

    isPressed(...keys) {
        return keys.some(key => this.keys[key]);
    }

    setKey(key, pressed) {
        this.keys[key] = pressed;
    }

    clearSteering() {
        this.setKey('ArrowLeft', false);
        this.setKey('ArrowRight', false);
    }

    bindKeyboard() {
        document.addEventListener('keydown', event => {
            this.setKey(event.key, true);
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
            if (/^h$/i.test(event.key)) this.actions.horn();
            if (/^z$/i.test(event.key)) this.actions.leftSignal();
            if (/^c$/i.test(event.key)) this.actions.rightSignal();
            if (/^x$/i.test(event.key)) this.actions.hazard();
        });
        document.addEventListener('keyup', event => this.setKey(event.key, false));
    }

    bindTouchSteering() {
        this.canvas.addEventListener('touchstart', event => {
            this.touchStartX = event.touches[0].clientX;
            event.preventDefault();
        }, { passive: false });
        this.canvas.addEventListener('touchmove', event => {
            const difference = event.touches[0].clientX - this.touchStartX;
            // Keep the starting point for the whole gesture. Resetting it on every
            // move meant a slow, natural swipe rarely crossed the old 30px threshold.
            this.setKey('ArrowLeft', difference < -this.touchSteeringThreshold);
            this.setKey('ArrowRight', difference > this.touchSteeringThreshold);
            event.preventDefault();
        }, { passive: false });
        ['touchend', 'touchcancel'].forEach(name => this.canvas.addEventListener(name, () => this.clearSteering()));
    }

    bindButtons() {
        document.querySelectorAll('.control-btn[data-key]').forEach(button => {
            const key = button.dataset.key;
            button.addEventListener('pointerdown', event => {
                event.preventDefault();
                button.setPointerCapture?.(event.pointerId);
                this.setKey(key, true);
            });
            ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(name => {
                button.addEventListener(name, () => this.setKey(key, false));
            });
        });
        document.getElementById('btnHorn').addEventListener('pointerdown', this.actions.horn);
        document.getElementById('btnLeftSignal').addEventListener('pointerdown', this.actions.leftSignal);
        document.getElementById('btnRightSignal').addEventListener('pointerdown', this.actions.rightSignal);
        document.getElementById('btnHazard').addEventListener('pointerdown', this.actions.hazard);
    }
}

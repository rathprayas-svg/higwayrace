window.AudioController = class AudioController {
    constructor() {
        this.context = null;
        this.engineOscillator = null;
        this.engineGain = null;
        this.lastHornTime = 0;
    }

    initialize() {
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
        }
        this.context.resume?.();
    }

    startEngine() {
        if (!this.context) return;
        this.stopEngine();
        this.engineOscillator = this.context.createOscillator();
        this.engineGain = this.context.createGain();
        const filter = this.context.createBiquadFilter();

        this.engineOscillator.type = 'sawtooth';
        this.engineOscillator.frequency.value = 80;
        this.engineGain.gain.value = 0.05;
        filter.type = 'lowpass';
        filter.frequency.value = 400;
        this.engineOscillator.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.context.destination);
        this.engineOscillator.start();
    }

    updateEngine(speed) {
        if (!this.engineOscillator || !this.context) return;
        this.engineOscillator.frequency.setValueAtTime(60 + (speed / 12) * 140, this.context.currentTime);
        this.engineGain.gain.setValueAtTime(Math.min(0.03 + (speed / 12) * 0.04, 0.08), this.context.currentTime);
    }

    stopEngine() {
        if (!this.engineOscillator) return;
        try {
            this.engineOscillator.stop();
            this.engineOscillator.disconnect();
        } catch (_) { /* The oscillator has already stopped. */ }
        this.engineOscillator = null;
    }

    tone(frequency, duration, type = 'sine', volume = 0.1) {
        if (!this.context) return;
        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        gain.gain.value = volume;
        oscillator.connect(gain);
        gain.connect(this.context.destination);
        oscillator.start();
        gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);
        setTimeout(() => oscillator.stop(), duration * 1000);
    }

    collision() { this.tone(150, 0.3, 'square', 0.2); }
    score() { this.tone(880, 0.15); }

    horn() {
        if (!this.context) return;
        const now = this.context.currentTime;
        // Ignore accidental double taps, which otherwise make the horn sound clipped.
        if (now - this.lastHornTime < 0.12) return;
        this.lastHornTime = now;

        const masterGain = this.context.createGain();
        const filter = this.context.createBiquadFilter();
        const compressor = this.context.createDynamicsCompressor();
        const duration = 0.9;
        const hornWave = this.context.createPeriodicWave(
            new Float32Array([0, 1, 0.72, 0.38, 0.18, 0.08]),
            new Float32Array([0, 0, 0.12, 0, 0.04, 0])
        );

        // A car horn is a pair of slightly imperfect, closely voiced trumpets.
        // The tiny detune and pitch settling keep it from sounding like a flat synth note.
        // 400 Hz + 500 Hz is the familiar paired tone used by modern car horns.
        [400, 500].forEach((frequency, index) => {
            const oscillator = this.context.createOscillator();
            const voiceGain = this.context.createGain();
            oscillator.setPeriodicWave(hornWave);
            oscillator.frequency.setValueAtTime(frequency * 0.985, now);
            oscillator.frequency.exponentialRampToValueAtTime(frequency, now + 0.09);
            oscillator.detune.value = index === 0 ? -6 : 5;
            voiceGain.gain.value = index === 0 ? 0.38 : 0.32;
            oscillator.connect(voiceGain);
            voiceGain.connect(filter);
            oscillator.start(now);
            oscillator.stop(now + duration + 0.05);
        });

        // The brief filtered air burst makes the start feel pneumatic rather than electronic.
        const noiseBuffer = this.context.createBuffer(1, this.context.sampleRate * 0.08, this.context.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        noiseData.forEach((_, index) => { noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseData.length); });
        const airBurst = this.context.createBufferSource();
        const airFilter = this.context.createBiquadFilter();
        const airGain = this.context.createGain();
        airBurst.buffer = noiseBuffer;
        airFilter.type = 'bandpass';
        airFilter.frequency.value = 1250;
        airFilter.Q.value = 1.4;
        airGain.gain.value = 0.035;
        airBurst.connect(airFilter);
        airFilter.connect(airGain);
        airGain.connect(filter);
        airBurst.start(now);

        // Gentle air pressure flutter keeps the sustained note from sounding static.
        const vibrato = this.context.createOscillator();
        const vibratoDepth = this.context.createGain();
        vibrato.frequency.value = 6.5;
        vibratoDepth.gain.value = 3;
        vibrato.connect(vibratoDepth);
        vibratoDepth.connect(filter.frequency);
        vibrato.start(now);
        vibrato.stop(now + duration);

        filter.type = 'bandpass';
        filter.frequency.value = 1050;
        filter.Q.value = 0.75;
        compressor.threshold.value = -20;
        compressor.knee.value = 12;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.18;

        masterGain.gain.setValueAtTime(0.001, now);
        masterGain.gain.exponentialRampToValueAtTime(0.24, now + 0.035);
        masterGain.gain.setValueAtTime(0.19, now + duration - 0.22);
        masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        const reflection = this.context.createDelay(0.12);
        const reflectionGain = this.context.createGain();
        reflection.delayTime.value = 0.052;
        reflectionGain.gain.value = 0.09;
        filter.connect(masterGain);
        masterGain.connect(compressor);
        compressor.connect(this.context.destination);
        masterGain.connect(reflection);
        reflection.connect(reflectionGain);
        reflectionGain.connect(compressor);
    }

    gameOver() {
        [400, 350, 300, 250].forEach((frequency, index) => {
            setTimeout(() => this.tone(frequency, 0.3, 'sawtooth', 0.15), index * 200);
        });
    }
}

// games/sound.js
class GameSoundManager {
    constructor() {
        this.ctx = null;
        this.muted = localStorage.getItem('gameHubMuted') === 'true';
        this.bgmAudio = null;

        // 內建合成 BGM 狀態
        this.bgmTimer = null;
        this.bgmPattern = 'arcade';
        this.bgmStep = 0;
        this.bgmPlaying = false;
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    isMuted() {
        return this.muted;
    }

    setMuted(mute) {
        this.muted = Boolean(mute);
        localStorage.setItem('gameHubMuted', String(this.muted));

        if (this.bgmAudio) {
            this.bgmAudio.muted = this.muted;
        }
        if (this.muted && this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        } else if (!this.muted && this.bgmPlaying && !this.bgmTimer) {
            this._scheduleSynthBGM();
        }
    }

    toggleMute() {
        this.setMuted(!this.muted);
        return this.muted;
    }

    // --- 單音 / 滑音合成 ---
    playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', volume = 0.16, delay = 0 }) {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    // --- 常用遊戲音效 ---
    playClick() {
        this.playTone({ freq: 660, endFreq: 740, duration: 0.05, type: 'sine', volume: 0.1 });
    }

    playJump() {
        this.playTone({ freq: 280, endFreq: 620, duration: 0.12, type: 'triangle', volume: 0.16 });
    }

    playEat() {
        this.playTone({ freq: 520, endFreq: 880, duration: 0.11, type: 'triangle', volume: 0.18 });
    }

    playHit() {
        this.playTone({ freq: 240, endFreq: 120, duration: 0.09, type: 'square', volume: 0.12 });
    }

    playScore() {
        this.playTone({ freq: 587.33, duration: 0.08, type: 'sine', volume: 0.16, delay: 0 });
        this.playTone({ freq: 880, duration: 0.12, type: 'sine', volume: 0.16, delay: 0.07 });
    }

    playWin() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
            this.playTone({ freq: n, duration: 0.14, type: 'triangle', volume: 0.18, delay: idx * 0.1 });
        });
    }

    playGameOver() {
        const notes = [392.0, 349.23, 311.13, 261.63];
        notes.forEach((n, idx) => {
            this.playTone({ freq: n, duration: 0.16, type: 'sawtooth', volume: 0.13, delay: idx * 0.12 });
        });
    }

    // --- 內建循環背景音樂（免外部音檔） ---
    startSynthBGM(pattern = 'arcade') {
        this.bgmPattern = pattern;
        this.bgmPlaying = true;
        this.bgmStep = 0;
        this.stopAudioBGM();
        this.ensureContext();

        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
        if (!this.muted) {
            this._scheduleSynthBGM();
        }
    }

    _scheduleSynthBGM() {
        const configs = {
            arcade: {
                tempoMs: 190,
                type: 'triangle',
                volume: 0.065,
                notes: [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 698.46, 523.25, 0, 392.0, 440.0, 523.25, 587.33, 659.25, 0]
            },
            puzzle: {
                tempoMs: 320,
                type: 'sine',
                volume: 0.06,
                notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66]
            },
            action: {
                tempoMs: 145,
                type: 'square',
                volume: 0.045,
                notes: [329.63, 329.63, 392.0, 440.0, 329.63, 329.63, 493.88, 440.0]
            }
        };

        const cfg = configs[this.bgmPattern] || configs.arcade;

        this.bgmTimer = setInterval(() => {
            if (this.muted || !this.bgmPlaying) return;
            const freq = cfg.notes[this.bgmStep % cfg.notes.length];
            this.bgmStep += 1;
            if (freq > 0) {
                this.playTone({
                    freq,
                    duration: (cfg.tempoMs / 1000) * 0.82,
                    type: cfg.type,
                    volume: cfg.volume
                });
            }
        }, cfg.tempoMs);
    }

    stopBGM() {
        this.bgmPlaying = false;
        this.bgmStep = 0;
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
        this.stopAudioBGM();
    }

    // --- 若未來想改用外部 mp3 / wav 背景音樂 ---
    playAudioBGM(src, volume = 0.25) {
        this.stopBGM();
        this.bgmPlaying = true;
        this.bgmAudio = new Audio(src);
        this.bgmAudio.loop = true;
        this.bgmAudio.volume = Math.min(1, Math.max(0, volume));
        this.bgmAudio.muted = this.muted;
        this.bgmAudio.play().catch(() => {});
    }

    stopAudioBGM() {
        if (this.bgmAudio) {
            this.bgmAudio.pause();
            this.bgmAudio.currentTime = 0;
            this.bgmAudio = null;
        }
    }
}

window.soundFX = new GameSoundManager();
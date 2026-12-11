// lobby-music.js（主大廳專用休閒音樂）
class LobbyMusicManager {
    constructor() {
        this.ctx = null;
        this.muted = localStorage.getItem('gameHubMuted') === 'true';
        this.timer = null;
        this.playing = false;
        this.step = 0;

        // 柔和休閒旋律（頻率 Hz，0 代表休止符）
        this.tempoMs = 460;
        this.notes = [
            261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 0, 0,
            220.00, 261.63, 329.63, 392.00, 329.63, 261.63, 0, 0,
            174.61, 220.00, 261.63, 349.23, 261.63, 220.00, 0, 0,
            196.00, 246.94, 293.66, 329.63, 293.66, 246.94, 0, 0
        ];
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
        // 同步共用靜音設定，若外部改了 gameHubMuted 也能跟隨
        this.muted = localStorage.getItem('gameHubMuted') === 'true';
        return this.muted;
    }

    setMuted(mute) {
        this.muted = Boolean(mute);
        localStorage.setItem('gameHubMuted', String(this.muted));

        if (this.muted) {
            this._clearTimer();
        } else if (this.playing) {
            this._startTimer();
        }
    }

    toggleMute() {
        this.setMuted(!this.isMuted());
        return this.muted;
    }

    playSoftNote(freq, durationSec) {
        if (this.isMuted() || freq <= 0) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.05, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + durationSec + 0.03);
    }

    _startTimer() {
        this._clearTimer();
        this.timer = setInterval(() => {
            if (this.isMuted() || !this.playing) return;
            const freq = this.notes[this.step % this.notes.length];
            this.step += 1;
            this.playSoftNote(freq, (this.tempoMs / 1000) * 0.95);
        }, this.tempoMs);
    }

    _clearTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    start() {
        this.playing = true;
        this.ensureContext();
        if (!this.isMuted() && !this.timer) {
            this._startTimer();
        }
    }

    stop() {
        this.playing = false;
        this.step = 0;
        this._clearTimer();
    }

    playClick() {
        if (this.isMuted()) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.05);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.07);
    }
}

window.lobbyMusic = new LobbyMusicManager();
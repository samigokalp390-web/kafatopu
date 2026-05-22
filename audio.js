/**
 * 2D Kafa Topu (Head Ball) - Web Audio API Sound Synthesizer
 * Expert Full-Stack Developer Edition
 * 
 * Generates all sound effects procedurally in-browser:
 * - Dynamic crowd hum & goal roar (White noise filtered sweeps).
 * - Multi-frequency realistic referee whistle (Oscillators with acoustic beating & vibrato LFO).
 * - Low-frequency kick drum thump (Rapid frequency sweeps).
 * - Metallic ringing goalpost hit (Co-tuned detuned high-sine bands).
 * - Power-up pickup sweep.
 * - Deep retro stadium goal horn (Sawtooth waves with bandpass filtering).
 */

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 0.5; // default 50%
    this.masterGainNode = null;
    
    // Nodes for ambient crowd loop
    this.crowdNode = null;
    this.crowdFilter = null;
    this.crowdGain = null;
    this.baseAmbienceVolume = 0.04;
  }

  // Safe initialization on user interaction (bypasses browser autoplay blocks)
  init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Initialize Master Gain Node
      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGainNode.connect(this.ctx.destination);
      
      this.startCrowdAmbience();
      console.log("🔊 Web Audio API Synthesizer initialized successfully with Master Gain.");
    } catch (e) {
      console.error("Audio Context could not be created:", e);
    }
  }

  // Adjust master volume (0.0 to 1.0)
  setVolume(value) {
    this.masterVolume = Math.max(0, Math.min(1, value));
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
    console.log(`🔊 Master volume scaled to: ${Math.round(this.masterVolume * 100)}%`);
  }

  // Toggle master mute state
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) {
      if (this.muted) {
        this.ctx.suspend();
      } else {
        this.ctx.resume();
      }
    }
    return this.muted;
  }

  // 1. Procedural Crowd Ambience (White Noise + Bandpass filter)
  startCrowdAmbience() {
    if (this.muted || !this.ctx) return;

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    // Fill buffer with white noise
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    this.crowdNode = this.ctx.createBufferSource();
    this.crowdNode.buffer = noiseBuffer;
    this.crowdNode.loop = true;

    // Filter to simulate hollow stadium distance hum (bandpass centered around 180Hz)
    this.crowdFilter = this.ctx.createBiquadFilter();
    this.crowdFilter.type = "bandpass";
    this.crowdFilter.frequency.value = 180;
    this.crowdFilter.Q.value = 1.0;

    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.setValueAtTime(this.baseAmbienceVolume, this.ctx.currentTime);

    // Wire: Noise -> Filter -> Gain -> Master Gain
    this.crowdNode.connect(this.crowdFilter);
    this.crowdFilter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterGainNode || this.ctx.destination);

    this.crowdNode.start(0);
  }

  // Adjust crowd tension dynamically (e.g. increase volume/frequency as ball gets closer to net)
  setCrowdIntensity(intensity) {
    if (this.muted || !this.ctx || !this.crowdGain || !this.crowdFilter) return;
    
    const targetVolume = this.baseAmbienceVolume + (intensity * 0.08); // Max extra volume 0.08
    const targetFreq = 180 + (intensity * 120); // shift pitch up slightly in excitement

    this.crowdGain.gain.linearRampToValueAtTime(targetVolume, this.ctx.currentTime + 0.3);
    this.crowdFilter.frequency.setValueAtTime(targetFreq, this.ctx.currentTime + 0.3);
  }

  // 2. Crowd roar when goal is scored
  playGoalCheer() {
    if (this.muted || !this.ctx) return;

    // Create a temporary overlay noise source for the cheer surge
    const duration = 4.0;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    // Lowpass filter sweeping downwards to simulate explosive massive roar damping down
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(250, this.ctx.currentTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, this.ctx.currentTime + 0.3); // rapid swell
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration); // slow fade

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGainNode || this.ctx.destination);

    source.start();
  }

  // 3. Referee Whistle (Multi-frequency beating oscillator)
  playWhistle(type = 'start') {
    if (this.muted || !this.ctx) return;

    const playSingleBlast = (startTime, duration, intensity = 1.0) => {
      // Whistle requires two detuned high sine waves for authentic "beating" effect
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      
      osc1.type = 'sine';
      osc2.type = 'sine';
      
      osc1.frequency.setValueAtTime(2000, startTime);
      osc2.frequency.setValueAtTime(2018, startTime); // 18Hz beat frequency

      // Add a vibrato (LFO) to simulate vibrating pea in the whistle
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 24; // 24Hz vibration
      lfoGain.gain.value = 15; // frequency deviation of 15Hz

      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2000;
      filter.Q.value = 2.0;

      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.12 * intensity, startTime + 0.05); // quick open
      gainNode.gain.setValueAtTime(0.12 * intensity, startTime + duration - 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration); // rapid close

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGainNode || this.ctx.destination);

      lfo.start(startTime);
      osc1.start(startTime);
      osc2.start(startTime);

      lfo.stop(startTime + duration);
      osc1.stop(startTime + duration);
      osc2.stop(startTime + duration);
    };

    const now = this.ctx.currentTime;
    if (type === 'start') {
      // Match start: two quick sharp blasts
      playSingleBlast(now, 0.18, 0.8);
      playSingleBlast(now + 0.25, 0.35, 1.0);
    } else if (type === 'goal') {
      // Goal: one long massive blast
      playSingleBlast(now, 0.7, 1.2);
    } else if (type === 'end') {
      // End match: one long, two short
      playSingleBlast(now, 0.6, 1.0);
      playSingleBlast(now + 0.75, 0.2, 0.8);
      playSingleBlast(now + 1.0, 0.2, 0.8);
    }
  }

  // 4. Player Kick (Low pitch sweep thump)
  playKick(force = 1.0) {
    if (this.muted || !this.ctx) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    
    // Sweep pitch down rapidly from 160Hz to 15Hz to simulate air movement thump
    const now = this.ctx.currentTime;
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(15, now + 0.1);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.28 * force, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    // Distortion or low pass to shape the thump
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGainNode || this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  // 5. Goalpost Ring (Metallic bells)
  playPostHit() {
    if (this.muted || !this.ctx) return;

    const frequencies = [620, 850, 1180, 1500]; // harmonics of steel post ring
    const now = this.ctx.currentTime;
    const duration = 0.55;

    frequencies.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const gainNode = this.ctx.createGain();
      const vol = 0.05 / (idx + 1); // higher frequencies are quieter
      gainNode.gain.setValueAtTime(vol, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gainNode);
      gainNode.connect(this.masterGainNode || this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  // 6. Powerup Collect (Sci-fi rising sweep)
  playPowerup() {
    if (this.muted || !this.ctx) return;

    const osc = this.ctx.createOscillator();
    const now = this.ctx.currentTime;
    const duration = 0.35;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1350, now + duration); // quick sweep up

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.06, now + 0.05); // swell in
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration); // fade out

    osc.connect(gainNode);
    gainNode.connect(this.masterGainNode || this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // 7. Stadium Goal Horn (Deep sawtooth buzz)
  playGoalHorn() {
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const playHornBlast = (start, duration) => {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';

      osc1.frequency.setValueAtTime(110, start); // A2 note
      osc2.frequency.setValueAtTime(110.8, start); // slightly detuned for chorus thickness

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 350;
      filter.Q.value = 1.5;

      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, start);
      gainNode.gain.linearRampToValueAtTime(0.08, start + 0.08); // swell in
      gainNode.gain.setValueAtTime(0.08, start + duration - 0.08);
      gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGainNode || this.ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + duration);
      osc2.stop(start + duration);
    };

    // Standard sports arena triple-blast horn
    playHornBlast(now, 0.45);
    playHornBlast(now + 0.55, 0.45);
    playHornBlast(now + 1.1, 0.9);
  }
}

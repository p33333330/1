import * as Tone from 'tone';

/**
 * A generative audio engine that creates a soundscape responding to motion.
 */
export class AudioEngine {
  private isInitialized = false;
  private drone: Tone.Player | null = null;
  private synth: Tone.PolySynth | null = null;
  private bass: Tone.MembraneSynth | null = null;
  private filter: Tone.Filter | null = null;
  private loop: Tone.Loop | null = null;
  private distortion: Tone.Distortion | null = null;
  private reverb: Tone.Reverb | null = null;

  // Scale for generative melody
  private scale = ["C4", "D4", "E4", "G4", "A4", "C5", "E5"];

  public async init() {
    if (this.isInitialized) return;

    await Tone.start();

    // Master Effects
    this.reverb = new Tone.Reverb({ decay: 4, wet: 0.2 }).toDestination();
    this.distortion = new Tone.Distortion(0).connect(this.reverb);
    this.filter = new Tone.Filter(200, "lowpass").connect(this.distortion);

    // 1. Bass (Rhythmic, Heartbeat)
    this.bass = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 2,
      oscillator: { type: "sine" },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4 }
    }).connect(this.filter);

    // 2. Synth (Melodic, responds to high movement)
    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "fatsawtooth" },
      envelope: { attack: 0.1, decay: 0.1, sustain: 0.3, release: 1 }
    }).connect(this.reverb);

    this.synth.volume.value = -10;

    // Rhythmic Loop
    this.loop = new Tone.Loop((time) => {
      // Always play a kick on the beat
      if (this.bass && this.bass.name) { // Check if bass exists and is not disposed
        this.bass.triggerAttackRelease("C1", "8n", time);
      }
      
      // Randomly play notes if motion is detected (handled in update)
    }, "4n").start(0);

    Tone.Transport.bpm.value = 90;
    Tone.Transport.start();
    
    this.isInitialized = true;
  }

  /**
   * Updates the audio parameters based on motion intensity (0.0 to 1.0)
   */
  public update(intensity: number) {
    if (!this.isInitialized) return;

    // Smoothly ramp values
    const rampTime = 0.1;

    // 1. Filter cutoff opens up with motion
    if (this.filter) {
      const targetFreq = 200 + (intensity * 3000); // 200Hz to 3200Hz
      this.filter.frequency.rampTo(targetFreq, rampTime);
    }

    // 2. Distortion increases slightly with extreme motion
    if (this.distortion) {
      this.distortion.distortion = intensity * 0.4;
    }

    // 3. BPM increases with excitement
    Tone.Transport.bpm.rampTo(90 + (intensity * 40), 1);

    // 4. Generative Melody triggering
    // Higher intensity = higher chance of notes playing and higher pitch
    if (intensity > 0.1 && Math.random() < intensity) {
        const noteIndex = Math.floor(Math.random() * this.scale.length);
        const note = this.scale[noteIndex];
        // Length of note decreases as intensity increases (staccato)
        const duration = intensity > 0.6 ? "16n" : "8n";
        
        if (this.synth) {
            this.synth.triggerAttackRelease(note, duration, Tone.now(), intensity);
        }
    }
  }

  public stop() {
    this.isInitialized = false; // Prevent update loop from accessing disposed nodes

    Tone.Transport.stop();
    Tone.Transport.cancel(); // Clear all scheduled events
    
    // Dispose and nullify to ensure clean restart
    this.loop?.dispose();
    this.loop = null;

    this.bass?.dispose();
    this.bass = null;

    this.synth?.dispose();
    this.synth = null;

    this.filter?.dispose();
    this.filter = null;
    
    this.distortion?.dispose();
    this.distortion = null;

    this.reverb?.dispose();
    this.reverb = null;
  }
}

export const audioEngine = new AudioEngine();
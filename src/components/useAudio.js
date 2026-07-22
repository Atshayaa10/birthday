import { useEffect, useRef } from 'react';

const notes = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
};

const patterns = {
  1: { type: 'square', notes: ['E4', 'G4', 'C5', 'G4', 'F4', 'A4', 'C5', 'A4'], speed: 150 },
  2: { type: 'triangle', notes: ['C3', 'G3', 'C4', 'G3', 'A#2', 'F3', 'A#3', 'F3'], speed: 180 },
  3: { type: 'sawtooth', notes: ['D4', 'A4', 'F4', 'D5', 'E4', 'B4', 'G4', 'E5'], speed: 120 },
  gallery: { type: 'sine', notes: ['C4', 'E4', 'G4', 'B4', 'C5', 'A4', 'F4', 'D4'], speed: 400 } // elegant slow arpeggio
};

export const useAudio = () => {
  const ctx = useRef(null);
  const interval = useRef(null);
  const scratchOsc = useRef(null);
  const scratchGain = useRef(null);
  const bgmGain = useRef(null);

  useEffect(() => {
    return () => stopMusic();
  }, []);

  const initAudio = () => {
    if (!ctx.current) {
      ctx.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx.current.state === 'suspended') {
      ctx.current.resume();
    }
  };

  const stopMusic = () => {
    if (interval.current) clearInterval(interval.current);
    if (bgmGain.current && ctx.current) {
      bgmGain.current.gain.cancelScheduledValues(ctx.current.currentTime);
      bgmGain.current.gain.setValueAtTime(bgmGain.current.gain.value, ctx.current.currentTime);
      bgmGain.current.gain.linearRampToValueAtTime(0.001, ctx.current.currentTime + 0.5);
    }
  };

  const playBGM = (track) => {
    initAudio();
    stopMusic();

    const pattern = patterns[track] || patterns[1];
    let step = 0;

    // Master gain for this track
    const masterGain = ctx.current.createGain();
    masterGain.gain.value = 0.05; // lower volume for BGM
    masterGain.connect(ctx.current.destination);
    bgmGain.current = masterGain;

    const playNote = () => {
      if (!ctx.current) return;
      const t = ctx.current.currentTime;
      const osc = ctx.current.createOscillator();
      const gain = ctx.current.createGain();
      
      osc.type = pattern.type;
      osc.frequency.setValueAtTime(notes[pattern.notes[step]] || 440, t);
      
      osc.connect(gain);
      gain.connect(masterGain);
      
      if (track === 'gallery') {
        // elegant soft attack and long release
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.5, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
        osc.start(t);
        osc.stop(t + 1.5);
      } else {
        // 8-bit snappy
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + (pattern.speed / 1000) * 0.8);
        osc.start(t);
        osc.stop(t + (pattern.speed / 1000));
      }

      step = (step + 1) % pattern.notes.length;
    };

    playNote();
    interval.current = setInterval(playNote, pattern.speed);
  };

  // Scratch sound effect (white noise through bandpass)
  const initScratch = () => {
    initAudio();
    if (!scratchOsc.current) {
      const bufferSize = ctx.current.sampleRate * 2; 
      const buffer = ctx.current.createBuffer(1, bufferSize, ctx.current.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1; // white noise
      }
      
      const noiseSource = ctx.current.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const filter = ctx.current.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 4000;

      const gain = ctx.current.createGain();
      gain.gain.value = 0;

      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.current.destination);

      noiseSource.start();

      scratchOsc.current = { source: noiseSource, filter, gain };
      scratchGain.current = gain;
    }
  };

  const setScratching = (isScratching) => {
    if (!ctx.current || !scratchGain.current) return;
    const t = ctx.current.currentTime;
    scratchGain.current.gain.cancelScheduledValues(t);
    if (isScratching) {
      scratchGain.current.gain.linearRampToValueAtTime(0.05, t + 0.05); // volume of scratch
    } else {
      scratchGain.current.gain.linearRampToValueAtTime(0, t + 0.1);
    }
  };

  return { playBGM, stopMusic, initScratch, setScratching };
};

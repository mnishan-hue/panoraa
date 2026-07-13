import { useState, useRef, useCallback } from "react";

export function useAmbientSound() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const start = useCallback(() => {
    if (ctxRef.current) return;
    try {
      const ctx = new AudioContext();
      ctxRef.current = ctx;

      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Pink-ish noise (smoother than white)
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5) * 0.11;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      sourceRef.current = source;

      // Low-pass filter for wind-like texture
      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = 350;
      lpf.Q.value = 0.3;

      // Gentle notch to remove harshness
      const notch = ctx.createBiquadFilter();
      notch.type = "notch";
      notch.frequency.value = 1200;
      notch.Q.value = 0.5;

      const gain = ctx.createGain();
      gain.gain.value = 0;
      gainRef.current = gain;

      source.connect(lpf);
      lpf.connect(notch);
      notch.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      // Fade in gently
      gain.gain.setTargetAtTime(0.06, ctx.currentTime, 0.5);
      setPlaying(true);
    } catch {
      // Browser blocked — ignore
    }
  }, []);

  const stop = useCallback(() => {
    if (!ctxRef.current || !gainRef.current) return;
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    // Fade out
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => {
      try {
        sourceRef.current?.stop();
        ctx.close();
      } catch { /* ignore */ }
      ctxRef.current = null;
      gainRef.current = null;
      sourceRef.current = null;
    }, 1500);
    setPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    if (playing) stop(); else start();
  }, [playing, start, stop]);

  return { playing, toggle };
}

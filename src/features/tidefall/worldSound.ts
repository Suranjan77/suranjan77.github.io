function landscape(ctx: AudioContext) {
  const air = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = air.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBiquadFilter(), level = ctx.createGain();
  wind.type = "bandpass";
  level.gain.value = 0;
  wind.connect(level).connect(ctx.destination);
  const breeze = ctx.createBufferSource();
  breeze.buffer = air;
  breeze.loop = true;
  breeze.connect(wind);
  breeze.start();

  function sound(at: number, hz: number, end: number, volume: number, length: number, noise = false) {
    const voice = noise ? ctx.createBufferSource() : ctx.createOscillator();
    const fade = ctx.createGain();
    const pitch = "buffer" in voice ? ctx.createBiquadFilter() : voice;
    if ("buffer" in voice) {
      voice.buffer = air;
      voice.connect(pitch);
      voice.start(at, Math.random());
    } else voice.start(at);
    pitch.frequency.setValueAtTime(hz, at).exponentialRampToValueAtTime(end, at + length);
    fade.gain.setValueAtTime(0, at).linearRampToValueAtTime(volume, at + .009)
      .exponentialRampToValueAtTime(.00001, at + length);
    pitch.connect(fade).connect(ctx.destination);
    voice.stop(at + length);
  }
  function bell(at: number, hz: number, strength: number) {
    sound(at, hz, hz, strength, 1.9);
    sound(at, hz * 2.71, hz * 2.71, strength * .34, .75);
    sound(at, hz * 4.32, hz * 4.32, strength * .12, .3);
  }

  let last = -1, previous = 0, stride = Math.PI / 2, call = 0, gust = 0;
  return (region: number, speed: number, wet: boolean, event: number) => {
    const t = ctx.currentTime;
    if (last !== region) {
      last = region;
      gust = t;
      call = t + .65;
    }
    if (t >= gust) {
      wind.frequency.setTargetAtTime([740, 440, 205, 1090, 310][region] * (.7 + Math.random() * .6), t, .6);
      level.gain.setTargetAtTime([.022, .036, .057, .015, .046][region] * (.6 + Math.random() * .7), t, .55);
      gust = t + 1 + Math.random() * 2;
    }
    stride += Math.min(.07, t - previous) * speed * .105 * .64;
    previous = t;
    if (stride >= Math.PI) {
      const hz = (wet ? 3700 : [1330, 2260, 3640, 940, 640][region]) * (.83 + Math.random() * .33);
      sound(t, hz, hz * .26, .074, wet ? .28 : .16, true);
      sound(t + .01, wet ? 380 : 140, wet ? 830 : 64, .028, .108);
      stride %= Math.PI;
    }
    if (t >= call) {
      const r = .87 + Math.random() * .25;
      if (region === 4) {
        sound(t, 4500, 185, .071, .27, true);
        bell(t, 811 * r, .011);
      } else if (region === 2) {
        sound(t, 395 * r, 266 * r, .009, 1.1);
      } else {
        const hz = [1630, 2300, 0, 570][region] * r;
        sound(t, hz, hz * 1.54, .009, .19);
        sound(t + .16, hz * 1.39, hz * .82, .008, .25);
      }
      call = t + 3.5 + Math.random() * 6;
    }
    if (event) {
      bell(t, [0, 471, 1245, 665][event], .051);
      if (event !== 2) bell(t + .41, event === 1 ? 367 : 1070, .027);
    }
  };
}

export function worldSound() {
  let ctx: AudioContext | undefined, play: ReturnType<typeof landscape> | undefined;
  return {
    start() {
      if (typeof AudioContext === "undefined") return;
      ctx ??= new AudioContext();
      play ??= landscape(ctx);
      void ctx.resume().catch(() => {});
    },
    stop() { void ctx?.suspend().catch(() => {}); },
    end() { void ctx?.close().catch(() => {}); ctx = play = undefined; },
    step(region: number, speed: number, wet: boolean, event: number) {
      if (ctx?.state === "running") play?.(region, speed, wet, event);
    },
  };
}

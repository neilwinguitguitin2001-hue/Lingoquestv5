// Island Breeze uses soft plucks and sustained chords.
export function createIslandMusic(context: AudioContext, destination: AudioNode = context.destination) {
  return createMusicLoop(context, destination, false);
}

// The quiz loop uses a quicker marimba-like pattern, bass and soft taps.
const questIntroBars = 2;
const loopBars = 8;

export function createQuestMusic(context: AudioContext, destination: AudioNode, buffer: AudioBuffer | null = null) {
  return createMusicLoop(context, destination, true, buffer);
}

function buildMusicBuffer(context: AudioContext, quest: boolean) {
  const rate = 22050;
  const beat = quest ? 0.56 : 0.75;
  const barLength = Math.round(4 * beat * rate);
  const introLength = quest ? questIntroBars * barLength : 0;
  const length = loopBars * barLength + introLength;
  const buffer = context.createBuffer(2, length, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const chords = quest ? [
    [48, 55, 60, 64], [45, 52, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62],
    [48, 55, 60, 67], [45, 52, 60, 64], [41, 53, 57, 65], [43, 55, 59, 62],
  ] : [
    [50, 57, 62, 65], [46, 53, 60, 65], [53, 60, 65, 69], [48, 55, 62, 64],
    [50, 57, 62, 69], [46, 53, 62, 65], [53, 60, 65, 69], [48, 55, 62, 64],
  ];
  const pattern = quest
    ? [[0, 2], [0.5, 3], [1.5, 1], [2, 2], [2.75, 3], [3.5, 2]]
    : [[0, 2], [0.75, 1], [1.5, 3], [2.5, 2], [3.25, 1]];

  function mixNote(midi: number, start: number, duration: number, volume: number, pan: number, pluck: boolean) {
    const phaseIncrement = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
    const frames = Math.round(duration * rate);
    const offset = Math.round(start * rate);
    const leftGain = Math.sqrt(1 - pan) * volume;
    const rightGain = Math.sqrt(pan) * volume;

    for (let frame = 0; frame < frames; frame++) {
      const time = frame / rate;
      const phase = frame * phaseIncrement;
      const envelope = pluck
        ? Math.min(time / 0.013, 1) * Math.exp(-3.6 * time) * Math.min((duration - time) / 0.11, 1)
        : Math.sin(Math.PI * frame / frames) ** 1.8;
      const tone = Math.sin(phase) + (pluck ? 0.28 * Math.exp(-3 * time) : 0.12) * Math.sin(2 * phase);
      const sample = tone * envelope;
      const position = offset + frame;
      const index = position >= length ? introLength + position - length : (position + length) % length;
      left[index] += sample * leftGain;
      right[index] += sample * rightGain;
    }
  }

  if (quest) {
    // A soft bass pulse gains a melody and percussion before the full loop.
    for (let bar = 0; bar < questIntroBars; bar++) {
      const chord = chords[bar];
      const start = bar * 4 * beat;
      mixNote(chord[0], start, 0.58, 0.075, 0.5, true);
      mixNote(chord[0] + 7, start + 2 * beat, 0.52, 0.065, 0.5, true);
      mixNote(chord[2] + 12, start + 0.75 * beat, 0.38, 0.045 + bar * 0.015, 0.4, true);
      mixNote(chord[3] + 12, start + 2.75 * beat, 0.36, 0.045 + bar * 0.015, 0.65, true);
      if (bar > 0) mixNote(39, start + 3 * beat, 0.14, 0.04, 0.74, true);
    }
  }

  chords.forEach((chord, bar) => {
    const start = (bar + (quest ? questIntroBars : 0)) * 4 * beat;
    if (quest) {
      mixNote(chord[0], start, 0.66, 0.10, 0.5, true);
      mixNote(chord[0] + 7, start + 2 * beat, 0.55, 0.075, 0.5, true);
      mixNote(39, start + beat, 0.14, 0.04, 0.26, true);
      mixNote(39, start + 3 * beat, 0.14, 0.04, 0.74, true);
    } else {
      chord.forEach((note, index) => mixNote(note, start - 0.3, 3.55, 0.035, 0.22 + index * 0.17, false));
    }
    for (const [offset, index] of pattern) {
      const note = chord[index] + 12;
      const time = start + offset * beat;
      mixNote(note, time, quest ? 0.38 : 1.38, 0.072, 0.32 + index * 0.1, true);
      mixNote(note, time + 0.22, quest ? 0.32 : 1.38, 0.013, 0.75, true);
    }
  });

  return buffer;
}

function createMusicLoop(context: AudioContext, destination: AudioNode, quest: boolean, cached: AudioBuffer | null = null) {
  const track = context.createBufferSource();
  track.buffer = cached ?? buildMusicBuffer(context, quest);
  track.loop = true;
  if (quest) track.loopStart = track.buffer.duration * questIntroBars / (loopBars + questIntroBars);
  const gain = context.createGain();
  gain.gain.value = quest ? 0.65 : 0.6;
  track.connect(gain).connect(destination);
  return track;
}


// Layered waves and soft breeze, generated locally with a repeatable noise signal.
export function createSeaAmbience(context: AudioContext, destination: AudioNode) {
  const rate = 16000;
  const length = rate * 12;
  const overlap = rate * 2;
  const buffer = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    const raw = new Float32Array(length + overlap);
    let state = 19387 + channel * 917;
    let breeze = 0;
    for (let index = 0; index < raw.length; index++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      const white = state / 2147483648 - 1;
      breeze = (breeze + 0.035 * white) / 1.035;
      const wave = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(index / rate * Math.PI / 3 + channel * 0.4)) ** 2;
      raw[index] = (breeze * 1.5 + white * 0.012) * wave;
    }
    // Blend the tail into the head without fading to silence. The buffer seam
    // follows consecutive raw samples; independent noise uses equal-power gains.
    for (let index = 0; index < length; index++) {
      const phase = Math.min(1, index / overlap) * Math.PI / 2;
      samples[index] = index < overlap
        ? raw[length + index] * Math.cos(phase) + raw[index] * Math.sin(phase)
        : raw[index];
    }
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(destination);
  return source;
}

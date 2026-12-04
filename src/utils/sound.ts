let sharedAudioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let reverbSendNode: GainNode | null = null;

function getAudioEngine(): {
  ctx: AudioContext;
  dryBus: AudioNode;
  wetBus: AudioNode;
} | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
    const now = sharedAudioCtx.currentTime;

    masterCompressor = sharedAudioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-14, now);
    masterCompressor.knee.setValueAtTime(12, now);
    masterCompressor.ratio.setValueAtTime(4, now);
    masterCompressor.attack.setValueAtTime(0.005, now);
    masterCompressor.release.setValueAtTime(0.2, now);
    masterCompressor.connect(sharedAudioCtx.destination);

    reverbSendNode = sharedAudioCtx.createGain();
    reverbSendNode.gain.setValueAtTime(0.26, now);

    const delayL = sharedAudioCtx.createDelay(0.5);
    const delayR = sharedAudioCtx.createDelay(0.5);
    delayL.delayTime.setValueAtTime(0.055, now);
    delayR.delayTime.setValueAtTime(0.089, now);

    const dampFilter = sharedAudioCtx.createBiquadFilter();
    dampFilter.type = 'lowpass';
    dampFilter.frequency.setValueAtTime(2400, now);

    const feedback = sharedAudioCtx.createGain();
    feedback.gain.setValueAtTime(0.28, now);

    reverbSendNode.connect(delayL);
    reverbSendNode.connect(delayR);
    delayL.connect(dampFilter);
    delayR.connect(dampFilter);
    dampFilter.connect(feedback);
    feedback.connect(delayL);
    dampFilter.connect(masterCompressor);
  }

  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }

  const out = masterCompressor ?? sharedAudioCtx.destination;
  return {
    ctx: sharedAudioCtx,
    dryBus: out,
    wetBus: reverbSendNode ?? out,
  };
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface PianoNoteOptions {
  delaySec?: number;
  durationSec?: number;
  velocity?: number;
}

/**
 * 1. 모둠 편성 & 발표자 전용: 맑고 영롱한 그랜드피아노 음색
 */
export function playGrandPianoNote(
  midiNote: number,
  options: PianoNoteOptions = {}
): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, dryBus, wetBus } = engine;

    const { delaySec = 0, durationSec = 1.45, velocity = 0.36 } = options;
    const start = ctx.currentTime + delaySec;
    const freq = midiToFreq(midiNote);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.7, start);
    filter.frequency.setValueAtTime(Math.min(7800, freq * 7.5), start);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(420, freq * 2.1),
      start + 0.28
    );

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(velocity, start + 0.008);
    env.gain.exponentialRampToValueAtTime(velocity * 0.42, start + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    filter.connect(env);
    env.connect(dryBus);
    env.connect(wetBus);

    const partials: {
      ratio: number;
      detune: number;
      amp: number;
      type: OscillatorType;
    }[] = [
      { ratio: 1, detune: -1.4, amp: 0.55, type: 'sine' },
      { ratio: 1, detune: 1.4, amp: 0.55, type: 'sine' },
      { ratio: 2, detune: 0, amp: 0.34, type: 'sine' },
      { ratio: 3, detune: 0, amp: 0.14, type: 'sine' },
      { ratio: 4, detune: 0, amp: 0.06, type: 'triangle' },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.ratio, start);
      if (p.detune !== 0) {
        osc.detune.setValueAtTime(p.detune, start);
      }

      const harmonicDecay =
        p.ratio >= 3
          ? durationSec * 0.45
          : p.ratio === 2
            ? durationSec * 0.72
            : durationSec;
      pGain.gain.setValueAtTime(p.amp, start);
      pGain.gain.exponentialRampToValueAtTime(0.001, start + harmonicDecay);

      osc.connect(pGain);
      pGain.connect(filter);
      osc.start(start);
      osc.stop(start + durationSec + 0.04);
    }
  } catch {
    // Ignore audio errors
  }
}

const TEAM_CHORD_ROOTS = [72, 65, 67, 72, 74, 67, 65, 72];

const CHORD_INTERVALS_BY_SIZE: Record<number, number[]> = {
  1: [0],
  2: [0, 7],
  3: [0, 4, 7],
  4: [0, 4, 7, 12],
  5: [0, 4, 7, 12, 16],
  6: [0, 4, 7, 12, 16, 19],
};

export function getTeamChordNote(
  teamIndex: number,
  memberIndex: number,
  teamSize: number
): number {
  const root = TEAM_CHORD_ROOTS[teamIndex % TEAM_CHORD_ROOTS.length];

  if (teamSize <= 6 && CHORD_INTERVALS_BY_SIZE[teamSize]) {
    const intervals = CHORD_INTERVALS_BY_SIZE[teamSize];
    return root + intervals[memberIndex % intervals.length];
  }

  const basePattern = [0, 4, 7];
  const octaveOffset = Math.floor(memberIndex / basePattern.length) * 12;
  const interval = basePattern[memberIndex % basePattern.length];
  return root + Math.min(24, octaveOffset + interval);
}

export function playTeamHarmonyNote(
  teamIndex: number,
  memberIndex: number,
  teamSize: number
): void {
  const midi = getTeamChordNote(teamIndex, memberIndex, teamSize);
  const isLastInTeam = memberIndex === teamSize - 1;

  playGrandPianoNote(midi, {
    durationSec: isLastInTeam ? 1.85 : 1.35,
    velocity: isLastInTeam ? 0.42 : 0.34,
  });
}

export function playEnterPianoNote(stepIndex = 0): void {
  const arpeggio = [72, 76, 79, 84];
  const midi = arpeggio[stepIndex % arpeggio.length];
  playGrandPianoNote(midi, { durationSec: 0.9, velocity: 0.3 });
}

export function playMozartPresenterSound(): void {
  const notes: {
    midi: number;
    offset: number;
    duration: number;
    velocity: number;
  }[] = [
    { midi: 72, offset: 0.0, duration: 0.65, velocity: 0.3 },
    { midi: 76, offset: 0.075, duration: 0.65, velocity: 0.3 },
    { midi: 79, offset: 0.15, duration: 0.65, velocity: 0.32 },
    { midi: 84, offset: 0.225, duration: 0.75, velocity: 0.36 },
    { midi: 83, offset: 0.31, duration: 0.55, velocity: 0.28 },
    { midi: 86, offset: 0.39, duration: 0.55, velocity: 0.3 },
    { midi: 84, offset: 0.48, duration: 1.65, velocity: 0.42 },
  ];

  for (const n of notes) {
    playGrandPianoNote(n.midi, {
      delaySec: n.offset,
      durationSec: n.duration,
      velocity: n.velocity,
    });
  }
}

let activeLadderStop: (() => void) | null = null;

export function stopLadderSound(): void {
  if (activeLadderStop) {
    activeLadderStop();
    activeLadderStop = null;
  }
}

/**
 * 2. 사다리타기 전용: 경쾌한 마림바 / 실로폰 말렛 사운드
 */
function playMalletNote(
  freq: number,
  delaySec = 0,
  durationSec = 0.42,
  velocity = 0.32,
  brightBell = false,
  targetBus?: { dry: AudioNode; wet: AudioNode },
  trackOsc?: (osc: OscillatorNode) => void
): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, dryBus, wetBus } = engine;
    const outDry = targetBus?.dry ?? dryBus;
    const outWet = targetBus?.wet ?? wetBus;
    const start = ctx.currentTime + delaySec;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);

    // Marimba uses 4x overtone briefly; glockenspiel uses 2.756x bell overtone
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * (brightBell ? 2.756 : 4), start);

    g1.gain.setValueAtTime(0.0001, start);
    g1.gain.linearRampToValueAtTime(velocity, start + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    g2.gain.setValueAtTime(0.0001, start);
    g2.gain.linearRampToValueAtTime(
      velocity * (brightBell ? 0.35 : 0.24),
      start + 0.003
    );
    g2.gain.exponentialRampToValueAtTime(
      0.0001,
      start + (brightBell ? durationSec * 0.65 : 0.085)
    );

    osc1.connect(g1);
    g1.connect(outDry);
    g1.connect(outWet);

    osc2.connect(g2);
    g2.connect(outDry);

    osc1.start(start);
    osc1.stop(start + durationSec + 0.03);
    osc2.start(start);
    osc2.stop(start + durationSec + 0.03);

    if (trackOsc) {
      trackOsc(osc1);
      trackOsc(osc2);
    }
  } catch {
    // Ignore audio errors
  }
}

export function playLadderStartSound(colIndex = 0): void {
  const pentatonic = [74, 76, 79, 81, 86];
  const midi = pentatonic[colIndex % pentatonic.length];
  playMalletNote(midiToFreq(midi), 0, 0.28, 0.34, false);
}

/**
 * 사다리를 타고 내려가는 동안 재생되는 "띠리디리딩딩 띠리디리딩" 멜로디
 */
export function playLadderWalkingMelody(
  durationSec = 3.2,
  colIndex = 0
): void {
  stopLadderSound();

  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, dryBus, wetBus } = engine;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(1, ctx.currentTime);
    bus.connect(dryBus);
    bus.connect(wetBus);

    const oscs: OscillatorNode[] = [];
    const registerOsc = (osc: OscillatorNode) => {
      oscs.push(osc);
    };

    // Transpose slightly per column so each participant feels fresh
    const transpose = [0, 2, -2, 3, 5][colIndex % 5];

    // Rhythmic "띠-리-디-리-딩-딩 | 띠-리-디-리-딩~" motif (repeats cleanly across descent)
    const pattern: {
      midi: number;
      offset: number;
      duration: number;
      velocity: number;
      bright?: boolean;
    }[] = [
      // Phrase 1: 띠-리-디-리-딩-딩
      { midi: 72, offset: 0.0, duration: 0.22, velocity: 0.28 },
      { midi: 74, offset: 0.14, duration: 0.22, velocity: 0.26 },
      { midi: 76, offset: 0.28, duration: 0.22, velocity: 0.28 },
      { midi: 79, offset: 0.42, duration: 0.22, velocity: 0.3 },
      { midi: 81, offset: 0.56, duration: 0.32, velocity: 0.36, bright: true },
      { midi: 79, offset: 0.77, duration: 0.34, velocity: 0.36, bright: true },

      // Phrase 2: 띠-리-디-리-딩~
      { midi: 74, offset: 1.03, duration: 0.22, velocity: 0.28 },
      { midi: 76, offset: 1.17, duration: 0.22, velocity: 0.26 },
      { midi: 79, offset: 1.31, duration: 0.22, velocity: 0.29 },
      { midi: 81, offset: 1.45, duration: 0.22, velocity: 0.31 },
      { midi: 83, offset: 1.59, duration: 0.38, velocity: 0.37, bright: true },

      // Phrase 3: 띠-리-디-리-딩-딩 (upbeat climb)
      { midi: 76, offset: 1.88, duration: 0.22, velocity: 0.29 },
      { midi: 79, offset: 2.02, duration: 0.22, velocity: 0.27 },
      { midi: 81, offset: 2.16, duration: 0.22, velocity: 0.3 },
      { midi: 79, offset: 2.3, duration: 0.22, velocity: 0.28 },
      { midi: 84, offset: 2.44, duration: 0.3, velocity: 0.38, bright: true },
      { midi: 83, offset: 2.64, duration: 0.32, velocity: 0.36, bright: true },

      // Phrase 4: 띠-리-디-리-딩 (lead-in to finish)
      { midi: 79, offset: 2.88, duration: 0.2, velocity: 0.3 },
      { midi: 81, offset: 3.01, duration: 0.2, velocity: 0.31 },
      { midi: 83, offset: 3.14, duration: 0.22, velocity: 0.33 },
    ];

    const cutoff = Math.max(0.5, durationSec - 0.04);
    for (const note of pattern) {
      if (note.offset >= cutoff) break;
      playMalletNote(
        midiToFreq(note.midi + transpose),
        note.offset,
        note.duration,
        note.velocity,
        Boolean(note.bright),
        { dry: bus, wet: bus },
        registerOsc
      );
    }

    activeLadderStop = () => {
      try {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
        for (const osc of oscs) {
          try {
            osc.stop(now + 0.04);
          } catch {
            // Already stopped
          }
        }
      } catch {
        // Ignore
      }
    };
  } catch {
    // Ignore audio errors
  }
}

export function playLadderFinishSound(colIndex = 0): void {
  stopLadderSound();
  const transpose = [0, 2, -2, 3, 5][colIndex % 5];
  // Sparkling 3-note arrival chime ("띠-리-링~★")
  playMalletNote(midiToFreq(79 + transpose), 0, 0.45, 0.32, true);
  playMalletNote(midiToFreq(83 + transpose), 0.075, 0.5, 0.34, true);
  playMalletNote(midiToFreq(84 + transpose), 0.15, 0.95, 0.4, true);
}

export function playLadderAllFanfare(): void {
  stopLadderSound();
  const run = [74, 78, 81, 86, 90, 93]; // D major glockenspiel cascade
  run.forEach((midi, idx) => {
    playMalletNote(
      midiToFreq(midi),
      idx * 0.065,
      idx === run.length - 1 ? 1.1 : 0.45,
      idx === run.length - 1 ? 0.38 : 0.26,
      true
    );
  });
}

/**
 * 3. 타이머 종료 전용: 따뜻한 학교/교실 4음 벨 차임 ("딩-동-댕-동~♪")
 */
export function playTimerFinishChime(): void {
  const chimeNotes: { midi: number; offset: number; duration: number }[] = [
    { midi: 76, offset: 0.0, duration: 0.9 },   // E5 (딩)
    { midi: 72, offset: 0.32, duration: 0.9 },  // C5 (동)
    { midi: 74, offset: 0.64, duration: 0.9 },  // D5 (댕)
    { midi: 67, offset: 0.96, duration: 1.6 },  // G4 (동~)
    { midi: 67, offset: 1.48, duration: 0.75 }, // G4 (딩)
    { midi: 74, offset: 1.8, duration: 0.75 },  // D5 (동)
    { midi: 76, offset: 2.12, duration: 0.75 }, // E5 (댕)
    { midi: 72, offset: 2.44, duration: 1.9 },  // C5 (동~~)
  ];

  for (const n of chimeNotes) {
    playMalletNote(midiToFreq(n.midi), n.offset, n.duration, 0.34, true);
  }
}

/**
 * 4. 정밀 시계 정각 알림 전용: 표준 시보 스타일의 맑은 크리스탈 톤 ("뚜-뚜-뚜-삐~!")
 */
export function playClockTickCue(): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, dryBus } = engine;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5 clean short pip

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(dryBus);
    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    // Ignore audio errors
  }
}

export function playClockTopOfHourChime(): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, dryBus, wetBus } = engine;
    const now = ctx.currentTime;

    // Clear octave crystalline chime ("삐---♪")
    [1174.66, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const peak = idx === 0 ? 0.34 : 0.14;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(gain);
      gain.connect(dryBus);
      gain.connect(wetBus);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  } catch {
    // Ignore audio errors
  }
}

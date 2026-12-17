import { describe, expect, it } from "vitest";
import { PatternBank } from "../src/domain/PatternBank.js";
import {
  ChannelMode,
  SequencerEngine,
  subOnsetTick,
  MAX_SWING,
} from "../src/domain/SequencerEngine.js";
import { TriggerSequencer } from "../src/domain/TriggerSequencer.js";
import { Transport } from "../src/domain/Transport.js";
import {
  UiController,
  UiEvent,
  UiField,
  UiLevel,
} from "../src/domain/UiController.js";
import {
  ratchetFitsStep,
  ratchetSkipsStepOnset,
  ratchetPauseUnits,
  ratchetSpan,
  ratchetTriggers,
  RATCHET_CODES,
  RATCHET_PAUSE_2,
  RATCHET_PAUSE_3,
  RATCHET_PAUSE_4,
  RATCHET_PAUSE_5,
  RATCHET_PAUSE_6,
  RATCHET_PAUSE_7,
  RATCHET_PAUSE_8,
  RATCHET_PAUSE_HALF,
  ratchetIsPause,
  isValidRatchet,
  RATCHET_OFFBEAT,
  RATCHET_2,
  RATCHET_3,
  RATCHET_4,
  RATCHET_6,
  RATCHET_NONE,
  RATCHET_TRIPLET,
} from "../src/domain/Pattern.js";

// La table des cadences, ecrite en clair. Elle ne passe PAS par subdivToTicks :
// une assertion qui se compare a la fonction qu'elle teste se confirme
// elle-meme.
const SUBDIVS = [
  -24, -16, -12, -8, -6, -4, -3, -2,
  1,
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 24, 32, 64, 128,
];

const STEP_TICKS = [
  4, 6, 8, 12, 16, 24, 32, 48,
  96,
  192, 288, 384, 480, 576, 672, 768, 864, 960, 1056, 1152,
  1536, 2304, 3072, 6144, 12288,
];

const CODES = [RATCHET_2, RATCHET_3, RATCHET_4, RATCHET_6, RATCHET_TRIPLET];

// Nombre de declenchements RELEVE apres le lot 21. Le plancher de MIN_SLOT_TICKS
// remplace l'ancienne condition de divisibilite : SIX couples sur 125 valent 1 au
// lieu de N, contre treize avant, et tous aux trois cadences les plus rapides.
const TRIGGERS: number[][] = [
  [2, 1, 1, 1, 3], // x24 : 4 ticks, seuls R2 et le triolet tiennent
  [2, 3, 1, 1, 3], // x16 : 6 ticks
  [2, 3, 4, 1, 3], // x12 : 8 ticks
  [2, 3, 4, 6, 3], // x8
  [2, 3, 4, 6, 3], // x6
  [2, 3, 4, 6, 3], // x4
  [2, 3, 4, 6, 3], // x3
  [2, 3, 4, 6, 3], // x2
  [2, 3, 4, 6, 3], // /1
  [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3],
  [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3],
  [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3],
  [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3], [2, 3, 4, 6, 3],
];

function rig(subdiv: number, code: number, activeSteps: number[], length = 4) {
  const engine = new SequencerEngine();
  engine.setPatternBank(new PatternBank());
  const seq = new TriggerSequencer(engine);
  engine.setChannelMode(0, ChannelMode.SEQ);
  const pattern = engine.patternForChannel(0)!;
  for (const step of activeSteps) pattern.writeStep(step, true);
  if (code !== RATCHET_NONE) pattern.setRatchet(0, code);
  engine.setBaseLength(0, length);
  engine.setSubdiv(0, subdiv);
  engine.refreshTiming();
  return { engine, seq, pattern };
}

// Ecarts en ticks entre declenchements SORTIS, ceux que la sortie recoit.
// TriggerSequencer filtre sur l'activite du pas, le moteur non.
function gaps(r: ReturnType<typeof rig>, ticks: number, max: number): number[] {
  r.engine.start();
  const out: number[] = [];
  let last = 0;
  let seen = 0;
  for (let t = 1; t <= ticks; ++t) {
    r.engine.advance(1);
    r.seq.update();
    if (r.seq.triggerCount(0) === 0) continue;
    if (seen > 0 && out.length < max) out.push(t - last);
    last = t;
    ++seen;
  }
  return out;
}

describe("La cadence — les 25 valeurs", () => {
  it("donne la duree de step documentee, pour chaque cadence", () => {
    for (let i = 0; i < SUBDIVS.length; ++i) {
      const r = rig(SUBDIVS[i]!, RATCHET_NONE, []);
      expect(r.engine.getTicksPerStep(0)).toBe(STEP_TICKS[i]);
    }
  });

  it("fait durer un triolet deux steps, a toutes les cadences", () => {
    for (let i = 0; i < SUBDIVS.length; ++i) {
      const r = rig(SUBDIVS[i]!, RATCHET_TRIPLET, [0]);
      expect(r.engine.currentStepTicks(0)).toBe(STEP_TICKS[i]! * 2);
    }
  });
});

describe("La matrice ratchet x cadence", () => {
  it("est celle qui a ete auditee", () => {
    for (let i = 0; i < SUBDIVS.length; ++i) {
      for (let c = 0; c < CODES.length; ++c) {
        const r = rig(SUBDIVS[i]!, CODES[c]!, [0]);
        expect(r.engine.currentStepTriggers(0)).toBe(TRIGGERS[i]![c]);
      }
    }
  });

  // Compte les couples replies EN INTERROGEANT LE MOTEUR, jamais la table
  // ci-dessus : un compte tire de la table se confirmerait lui-meme.
  it("refuse exactement six couples", () => {
    let folded = 0;
    for (const subdiv of SUBDIVS) {
      for (const code of CODES) {
        const r = rig(subdiv, code, [0]);
        if (r.engine.currentStepTriggers(0) === 1) ++folded;
      }
    }
    expect(folded).toBe(6);
  });

  it("nomme les six couples refuses, et le predicat les refuse aussi", () => {
    const pairs: Array<[number, number]> = [
      [-24, RATCHET_3], [-24, RATCHET_4], [-24, RATCHET_6],
      [-16, RATCHET_4], [-16, RATCHET_6], [-12, RATCHET_6],
    ];
    for (const [subdiv, code] of pairs) {
      const r = rig(subdiv, code, [0]);
      expect(r.engine.currentStepTriggers(0)).toBe(1);
      expect(ratchetFitsStep(code, r.engine.getTicksPerStep(0))).toBe(false);
    }
  });

  it("laisse passer le triolet a toutes les cadences", () => {
    for (const subdiv of SUBDIVS) {
      const r = rig(subdiv, RATCHET_TRIPLET, [0]);
      expect(r.engine.currentStepTriggers(0)).toBe(3);
    }
  });

  it("ne laisse jamais un sous-declenchement deriver d'un tick entier", () => {
    for (const subdiv of SUBDIVS) {
      for (const code of CODES) {
        const r = rig(subdiv, code, [0]);
        const step = r.engine.currentStepTicks(0);
        const triggers = r.engine.currentStepTriggers(0);
        if (triggers <= 1) continue;
        for (let k = 1; k < triggers; ++k) {
          const got = subOnsetTick(step, triggers, k);
          expect(got * triggers).toBeLessThanOrEqual(step * k);
          expect(step * k - got * triggers).toBeLessThan(triggers);
        }
      }
    }
  });
});

describe("Le train de declenchements", () => {
  it("est regulier sans ratchet", () => {
    const r = rig(1, RATCHET_NONE, [0, 1, 2, 3]);
    expect(gaps(r, 96 * 6, 8)).toEqual([96, 96, 96, 96, 96]);
  });

  it("coupe le step en trois avec un ratchet 3 a l'unite", () => {
    const r = rig(1, RATCHET_3, [0, 1, 2, 3]);
    expect(gaps(r, 96 * 6, 9)).toEqual([32, 32, 96, 96, 96, 32, 32, 32, 96]);
  });

  it("emet trois fois sur deux steps avec un triolet a l'unite", () => {
    const r = rig(1, RATCHET_TRIPLET, [0, 1, 2, 3]);
    expect(gaps(r, 96 * 6, 6)).toEqual([64, 64, 96, 96, 96, 64]);
  });

  // A x3 un step vaut 32 ticks, un tiers 10,67. Les tranches font 10, 11 et 11 :
  // somme exacte de 32, aucun tick perdu.
  it("utilise tout le step quand la tranche est inegale", () => {
    const r = rig(-3, RATCHET_3, [0, 1, 2, 3]);
    const observed = gaps(r, 32 * 6, 9);
    expect(observed).toEqual([11, 11, 32, 32, 32, 10, 11, 11, 32]);
    expect(observed[5]! + observed[6]! + observed[7]!).toBe(32);
  });

  it("joue les trois notes d'un triolet a x3", () => {
    const r = rig(-3, RATCHET_TRIPLET, [0]);
    expect(r.engine.currentStepTicks(0)).toBe(64);
    expect(r.engine.currentStepTriggers(0)).toBe(3);
  });
});

describe("Le refus a la saisie", () => {
  function editRig(subdiv: number) {
    const engine = new SequencerEngine();
    engine.setPatternBank(new PatternBank());
    const transport = new Transport(engine);
    const ui = new UiController(engine, transport);
    for (let ch = 0; ch < 6; ++ch) engine.setChannelMode(ch, ChannelMode.SEQ);
    engine.setSubdiv(0, subdiv);
    engine.refreshTiming();
    const pattern = engine.patternForChannel(0)!;
    pattern.writeStep(0, true);

    ui.handle(UiEvent.Press);
    for (let guard = 0; guard < 8; ++guard) {
      if (ui.field === UiField.EditEntry) break;
      ui.handle(UiEvent.Rotate, 1);
    }
    expect(ui.field).toBe(UiField.EditEntry);
    ui.handle(UiEvent.Press);
    expect(ui.level).toBe(UiLevel.Edit);
    return { ui, pattern };
  }

  // A x24 seuls RATCHET_2 et le triolet tiennent : tourner saute R3, R4 et R6.
  it("saute les codes que la cadence refuse", () => {
    const r = editRig(-24);
    r.ui.handle(UiEvent.ShiftRotate, 1);
    expect(r.pattern.getRatchet(0)).toBe(8);
    r.ui.handle(UiEvent.ShiftRotate, 1);
    expect(r.pattern.getRatchet(0)).toBe(RATCHET_2);
    r.ui.handle(UiEvent.ShiftRotate, 1);
    expect(r.pattern.getRatchet(0)).toBe(RATCHET_TRIPLET);
  });

  it("n'en saute aucun a l'unite", () => {
    const r = editRig(1);
    for (const code of [8, 2, 3, 4, 6, 7]) {
      r.ui.handle(UiEvent.ShiftRotate, 1);
      expect(r.pattern.getRatchet(0)).toBe(code);
    }
  });
});

describe("Les quatre regles du 2026-08-23", () => {
  it("n'emet rien sur un pas inactif, quel que soit son ratchet", () => {
    for (const code of CODES) {
      const r = rig(1, code, [], 1);
      r.engine.start();
      let fired = 0;
      for (let t = 0; t < 96 * 4; ++t) {
        r.engine.advance(1);
        r.seq.update();
        fired += r.seq.triggerCount(0);
      }
      expect(fired).toBe(0);
    }
  });

  it("traite un triolet inactif comme un silence de deux unites", () => {
    const r = rig(1, RATCHET_TRIPLET, [1, 2, 3]);
    expect(gaps(r, 96 * 12, 6)).toEqual([96, 96, 288, 96, 96, 288]);
  });

  it("garde le ratchet quand le pas est desactive, et le rend avec lui", () => {
    const r = rig(1, RATCHET_NONE, []);
    r.pattern.writeStep(5, true);
    r.pattern.setRatchet(5, RATCHET_6);

    r.pattern.writeStep(5, false);
    expect(r.pattern.getRatchet(5)).toBe(RATCHET_6);

    r.pattern.writeStep(5, true);
    expect(r.pattern.getRatchet(5)).toBe(RATCHET_6);
  });

  it("efface les pas et les ratchets ensemble", () => {
    const r = rig(1, RATCHET_NONE, []);
    r.pattern.writeStep(0, true);
    r.pattern.writeStep(7, true);
    r.pattern.setRatchet(0, RATCHET_4);
    r.pattern.setRatchet(7, RATCHET_TRIPLET);

    r.pattern.clear();

    expect(r.pattern.readStep(0)).toBe(false);
    expect(r.pattern.readStep(7)).toBe(false);
    expect(r.pattern.getRatchet(0)).toBe(RATCHET_NONE);
    expect(r.pattern.getRatchet(7)).toBe(RATCHET_NONE);
  });
});

describe("Les pas pause", () => {
  function pauseRig(subdiv: number, steps: number[], pauseAt: number, code: number, length: number) {
    const engine = new SequencerEngine();
    engine.setPatternBank(new PatternBank());
    const seq = new TriggerSequencer(engine);
    engine.setChannelMode(0, ChannelMode.SEQ);
    const pattern = engine.patternForChannel(0)!;
    for (const step of steps) pattern.writeStep(step, true);
    expect(pattern.setRatchet(pauseAt, code)).toBe(true);
    engine.setBaseLength(0, length);
    engine.setSubdiv(0, subdiv);
    engine.refreshTiming();
    return { engine, seq, pattern };
  }

  function onsetTicks(r: { engine: SequencerEngine; seq: TriggerSequencer }, ticks: number): number[] {
    r.engine.reset();
    r.engine.start();
    const out: number[] = [];
    for (let t = 1; t <= ticks; ++t) {
      r.engine.advance(1);
      r.seq.update();
      for (let n = 0; n < r.seq.triggerCount(0); ++n) out.push(t);
    }
    return out;
  }

  it("portent les codes 9 a 15", () => {
    expect(RATCHET_PAUSE_2).toBe(9);
    expect(RATCHET_PAUSE_3).toBe(10);
    expect(RATCHET_PAUSE_4).toBe(11);
    expect(RATCHET_PAUSE_5).toBe(12);
    expect(RATCHET_PAUSE_6).toBe(13);
    expect(RATCHET_PAUSE_7).toBe(14);
    expect(RATCHET_PAUSE_8).toBe(15);
    for (const code of [9, 10, 11, 12, 13, 14, 15]) {
      expect(isValidRatchet(code)).toBe(true);
      expect(ratchetSpan(code), "une pause dure de 2 a 8 unites").toBe(code - 7);
      expect(ratchetPauseUnits(code)).toBe(code - 7);
      expect(ratchetTriggers(code)).toBe(1);
      expect(ratchetSkipsStepOnset(code), "une pause n emet rien").toBe(true);
    }
    for (const code of [0, 7, 8, 16]) expect(ratchetPauseUnits(code)).toBe(0);
    expect(ratchetSpan(7)).toBe(2);
    expect(ratchetSpan(8)).toBe(1);
  });

  it("un pas en pause est muet et retarde le pas suivant", () => {
    const r = pauseRig(1, [0, 1, 2], 1, RATCHET_PAUSE_3, 4);
    expect(onsetTicks(r, 96 + 3 * 96 + 95)).toEqual([1, 96 + 3 * 96]);
  });

  it("un pas en pause de 8 est muet et retarde le pas suivant", () => {
    const r = pauseRig(1, [0, 1, 2], 1, RATCHET_PAUSE_8, 4);
    expect(onsetTicks(r, 96 + 768 + 95)).toEqual([1, 864]);
  });

  it("le demi-silence porte le code 1 et c est un silence", () => {
    expect(RATCHET_PAUSE_HALF).toBe(1);
    expect(isValidRatchet(1)).toBe(true);
    expect(ratchetIsPause(1)).toBe(true);
    expect(ratchetPauseUnits(1), "aucun chiffre a dessiner").toBe(0);
    expect(ratchetTriggers(1)).toBe(1);
    expect(ratchetSkipsStepOnset(1)).toBe(true);
    expect(ratchetIsPause(9)).toBe(true);
    expect(ratchetIsPause(15)).toBe(true);
    for (const code of [0, 8, 5]) expect(ratchetIsPause(code)).toBe(false);
  });

  it("un demi-silence est muet et le pas suivant arrive une demi-unite plus tot", () => {
    const r = pauseRig(1, [0, 1, 2], 1, RATCHET_PAUSE_HALF, 4);
    expect(onsetTicks(r, 96 + 48 + 95)).toEqual([1, 144]);
  });

  it("un demi-silence dure un demi-pas a toutes les cadences", () => {
    const half = [2, 3, 4, 6, 8, 12, 16, 24, 48, 96, 144, 192, 240, 288, 336, 384, 432, 480, 528, 576,
      768, 1152, 1536, 3072, 6144];
    for (let i = 0; i < SUBDIVS.length; ++i) {
      const r = pauseRig(SUBDIVS[i]!, [0], 0, RATCHET_PAUSE_HALF, 4);
      expect(r.engine.currentStepTicks(0)).toBe(half[i]);
      expect(r.engine.currentStepTriggers(0)).toBe(0);
    }
  });

  it("a /128 une pause dure au plus cinq unites", () => {
    const expected = [24576, 36864, 49152, 61440, 61440, 61440, 61440];
    for (let k = 0; k < 7; ++k) {
      const r = pauseRig(128, [0], 0, 9 + k, 4);
      expect(r.engine.currentStepTicks(0)).toBe(expected[k]);
      expect(r.engine.currentStepTriggers(0)).toBe(0);
    }
    const r = pauseRig(64, [0], 0, RATCHET_PAUSE_8, 4);
    expect(r.engine.currentStepTicks(0)).toBe(49152);
  });

  it("sur le premier pas, garde le depart muet et allonge le pattern", () => {
    const r = pauseRig(1, [0, 1], 0, RATCHET_PAUSE_2, 2);
    expect(onsetTicks(r, 2 * 288 + 95)).toEqual([192, 288 + 192]);
  });

  it("dure ses unites et n emet rien a toutes les cadences", () => {
    const codes = [9, 10, 11, 12, 13, 14, 15];
    for (let i = 0; i + 1 < SUBDIVS.length; ++i) {
      for (let k = 0; k < 7; ++k) {
        const r = pauseRig(SUBDIVS[i]!, [0], 0, codes[k]!, 4);
        expect(r.engine.currentStepTicks(0)).toBe(STEP_TICKS[i]! * (k + 2));
        expect(ratchetFitsStep(codes[k]!, STEP_TICKS[i]!)).toBe(true);
        expect(r.engine.currentStepTriggers(0)).toBe(0);
      }
    }
  });

  it("un pas inactif en pause garde ses unites", () => {
    const r = pauseRig(1, [0, 2], 1, RATCHET_PAUSE_2, 4);
    expect(onsetTicks(r, 96 + 192 + 95)).toEqual([1, 96 + 192]);
  });

  it("est ignoree hors SEQ", () => {
    const r = pauseRig(1, [0], 0, RATCHET_PAUSE_4, 2);
    r.engine.setChannelMode(0, ChannelMode.CLOCK);
    expect(onsetTicks(r, 2 * 96)).toEqual([1, 96, 192]);
  });

  it("la liste de choix finit par les sept pauses", () => {
    expect(RATCHET_CODES.length).toBe(15);
    expect(RATCHET_CODES.slice(6)).toEqual([7, 1, 9, 10, 11, 12, 13, 14, 15]);
  });
});

describe("Le ratchet contretemps seul", () => {
  function offbeatRig(subdiv: number, steps: number[], offbeatAt: number, length: number) {
    const engine = new SequencerEngine();
    engine.setPatternBank(new PatternBank());
    const seq = new TriggerSequencer(engine);
    engine.setChannelMode(0, ChannelMode.SEQ);
    const pattern = engine.patternForChannel(0)!;
    for (const step of steps) pattern.writeStep(step, true);
    pattern.setRatchet(offbeatAt, RATCHET_OFFBEAT);
    engine.setBaseLength(0, length);
    engine.setSubdiv(0, subdiv);
    engine.refreshTiming();
    return { engine, seq, pattern };
  }

  function onsetTicks(r: { engine: SequencerEngine; seq: TriggerSequencer }, ticks: number): number[] {
    r.engine.reset();
    r.engine.start();
    const out: number[] = [];
    for (let t = 1; t <= ticks; ++t) {
      r.engine.advance(1);
      r.seq.update();
      for (let n = 0; n < r.seq.triggerCount(0); ++n) out.push(t);
    }
    return out;
  }

  it("joue la seconde moitie de son pas, et rien d autre", () => {
    const r = offbeatRig(1, [0, 1], 1, 4);
    expect(onsetTicks(r, 4 * 96 - 1)).toEqual([1, 96 + 48]);
  });

  it("sur le premier pas, garde le depart silencieux", () => {
    const r = offbeatRig(1, [0], 0, 2);
    expect(onsetTicks(r, 4 * 96)).toEqual([48, 2 * 96 + 48]);
  });

  it("le pas qui suit un contretemps joue sur son temps", () => {
    const r = offbeatRig(1, [0, 1], 0, 2);
    expect(onsetTicks(r, 2 * 96 - 1)).toEqual([48, 96]);
  });

  it("garde la duree de son pas, a toutes les cadences", () => {
    for (let i = 0; i < SUBDIVS.length; ++i) {
      const r = offbeatRig(SUBDIVS[i]!, [0], 0, 2);
      expect(r.engine.currentStepTicks(0)).toBe(STEP_TICKS[i]);
      expect(ratchetFitsStep(RATCHET_OFFBEAT, STEP_TICKS[i]!)).toBe(true);
      expect(r.engine.currentStepTriggers(0)).toBe(1);
    }
  });

  it("tombe a la moitie du pas, a toutes les cadences", () => {
    for (let i = 0; i < SUBDIVS.length; ++i) {
      if (STEP_TICKS[i]! > 2000) continue;
      const r = offbeatRig(SUBDIVS[i]!, [0], 0, 2);
      expect(onsetTicks(r, 2 * STEP_TICKS[i]!)).toEqual([STEP_TICKS[i]! / 2]);
    }
  });

  it("reste muet sur un pas inactif", () => {
    const r = offbeatRig(1, [], 0, 2);
    expect(onsetTicks(r, 4 * 96)).toEqual([]);
  });

  it("est ignore hors du mode SEQ", () => {
    const r = offbeatRig(1, [0], 0, 2);
    r.engine.setChannelMode(0, ChannelMode.CLOCK);
    expect(onsetTicks(r, 2 * 96)).toEqual([1, 96, 192]);
  });

  it("porte le code 8, et c est un ratchet valide", () => {
    expect(RATCHET_OFFBEAT).toBe(8);
    expect(isValidRatchet(8)).toBe(true);
    expect(isValidRatchet(5)).toBe(false);
    expect(isValidRatchet(16)).toBe(false);
    expect(ratchetSkipsStepOnset(8)).toBe(true);
    expect(ratchetSkipsStepOnset(2)).toBe(false);
    expect(ratchetSkipsStepOnset(0)).toBe(false);
  });
});

describe("Le swing", () => {
  function swingRig(subdiv: number, swing: number) {
    const engine = new SequencerEngine();
    engine.setPatternBank(new PatternBank());
    const seq = new TriggerSequencer(engine);
    engine.setChannelMode(0, ChannelMode.SEQ);
    const pattern = engine.patternForChannel(0)!;
    for (let i = 0; i < 4; ++i) pattern.writeStep(i, true);
    engine.setBaseLength(0, 4);
    engine.setSubdiv(0, subdiv);
    engine.setSwing(0, swing);
    engine.refreshTiming();
    return { engine, seq, pattern };
  }

  function onsetTicks(r: { engine: SequencerEngine; seq: TriggerSequencer }, ticks: number): number[] {
    r.engine.reset();
    r.engine.start();
    const out: number[] = [];
    for (let t = 1; t <= ticks; ++t) {
      r.engine.advance(1);
      r.seq.update();
      for (let n = 0; n < r.seq.triggerCount(0); ++n) out.push(t);
    }
    return out;
  }

  it("vaut 0 par defaut et s arrete a 49", () => {
    const engine = new SequencerEngine();
    expect(MAX_SWING).toBe(49);
    expect(engine.getSwing(0)).toBe(0);
    engine.setSwing(0, 33);
    expect(engine.getSwing(0)).toBe(33);
    expect(engine.getSwing(1), "le swing appartient au canal").toBe(0);
    engine.setSwing(0, 60);
    expect(engine.getSwing(0)).toBe(49);
    expect(engine.getSwing(6)).toBe(0);
  });

  it("retarde les pas impairs de son pourcentage", () => {
    expect(onsetTicks(swingRig(1, 25), 4 * 96 - 1)).toEqual([1, 120, 192, 312]);
  });

  it("34 % donne le tiers exact a la double croche", () => {
    expect(onsetTicks(swingRig(-4, 34), 4 * 24 - 1)).toEqual([1, 32, 48, 80]);
  });

  it("donne le meme nombre de ticks que le C++", () => {
    expect(onsetTicks(swingRig(2, 38), 2 * 192 - 1)[1], "a /2, 38 % donne 73 ticks").toBe(192 + 73);
    expect(onsetTicks(swingRig(1, 49), 2 * 96 - 1)[1], "a x1, 49 % donne 47 ticks").toBe(96 + 47);
  });

  it("garde la duree du pas et un seul trigger", () => {
    const r = swingRig(1, 40);
    r.engine.reset();
    r.engine.start();
    r.engine.advance(96);
    expect(r.engine.currentStepTicks(0)).toBe(96);
    expect(r.engine.currentStepTriggers(0)).toBe(1);
  });

  it("laisse un pas qui porte un type de pas", () => {
    const r = swingRig(1, 25);
    r.pattern.setRatchet(1, RATCHET_2);
    expect(onsetTicks(r, 2 * 96 - 1)).toEqual([1, 96, 144]);
  });

  it("est ignore hors SEQ et survit a un changement de mode", () => {
    const r = swingRig(1, 25);
    r.engine.setChannelMode(0, ChannelMode.CLOCK);
    expect(r.engine.getChannelMode(0)).toBe(ChannelMode.CLOCK);
    expect(r.engine.getSwing(0)).toBe(25);
    expect(onsetTicks(r, 2 * 96)[1]).toBe(96);
    r.engine.setChannelMode(0, ChannelMode.RANDOM);
    expect(onsetTicks(r, 2 * 96), "un canal aleatoire ne swingue pas").toEqual([1, 96, 192]);
    r.engine.setChannelMode(0, ChannelMode.SEQ);
    expect(r.engine.getSwing(0)).toBe(25);
    r.engine.setSwing(0, 49);
    expect(r.engine.getChannelMode(0)).toBe(ChannelMode.SEQ);
  });

  it("un pas impair inactif reste muet", () => {
    const r = swingRig(1, 25);
    r.pattern.writeStep(1, false);
    expect(onsetTicks(r, 3 * 96 - 1)).toEqual([1, 192]);
  });

  it("ne perd aucun trigger a la cadence la plus rapide", () => {
    expect(onsetTicks(swingRig(-24, 10), 4 * 4 - 1)).toEqual([1, 4, 8, 12]);
  });
});

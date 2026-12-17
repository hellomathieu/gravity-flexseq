/**
 * SequencerEngine — coeur du modele temporel FlexSeq (modele de reference TS).
 *
 * Decisions validees (Phase 2) :
 *  - masterPhase = compteur MONOTONE de ticks a 96 PPQN (resolution interne
 *    libGravity ; SUBDIV historiques exacts). 1/16 non fige : chaque channel
 *    divise par son propre `ticksPerStep`.
 *  - Type uint32 (deborde apres ~221 j a 140 BPM -> pas de normalisation).
 *  - masterPhase independant de LENGTH / du pattern. Reset global -> 0 ;
 *    stop() conserve la phase.
 *
 * PROJECTION -> effectiveStep : PHASE LOCALE LISSEE (decision 2026-08-16).
 * Chaque channel maintient une position locale (`localStep`) + un accumulateur
 * de ticks intra-step. `advance()` fait franchir les frontieres de step et
 * incremente localStep en bouclant sur effectiveLength. Un changement de
 * LENGTH ne fait PAS sauter le playhead : localStep est conserve, et n'est
 * replie (`% newLength`) que s'il tombe hors de la nouvelle longueur. C'est le
 * role de la `phase locale` / `phaseOffset` prevue par le PRD (par opposition
 * a la projection `masterPhase % length` ancree a l'origine globale, qui
 * sautait a chaque edition de LENGTH).
 *
 * Consequence assumee : effectiveStep depend de l'historique des changements
 * de LENGTH (path-dependent). Un reset global realigne tous les channels a 0.
 *
 * HORS PERIMETRE (differe) : couche Transport (clock->progression), grille
 * METER/SUBDIV/MEASURES, modulation CV. `ticksPerStep` reste provisoirement a
 * l'equivalent 1/16.
 */

import { subdivToTicks, DEFAULT_SUBDIV } from "./subdiv.js";
import {
  CvDestination,
  CV_DESTINATION_COUNT,
  CV_SOURCE_COUNT,
  DEFAULT_CV_DESTINATION,
} from "./CvDestination.js";
import { zoneWithHysteresis, patternIndexFor, readStepFor } from "./LengthCv.js";
import type { PatternBank } from "./PatternBank.js";

import {
  Pattern,
  ratchetFitsStep,
  ratchetTriggers,
  ratchetSkipsStepOnset,
  ratchetIsPause,
  ratchetStepTicks,
  RATCHET_NONE,
} from "./Pattern.js";

/** Separation de mesure : une barre tous les N steps. GRAPHIQUE uniquement. */
export const BAR_NONE = 0;
export const DEFAULT_BAR_LENGTH = 4;
/** Seules les valeurs qui divisent une ligne de 12 sans reste. */
export const BAR_LENGTHS: readonly number[] = [BAR_NONE, 2, 3, 4, 6];

/** Ticks par noire de l'horloge interne libGravity (resolution de reference). */
export const PPQN = 96;

/** 1/16 de note a 96 PPQN = 96 / 4. Valeur provisoire de ticksPerStep. */
export const TICKS_PER_SIXTEENTH = PPQN / 4; // 24

/** Bornes de longueur, alignees sur le domaine Pattern. */
export const MIN_LENGTH = 1;
export const MAX_LENGTH = 36;
export const DEFAULT_LENGTH = 16;

/** ADR 0009 : plafond d'une longueur venue du stockage, la capacite du Pattern. */
export const MAX_STORED_LENGTH = Pattern.DEFAULT_TOTAL_STEPS;

/** masterPhase est un uint32 : il boucle a 2^32 ticks. */
const PHASE_MODULO = 0x1_0000_0000;

export const CHANNEL_COUNT = 6;

/** Nombre de templates selectionnables par channel (voir PatternBank). */
export const PATTERN_COUNT = 16;


/** Modes de channel du firmware d'origine (PRD 4.2). */
export enum ChannelMode {
  CLOCK = 0,
  RANDOM = 1,
  SEQ = 2,
}

export const CHANNEL_MODE_COUNT = 3;

export const MAX_SWING = 49;

/** Defaut d'usine de l'original : les six channels sont en CLOCK. */
export const DEFAULT_CHANNEL_MODE = ChannelMode.CLOCK;

export const MAX_OFFSET = 255;

/**
 * Tick, dans le step, ou part le sous-declenchement k (k dans 1..triggers-1).
 * La division est ENTIERE et explicite : le C++ la fait sur des entiers, et un
 * flottant ici placerait les declenchements ailleurs.
 */
export function subOnsetTick(stepTicks: number, triggers: number, k: number): number {
  if (triggers <= 1) return stepTicks;
  return Math.floor((stepTicks * k) / triggers);
}

export function swingTick(ticksPerStep: number, swing: number): number {
  return Math.floor((ticksPerStep * swing * 656) / 65536);
}

/** Chance de SAUT d'un step en dixiemes : 0 jamais, 10 toujours. */
export const MAX_SKIP_CHANCE = 10;
export const MAX_SKIP_CHANCE_SETTING = 9;

interface ChannelState {
  selectedPattern: number; // index 0..15 dans la banque partagee
  baseLength: number;
  effectiveLength: number;
  subdiv: number; // valeur SUBDIV (libGravity) ; determine ticksPerStep
  ticksPerStep: number;
  barLength: number; // separation de mesure (graphique), en steps
  mode: ChannelMode;
  offset: number;
  skipChance: number;
  swing: number;
  swung: boolean;
  /** Timing du step COURANT, recalcule a chaque frontiere (pas de division en boucle). */
  stepTicks: number; // ticksPerStep x span
  triggers: number; // declenchements dans ce step
  subOnset: number; // sous-declenchements deja emis
  localStep: number; // position locale, dans [0, effectiveLength)
  acc: number; // ticks accumules dans le step courant, dans [0, ticksPerStep)
  /** Cadence choisie mais pas encore jouee, en ticksPerStep. 0 = aucune. */
  pendingTicks: number;
  stepped: boolean; // a franchi une frontiere de step lors du dernier advance()
  armed: boolean;
  offbeat: boolean;
  cvTarget: number[]; // destination de CV1 et CV2, persistee
  cvZone: number[]; // zone d'hysteresis courante, jamais persistee
}

function stepEntryHasOnset(c: ChannelState): boolean {
  if (c.mode === ChannelMode.CLOCK) return c.offset === 0;
  return !c.offbeat;
}

export class SequencerEngine {
  private phase = 0; // masterPhase, en ticks (uint32)
  private cvInput: number[] = new Array<number>(CV_SOURCE_COUNT).fill(0);
  private beatTick = 0; // ticks depuis la derniere noire, dans [0, PPQN)
  private running = false;
  private readonly onsets: number[];
  private readonly channels: ChannelState[];
  private bank: PatternBank | null = null;

  constructor(channelCount: number = CHANNEL_COUNT) {
    this.channels = Array.from({ length: channelCount }, () => ({
      selectedPattern: 0,
      baseLength: DEFAULT_LENGTH,
      effectiveLength: DEFAULT_LENGTH,
      subdiv: DEFAULT_SUBDIV,
      ticksPerStep: subdivToTicks(DEFAULT_SUBDIV),
      barLength: DEFAULT_BAR_LENGTH,
      mode: DEFAULT_CHANNEL_MODE,
      offset: 0,
      skipChance: 0,
      swing: 0,
      swung: false,
      stepTicks: subdivToTicks(DEFAULT_SUBDIV),
      triggers: 1,
      subOnset: 0,
      localStep: 0,
      acc: 0,
      pendingTicks: 0,
      stepped: false,
      armed: false,
      offbeat: false,
      cvTarget: [DEFAULT_CV_DESTINATION, DEFAULT_CV_DESTINATION],
      cvZone: [0, 0],
    }));
    this.onsets = new Array<number>(this.channels.length).fill(0);
    for (let ch = 0; ch < this.channels.length; ++ch) this.refreshStepTiming(ch);
  }

  /**
   * Recalcule la duree et le nombre de declenchements du step courant a partir
   * de son code de ratchet. Appele a chaque frontiere de step et sur tout
   * changement de cadence : le chemin chaud ne fait donc aucune division.
   */
  private refreshStepTiming(ch: number, resetSubOnset = true): void {
    const c = this.channels[ch];
    if (!c) return;

    let code = RATCHET_NONE;
    if (c.mode === ChannelMode.SEQ) {
      const pattern = this.patternForChannel(ch);
      if (pattern) code = pattern.getRatchet(this.currentReadStep(ch));
    }

    let triggers = ratchetTriggers(code);
    c.stepTicks = ratchetStepTicks(code, c.ticksPerStep);

    if (!ratchetFitsStep(code, c.ticksPerStep)) triggers = 1;

    c.swung = c.mode === ChannelMode.SEQ && code === RATCHET_NONE && (c.localStep & 1) !== 0 && c.swing !== 0;
    if (c.swung) triggers = 2;
    c.triggers = triggers;
    c.offbeat = c.swung || (ratchetSkipsStepOnset(code) && (triggers > 1 || ratchetIsPause(code)));
    if (resetSubOnset) {
      c.subOnset = 0;
    } else if (c.subOnset >= c.triggers) {
      // Conserve les declenchements deja emis dans ce step : une edition ne
      // doit pas les refaire jouer.
      c.subOnset = c.triggers - 1;
    }
  }

  /**
   * Relit le ratchet du step courant apres une modification du CONTENU du
   * pattern. Sans cela l'edition ne serait prise en compte qu'au passage
   * suivant sur ce step.
   */
  refreshTiming(channel?: number): void {
    if (channel === undefined) {
      for (let ch = 0; ch < this.channels.length; ++ch) this.refreshStepTiming(ch, false);
      return;
    }
    if (this.channel(channel)) this.refreshStepTiming(channel, false);
  }

  setPatternBank(bank: PatternBank | null): void {
    this.bank = bank;
  }

  patternBank(): PatternBank | null {
    return this.bank;
  }

  patternForChannel(channel: number): Pattern | null {
    const c = this.channel(channel);
    if (!c || this.bank === null) return null;
    return this.bank.getPattern(this.patternCvIndex(channel));
  }

  /**
   * Duree en ticks du step COURANT du channel (ticksPerStep, ou son tiers dans
   * un groupe ternaire). 0 si le channel est invalide.
   */
  currentStepTicks(channel: number): number {
    return this.channel(channel)?.stepTicks ?? 0;
  }

  /** Nombre de declenchements emis par le step courant. */
  currentStepTriggers(channel: number): number {
    const c = this.channel(channel);
    if (!c) return 0;
    return c.triggers - (c.offbeat ? 1 : 0);
  }

  /** Declenchements emis lors du DERNIER advance() (1 par step, N si ratchet). */
  onsetCount(channel: number): number {
    return Number.isInteger(channel) ? (this.onsets[channel] ?? 0) : 0;
  }

  /** Separation de mesure du channel (en steps), ou -1 si invalide. */
  getBarLength(channel: number): number {
    return this.channel(channel)?.barLength ?? -1;
  }

  /** Definit la separation de mesure (graphique). Rejette hors de BAR_LENGTHS. */
  setBarLength(channel: number, steps: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!BAR_LENGTHS.includes(steps)) return false;
    c.barLength = steps;
    return true;
  }

  // --- Transport ---------------------------------------------------------

  get masterPhase(): number {
    return this.phase;
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Demarre la progression (running = true). Ne touche pas a la phase. */
  start(): void {
    this.running = true;
  }

  /** Arrete la progression sans reset : phase et positions locales conservees. */
  stop(): void {
    this.running = false;
  }

  /**
   * Valeur de `acc` a poser AVANT que `advance()` n'y ajoute `ticks`, pour que
   * le channel retombe sur la grille du maitre a l'issue de ce passage.
   */
  private alignedAcc(stepTicks: number, ticks: number): number {
    const target = this.beatTick % stepTicks;
    const back = ticks % stepTicks;
    return (target + stepTicks - back) % stepTicks;
  }

  /** Reset global : masterPhase a 0 et realignement de tous les channels. */
  reset(): void {
    this.phase = 0;
    this.beatTick = 0;
    for (let ch = 0; ch < this.channels.length; ++ch) {
      const c = this.channels[ch]!;
      c.localStep = 0;
      c.acc = 0;
      c.armed = true;
      if (c.pendingTicks > 0) {
        const ticksPerStep = c.pendingTicks;
        c.pendingTicks = 0;
        this.applyTicks(ch, c, ticksPerStep);
      }
      this.refreshStepTiming(ch);
    }
  }

  /**
   * Avance la phase maitre de `ticks` (defaut 1) et fait progresser la phase
   * locale de chaque channel. No-op si le moteur est arrete.
   */
  advance(ticks = 1): void {
    for (const c of this.channels) c.stepped = false; // report only THIS advance
    this.onsets.fill(0);
    if (!this.running) return;
    if (!Number.isInteger(ticks) || ticks <= 0) return;

    this.phase = (this.phase + ticks) % PHASE_MODULO;
    let beat = this.beatTick + ticks;
    const beatCrossed = beat >= PPQN;
    while (beat >= PPQN) beat -= PPQN;
    this.beatTick = beat;

    for (let ch = 0; ch < this.channels.length; ++ch) {
      const c = this.channels[ch]!;
      if (c.armed) {
        c.armed = false;
        if (stepEntryHasOnset(c)) {
          this.onsets[ch] = (this.onsets[ch] ?? 0) + 1;
        }
      }
      if (beatCrossed && c.pendingTicks > 0) {
        const ticksPerStep = c.pendingTicks;
        c.pendingTicks = 0;
        this.applyTicks(ch, c, ticksPerStep);
        c.acc = this.alignedAcc(c.stepTicks, ticks);
      }
      c.acc += ticks;

      for (;;) {
        if (c.mode === ChannelMode.CLOCK) {
          if (c.subOnset === 0 && c.offset > 0 && c.acc >= c.offset) {
            c.subOnset = 1;
            this.onsets[ch] = (this.onsets[ch] ?? 0) + 1;
            continue;
          }
        } else if (
          c.subOnset + 1 < c.triggers &&
          c.acc >= (c.swung ? swingTick(c.ticksPerStep, c.swing) : subOnsetTick(c.stepTicks, c.triggers, c.subOnset + 1))
        ) {
          c.subOnset += 1;
          this.onsets[ch] = (this.onsets[ch] ?? 0) + 1;
          continue;
        }
        if (c.stepTicks > 0 && c.acc >= c.stepTicks) {
          c.acc -= c.stepTicks;
          c.localStep = (c.localStep + 1) % c.effectiveLength;
          c.stepped = true;
          this.applyCvAtStepBoundary(ch);
          this.refreshStepTiming(ch); // nouveau step -> nouvelle duree
          if (stepEntryHasOnset(c)) {
            this.onsets[ch] = (this.onsets[ch] ?? 0) + 1;
          }
          continue;
        }
        break;
      }
    }
  }

  // --- Etat par channel --------------------------------------------------

  channelCount(): number {
    return this.channels.length;
  }

  private channel(index: number): ChannelState | undefined {
    return Number.isInteger(index) ? this.channels[index] : undefined;
  }

  /** Index du pattern partage joue par ce channel (0..15), ou -1 si invalide. */
  getSelectedPattern(channel: number): number {
    return this.channel(channel)?.selectedPattern ?? -1;
  }

  /** Choisit le pattern partage joue par ce channel. Rejette si invalide. */
  setSelectedPattern(channel: number, index: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(index) || index < 0 || index >= PATTERN_COUNT) return false;
    c.selectedPattern = index;
    this.refreshStepTiming(channel);
    return true;
  }

  getEffectiveLength(channel: number): number {
    return this.channel(channel)?.effectiveLength ?? 0;
  }

  /**
   * Definit baseLength par l'entree MANUELLE (1..24). Rejette sans mutation
   * si invalide. Phase locale LISSEE : localStep est conserve, et n'est replie
   * sur la nouvelle longueur que s'il tombe hors bornes (pas de saut sinon).
   */
  setBaseLength(channel: number, length: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
      return false;
    }
    c.baseLength = length;
    this.refreshEffectiveLength(channel);
    return true;
  }

  /**
   * Definit baseLength depuis le STOCKAGE (1..36). ADR 0009 : une longueur
   * venue d'un modele peut depasser le plafond d'interface ; seule
   * effectiveLength est ecretee.
   */
  setBaseLengthFromStorage(channel: number, length: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_STORED_LENGTH) {
      return false;
    }
    c.baseLength = length;
    this.refreshEffectiveLength(channel);
    return true;
  }

  getBaseLength(channel: number): number {
    return this.channel(channel)?.baseLength ?? 0;
  }

  /**
   * ADR 0002 : le domaine recoit une valeur DEJA calibree, en unites
   * AnalogInput::Read(). Elle est poussee par l'appelant et conservee entre
   * deux frontieres de step.
   */
  setCvInput(source: number, value: number): boolean {
    if (!Number.isInteger(source) || source < 0 || source >= CV_SOURCE_COUNT) return false;
    this.cvInput[source] = value;
    return true;
  }

  getCvInput(source: number): number {
    return source >= 0 && source < CV_SOURCE_COUNT ? this.cvInput[source]! : 0;
  }

  /** Un changement de destination remet a zero la zone de cette source. */
  setCvDestination(channel: number, source: number, destination: number): boolean {
    const c = this.channel(channel);
    if (!c || !Number.isInteger(source) || source < 0 || source >= CV_SOURCE_COUNT) return false;
    if (!Number.isInteger(destination) || destination < 0
        || destination >= CV_DESTINATION_COUNT) return false;
    if (c.cvTarget[source] === destination) return true;
    c.cvTarget[source] = destination;
    c.cvZone[source] = 0;
    return true;
  }

  getCvDestination(channel: number, source: number): number {
    const c = this.channel(channel);
    if (!c || source < 0 || source >= CV_SOURCE_COUNT) return CvDestination.NONE;
    return c.cvTarget[source]!;
  }

  isRoutedTo(channel: number, destination: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    for (let source = 0; source < CV_SOURCE_COUNT; ++source) {
      if (c.cvTarget[source] === destination) return true;
    }
    return false;
  }

  private cvZoneSum(channel: number, destination: number): number {
    const c = this.channel(channel);
    if (!c) return 0;
    let sum = 0;
    for (let source = 0; source < CV_SOURCE_COUNT; ++source) {
      if (c.cvTarget[source] === destination) sum += c.cvZone[source]!;
    }
    return sum;
  }

  /** Somme des zones des sources routees vers LENGTH, dans [-30, +30]. */
  lengthCvOffset(channel: number): number {
    const c = this.channel(channel);
    if (!c) return 0;
    return this.cvZoneSum(channel, CvDestination.LENGTH);
  }

  /**
   * Index de pattern que le CV designe, clamp(base + somme, 0, 15). PRD 10.2.
   * C'est une DERIVATION : aucun etat ne la porte. -1 si le canal est invalide.
   */
  stepCvOffset(channel: number): number {
    const c = this.channel(channel);
    if (!c) return 0;
    return this.cvZoneSum(channel, CvDestination.STEP);
  }

  patternCvIndex(channel: number): number {
    const c = this.channel(channel);
    if (!c) return -1;
    return patternIndexFor(c.selectedPattern, this.cvZoneSum(channel, CvDestination.PATTERN));
  }

  /** Consomme les valeurs CV poussees, a la frontiere de step, en MODE_SEQ seul. */
  applyCvResetEvents(sourceMask: number): void {
    if (!Number.isInteger(sourceMask)) return;
    const mask = sourceMask & ((1 << CV_SOURCE_COUNT) - 1);
    if (mask === 0) return;
    for (let ch = 0; ch < this.channels.length; ++ch) {
      const c = this.channels[ch]!;
      if (c.mode !== ChannelMode.SEQ && c.mode !== ChannelMode.CLOCK) continue;
      let routed = false;
      for (let source = 0; source < CV_SOURCE_COUNT; ++source) {
        if ((mask & (1 << source)) !== 0 && c.cvTarget[source] === CvDestination.RESET) {
          routed = true;
        }
      }
      if (!routed) continue;
      c.localStep = 0;
      c.acc = 0;
      this.refreshStepTiming(ch);
      c.armed = true;
    }
  }

  private applyCvAtStepBoundary(channel: number): void {
    const c = this.channel(channel);
    if (!c) return;
    if (c.mode !== ChannelMode.SEQ) {
      this.refreshEffectiveLength(channel);
      return;
    }
    for (let source = 0; source < CV_SOURCE_COUNT; ++source) {
      const target = c.cvTarget[source];
      if (target !== CvDestination.LENGTH && target !== CvDestination.PATTERN
          && target !== CvDestination.STEP) continue;
      c.cvZone[source] = zoneWithHysteresis(this.cvInput[source]!, c.cvZone[source]!);
    }
    this.refreshEffectiveLength(channel);
  }

  /** ADR 0009 : l'unique ecrivain de effectiveLength. */
  private refreshEffectiveLength(channel: number): void {
    const c = this.channel(channel);
    if (!c) return;
    let wanted = c.baseLength + this.lengthCvOffset(channel);
    if (wanted < MIN_LENGTH) wanted = MIN_LENGTH;
    if (wanted > MAX_LENGTH) wanted = MAX_LENGTH;
    c.effectiveLength = wanted;
    if (c.localStep >= c.effectiveLength) {
      c.localStep %= c.effectiveLength;
      this.refreshStepTiming(channel);
    }
  }

  getTicksPerStep(channel: number): number {
    return this.channel(channel)?.ticksPerStep ?? 0;
  }

  /** Definit ticksPerStep (> 0). Rejette sans mutation si invalide. */
  setTicksPerStep(channel: number, ticks: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(ticks) || ticks < 1) return false;
    this.scheduleTicks(channel, c, ticks);
    return true;
  }

  private onBeat(): boolean {
    return this.beatTick === 0;
  }

  private scheduleTicks(channel: number, c: ChannelState, ticks: number): void {
    if (!this.running || this.onBeat()) {
      c.pendingTicks = 0;
      this.applyTicks(channel, c, ticks);
      return;
    }
    c.pendingTicks = ticks;
  }

  private applyTicks(channel: number, c: ChannelState, ticks: number): void {
    c.ticksPerStep = ticks;
    this.refreshStepTiming(channel);
    this.clampOffset(c);
    if (c.acc >= c.stepTicks) c.acc %= c.stepTicks;
  }

  // --- Modes, offset, chance de saut (PRD 4.2) ---------------------------

  private clampOffset(c: ChannelState): void {
    const limit = c.ticksPerStep - 1;
    if (c.offset > limit) c.offset = limit;
  }

  getChannelMode(channel: number): ChannelMode {
    return this.channel(channel)?.mode ?? DEFAULT_CHANNEL_MODE;
  }

  setChannelMode(channel: number, mode: ChannelMode): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(mode) || mode < 0 || mode >= CHANNEL_MODE_COUNT) return false;
    if (c.mode === mode) return true;
    c.mode = mode;
    for (let source = 0; source < CV_SOURCE_COUNT; ++source) {
      c.cvZone[source] = 0;
    }
    this.refreshStepTiming(channel);
    if (c.acc >= c.stepTicks) c.acc %= c.stepTicks;
    this.refreshEffectiveLength(channel);
    return true;
  }

  getOffset(channel: number): number {
    return this.channel(channel)?.offset ?? 0;
  }

  setOffset(channel: number, offset: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(offset) || offset < 0) return false;
    c.offset = Math.min(offset, MAX_OFFSET);
    this.clampOffset(c);
    return true;
  }

  getSwing(channel: number): number {
    return this.channel(channel)?.swing ?? 0;
  }

  setSwing(channel: number, percent: number): void {
    const c = this.channel(channel);
    if (c) c.swing = percent > MAX_SWING ? MAX_SWING : percent;
  }

  modeByte(channel: number): number {
    const c = this.channel(channel);
    return c ? c.mode | (c.swing << 2) : 0;
  }

  setModeByte(channel: number, value: number): void {
    const c = this.channel(channel);
    if (!c) return;
    if ((value & 3) < CHANNEL_MODE_COUNT && value >> 2 <= MAX_SWING) {
      c.mode = (value & 3) as ChannelMode;
      c.swing = value >> 2;
    }
  }

  getSkipChance(channel: number): number {
    return this.channel(channel)?.skipChance ?? 0;
  }

  setSkipChance(channel: number, tenths: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    if (!Number.isInteger(tenths) || tenths < 0 || tenths > MAX_SKIP_CHANCE) return false;
    c.skipChance = tenths;
    return true;
  }

  // --- Derivation --------------------------------------------------------

  /** Valeur SUBDIV du channel (libGravity), ou 0 si invalide. */
  getSubdiv(channel: number): number {
    return this.channel(channel)?.subdiv ?? 0;
  }

  /**
   * Definit la SUBDIV du channel : met a jour subdiv ET ticksPerStep via la
   * table officielle. Rejette (sans mutation) une SUBDIV invalide.
   */
  setSubdiv(channel: number, subdiv: number): boolean {
    const c = this.channel(channel);
    if (!c) return false;
    const ticks = subdivToTicks(subdiv);
    if (ticks < 1) return false;
    c.subdiv = subdiv;
    this.scheduleTicks(channel, c, ticks);
    return true;
  }

  /** Position logique du channel (localStep), dans [0, effectiveLength). -1 si invalide. */
  effectiveStep(channel: number): number {
    return this.channel(channel)?.localStep ?? -1;
  }

  currentReadStep(channel: number): number {
    const c = this.channel(channel);
    if (!c) return -1;
    return readStepFor(c.localStep, this.cvZoneSum(channel, CvDestination.STEP), c.effectiveLength);
  }

  /**
   * Vrai si le channel a franchi au moins une frontiere de step lors du DERNIER
   * advance() (onset). Sert a emettre les triggers. Remis a zero au debut de
   * chaque advance().
   */
  hasStepped(channel: number): boolean {
    return this.channel(channel)?.stepped ?? false;
  }
}

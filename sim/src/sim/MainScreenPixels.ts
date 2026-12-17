/**
 * MainScreenPixels — le rendu de l ecran principal, PIXEL PAR PIXEL, miroir de
 * `drawMainScreen` de `include/flexseq/MainScreen.h`.
 *
 * Ce module est PUR : il rend un ensemble de pixels allumes, pas un canvas. Il
 * existe pour une seule raison, et c est la ligne 89 de `docs/open-risks.md` :
 * tant que la vue TypeScript dessinait sa propre disposition, rien ne pouvait
 * la confronter au panneau. Ici la comparaison est un nombre.
 *
 * La geometrie vient de `MainScreenDisplay`, dont les valeurs sont gardees par
 * `test/vectors/screen_geometry_vectors.tsv` (ADR 0012).
 *
 * Convention verticale de u8g2, ADR 0012 : l encre d un glyphe de hauteur `h`
 * dessine a la ligne de base `b` occupe les rangees `b - h - yoff` a
 * `b - 1 - yoff`. La rangee `b` reste vide.
 */
import { OLED_H, OLED_W } from "./OledDisplay.js";
import {
  LINE_0_BASELINE_Y,
  LINE_LABEL_X,
  LINE_SPACING_Y,
  LINE_VALUE_X,
  MAIN_CENTRE_X,
  MAIN_LABEL_BASELINE_Y,
  MAIN_VALUE_BASELINE_Y,
  RULE_W,
  RULE_X,
  RULE_Y,
  TAB_BASELINE_Y,
  TAB_BOX_H,
  TAB_BOX_Y,
  TAB_CLOCK,
  TAB_COUNT,
  TAB_FIRST_CHANNEL,
  TAB_GLYPH_H,
  TAB_GLYPH_TOP_Y,
  TAB_WIDE_GLYPH_W,
  VELVETSCREEN_CLOCK,
  VELVETSCREEN_PLAY,
  VELVETSCREEN_STOP,
  CLOCK_SOURCE_INTERNAL,
  TRANSPORT_PLAY_X,
  TRANSPORT_STOP_X,
  TAB_LAST_CHANNEL,
  TAB_SETTINGS,
  TAB_SLOT_W,
  tabCentreX,
  tabSlotX,
  patternName,
  subdivLabel,
  SETTINGS_LINE_COUNT,
  SETTINGS_LABEL_X,
  SETTINGS_LINE_0_BASELINE_Y,
  SETTINGS_LINE_SPACING_Y,
  DONE_BOX_X,
  DONE_BOX_Y,
  DONE_BOX_W,
  DONE_BOX_H,
  DONE_SHADOW,
  DONE_BASELINE_Y,
} from "./MainScreenDisplay.js";
import { MainParameter, type MainScreenModel } from "../domain/MainScreenModel.js";
import { ChannelMode } from "../domain/SequencerEngine.js";
import { CvDestination } from "../domain/CvDestination.js";
import { ClockMode, clockModeOf, ppqnAtIndex, ppqnIndexOf } from "../domain/ClockSource.js";
import { STK_L, VELVETSCREEN, glyphFor, textWidth, type Font } from "./oledFont.js";

export const LBL_MODE = "MODE:";
export const LBL_BPM = "BPM";
export const LBL_PPQN = "PPQN:";
export const LBL_OFFSET = "OFFSET:";
export const LBL_SUBDIV_FIELD = "SUBDIV:";
export const LBL_MOD = "MOD:";
export const LBL_SWING = "SWING:";
export const LBL_EDIT = "EDIT";
export const LBL_CONFIG = "CONFIG";
export const LBL_OFF = "OFF";
export const LBL_SUBDIVISION = "SUBDIVISION";
export const LBL_SKIP_CHANCE = "SKIP CHANCE";
export const LBL_LENGTH = "LENGTH:";
export const LBL_PATTERN = "PATTERN";

const VELVETSCREEN_HEIGHT = 5;
const STK_L_HEIGHT = 23;

class Ink {
  private readonly on = new Set<number>();
  private colour = 1;

  setDrawColor(c: number): void {
    this.colour = c;
  }

  private plot(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= OLED_W || y >= OLED_H) return;
    const key = y * OLED_W + x;
    if (this.colour === 1) this.on.add(key);
    else this.on.delete(key);
  }

  drawHLine(x: number, y: number, len: number): void {
    for (let i = 0; i < len; ++i) this.plot(x + i, y);
  }

  drawVLine(x: number, y: number, len: number): void {
    for (let i = 0; i < len; ++i) this.plot(x, y + i);
  }

  drawBox(x: number, y: number, w: number, h: number): void {
    for (let r = 0; r < h; ++r) this.drawHLine(x, y + r, w);
  }

  drawFrame(x: number, y: number, w: number, h: number): void {
    this.drawHLine(x, y, w);
    this.drawHLine(x, y + h - 1, w);
    this.drawVLine(x, y, h);
    this.drawVLine(x + w - 1, y, h);
  }

  drawStr(x: number, baseline: number, text: string, font: Font): number {
    let cx = x;
    for (const ch of text) {
      const g = glyphFor(ch, font);
      if (!g) continue;
      const top = baseline - g.h - g.yoff;
      for (let r = 0; r < g.h; ++r) {
        const row = g.rows[r] ?? "";
        for (let c = 0; c < g.w; ++c) {
          if (row[c] === "1") this.plot(cx + c + g.xoff, top + r);
        }
      }
      cx += g.advance;
    }
    return cx - x;
  }

  pixels(): Set<string> {
    const out = new Set<string>();
    for (const key of this.on) {
      out.add(`${key % OLED_W},${Math.floor(key / OLED_W)}`);
    }
    return out;
  }

  count(): number {
    return this.on.size;
  }

  rowCounts(): number[] {
    const rows = new Array<number>(OLED_H).fill(0);
    for (const key of this.on) rows[Math.floor(key / OLED_W)]! += 1;
    return rows;
  }
}

function writeUnsigned(value: number): string {
  return String(value);
}

function skipText(skipChance: number): string {
  return `${skipChance}0%`;
}

export function clockModeText(source: number): string {
  switch (clockModeOf(source)) {
    case ClockMode.INT:
      return "INT";
    case ClockMode.EXT:
      return "EXT";
    default:
      return "MIDI";
  }
}

export function mainValueOf(model: MainScreenModel): string {
  if (model.tab === TAB_CLOCK) {
    return clockModeOf(model.clockSource) === ClockMode.INT
      ? writeUnsigned(model.tempo)
      : clockModeText(model.clockSource);
  }
  if (model.configPage || model.mainParameter === MainParameter.Pattern) {
    return patternName(model.patternIndex);
  }
  if (model.mainParameter === MainParameter.None) return "";
  if (model.mainParameter === MainParameter.SkipChance) return skipText(model.skipChance);
  return subdivLabel(model.subdiv);
}

// PRD 5.0 amendement 1ter : la grande valeur ne nomme plus d action. Elle porte
// la QUESTION tant qu un chargement destructeur attend sa reponse, et le numero
// sous elle ne bouge pas pendant ce temps.
//
// La question se lit sur la barre d onglets comme dans l onglet : c est la ou le
// geste vit, et la lier au curseur la rendrait invisible la ou elle est posee.
export function isChannelTab(model: MainScreenModel): boolean {
  return model.tab >= TAB_FIRST_CHANNEL && model.tab <= TAB_LAST_CHANNEL;
}

// PRD 5.0 amendement 1quater. Les trois lignes de l original suivent donc d un
// rang, et le numero d une ligne N EST PLUS l index du curseur.
export function usesLegacyLayout(model: MainScreenModel): boolean {
  return isChannelTab(model) || model.tab === TAB_CLOCK;
}

export function bigValueTakesCursor(model: MainScreenModel): boolean {
  if (model.tab === TAB_CLOCK) return clockModeOf(model.clockSource) === ClockMode.INT;
  return isChannelTab(model) && !model.configPage && model.mode === ChannelMode.SEQ;
}

export function cursorOfLine(model: MainScreenModel, line: number): number {
  return line + (bigValueTakesCursor(model) ? 1 : 0);
}

// Le champ de la grande valeur est OUVERT : le nom du template s encadre.
export function patternFieldIsOpen(model: MainScreenModel): boolean {
  return bigValueTakesCursor(model) && model.insideTab && model.fieldOpen
    && model.cursor === 0;
}

export function mainLabelOf(model: MainScreenModel): string | null {
  if (model.tab === TAB_CLOCK) {
    return clockModeOf(model.clockSource) === ClockMode.INT ? LBL_BPM : null;
  }
  if (model.configPage || model.mainParameter === MainParameter.Pattern) {
    return LBL_PATTERN;
  }
  return model.mainParameter === MainParameter.SkipChance ? LBL_SKIP_CHANCE : LBL_SUBDIVISION;
}

function modeText(mode: ChannelMode): string {
  if (mode === ChannelMode.CLOCK) return "CLOCK";
  if (mode === ChannelMode.RANDOM) return "RAND";
  return "SEQ";
}

export function configLine(model: MainScreenModel, index: number): [string, string] {
  if (index === 0) return [LBL_LENGTH, String(model.length)];
  if (index === 1) return [LBL_SUBDIV_FIELD, subdivLabel(model.subdiv)];
  if (index === 3) return [LBL_SWING, `${model.swing}%`];
  return [LBL_MOD, modText(model)];
}

// Le nommage est TOTAL : il accepte les vingt-cinq combinaisons que le format
// peut porter, dont les quatre que le cycle de MOD ne produit pas. L'ecran ne
// peut donc jamais tomber sur un routage qu'il ne sait pas nommer.
export function modLetter(destination: number): string {
  switch (destination) {
    case CvDestination.PATTERN: return "P";
    case CvDestination.LENGTH: return "L";
    case CvDestination.RESET: return "R";
    case CvDestination.STEP: return "S";
    default: return "-";
  }
}

export function modText(model: MainScreenModel): string {
  if (model.cv1Target === CvDestination.NONE && model.cv2Target === CvDestination.NONE) {
    return LBL_OFF;
  }
  return `${modLetter(model.cv1Target)}/${modLetter(model.cv2Target)}`;
}

// La grande valeur prend la PREMIERE position du curseur sur un canal en SEQ —
// PRD 5.0 amendement 1bis. Les trois lignes de l original suivent donc d un
export function clockLine(model: MainScreenModel, index: number): [string, string] | null {
  if (index === 0) return [LBL_MODE, clockModeText(model.clockSource)];
  if (index === 1 && clockModeOf(model.clockSource) === ClockMode.EXT) {
    return [LBL_PPQN, writeUnsigned(ppqnAtIndex(ppqnIndexOf(model.clockSource)))];
  }
  return null;
}

export function legacyLine(model: MainScreenModel, index: number): [string, string] | null {
  if (model.tab === TAB_CLOCK) return clockLine(model, index);
  if (model.configPage) return configLine(model, index);
  if (index === 0) return [LBL_MODE, modeText(model.mode)];
  if (model.mode === ChannelMode.SEQ) {
    return [index === 1 ? LBL_EDIT : LBL_CONFIG, ""];
  }
  if (index === 1) {
    if (model.mode === ChannelMode.CLOCK) {
      return [LBL_OFFSET, `${writeUnsigned(model.offset)}/${writeUnsigned(model.stepTicks)}`];
    }
    return [LBL_SUBDIV_FIELD, subdivLabel(model.subdiv)];
  }
  return [LBL_MOD, modText(model)];
}

function drawSettingsGlyph(ink: Ink, cx: number, topY: number): void {
  const x = cx - Math.floor(TAB_WIDE_GLYPH_W / 2);
  ink.drawHLine(x, topY + 1, TAB_WIDE_GLYPH_W);
  ink.drawHLine(x, topY + 3, TAB_WIDE_GLYPH_W);
  ink.drawHLine(cx, topY, 1);
  ink.drawHLine(x + 1, topY + TAB_GLYPH_H - 1, 1);
}

function drawLegacyChannel(ink: Ink, model: MainScreenModel): void {
  const value = mainValueOf(model);
  if (value !== "") {
    const w = textWidth(value, STK_L);
    const vx = MAIN_CENTRE_X - Math.floor(w / 2);
    ink.drawStr(vx, MAIN_VALUE_BASELINE_Y, value, STK_L);
    // PRD 5.0 amendement 1quater : le champ ouvert ENCADRE le nom.
    if (patternFieldIsOpen(model)) {
      const top = MAIN_VALUE_BASELINE_Y - (STK_L_HEIGHT - 1);
      ink.drawFrame(vx - 2, top - 2, w + 4, STK_L_HEIGHT + 4);
    }
  }

  const mainLabel = mainLabelOf(model);
  if (mainLabel !== null) {
    const lw = textWidth(mainLabel, VELVETSCREEN);
    const labelX = MAIN_CENTRE_X - Math.floor(lw / 2);
    // Le curseur sur la grande valeur : l etiquette s inverse.
    if (bigValueTakesCursor(model) && model.insideTab && model.cursor === 0
        && !model.fieldOpen) {
      ink.drawBox(labelX - 1, MAIN_LABEL_BASELINE_Y - VELVETSCREEN_HEIGHT - 1,
                  lw + 2, VELVETSCREEN_HEIGHT + 2);
      ink.setDrawColor(0);
      ink.drawStr(labelX, MAIN_LABEL_BASELINE_Y, mainLabel, VELVETSCREEN);
      ink.setDrawColor(1);
    } else {
      ink.drawStr(labelX, MAIN_LABEL_BASELINE_Y, mainLabel, VELVETSCREEN);
    }
  }

  for (let line = 0; line < (model.configPage ? 4 : 3); ++line) {
    const base = LINE_0_BASELINE_Y + line * LINE_SPACING_Y;
    const entry = legacyLine(model, line);
    if (entry === null) continue;
    const [text, lineValue] = entry;
    const onCursor = model.insideTab && model.cursor === cursorOfLine(model, line);
    const labelW = textWidth(text, VELVETSCREEN);
    if (onCursor && !model.fieldOpen) {
      ink.drawBox(
        LINE_LABEL_X - 1,
        base - VELVETSCREEN_HEIGHT - 1,
        labelW + 2,
        VELVETSCREEN_HEIGHT + 2,
      );
      ink.setDrawColor(0);
      ink.drawStr(LINE_LABEL_X, base, text, VELVETSCREEN);
      ink.setDrawColor(1);
    } else {
      ink.drawStr(LINE_LABEL_X, base, text, VELVETSCREEN);
    }
    if (lineValue !== "") {
      if (onCursor && model.fieldOpen) {
        const w = textWidth(lineValue, VELVETSCREEN);
        ink.drawFrame(
          LINE_VALUE_X - 2,
          base - VELVETSCREEN_HEIGHT - 2,
          w + 4,
          VELVETSCREEN_HEIGHT + 4,
        );
      }
      ink.drawStr(LINE_VALUE_X, base, lineValue, VELVETSCREEN);
    }
  }
}

export const SETTINGS_LABELS = [
  "CALIBRATE CV INS",
  "ROTATE SCREEN",
  "REVERSE ENCODER",
  "FACTORY RESET",
] as const;
export const LBL_SURE_NO = "SURE: NO";
export const LBL_SURE_YES = "SURE: YES";
export const LBL_DONE = "DONE";

export function settingsLabel(model: MainScreenModel, line: number): string {
  if (line < 3) return SETTINGS_LABELS[line]!;
  if (model.insideTab && model.fieldOpen && model.cursor === line) {
    return model.confirmYes ? LBL_SURE_YES : LBL_SURE_NO;
  }
  return SETTINGS_LABELS[3];
}

function drawSettingsPage(ink: Ink, model: MainScreenModel): void {
  if (model.settingsDone) {
    ink.drawFrame(DONE_BOX_X, DONE_BOX_Y, DONE_BOX_W, DONE_BOX_H);
    ink.drawBox(DONE_BOX_X + DONE_SHADOW, DONE_BOX_Y + DONE_BOX_H, DONE_BOX_W, DONE_SHADOW);
    ink.drawBox(DONE_BOX_X + DONE_BOX_W, DONE_BOX_Y + DONE_SHADOW, DONE_SHADOW, DONE_BOX_H);
    const w = textWidth(LBL_DONE, VELVETSCREEN);
    ink.drawStr(Math.floor((OLED_W - w) / 2), DONE_BASELINE_Y, LBL_DONE, VELVETSCREEN);
    return;
  }
  for (let line = 0; line < SETTINGS_LINE_COUNT; ++line) {
    const base = SETTINGS_LINE_0_BASELINE_Y + line * SETTINGS_LINE_SPACING_Y;
    const text = settingsLabel(model, line);
    if (model.insideTab && model.cursor === line) {
      const w = textWidth(text, VELVETSCREEN);
      ink.drawBox(SETTINGS_LABEL_X - 1, base - VELVETSCREEN_HEIGHT - 1, w + 2, VELVETSCREEN_HEIGHT + 2);
      ink.setDrawColor(0);
      ink.drawStr(SETTINGS_LABEL_X, base, text, VELVETSCREEN);
      ink.setDrawColor(1);
    } else {
      ink.drawStr(SETTINGS_LABEL_X, base, text, VELVETSCREEN);
    }
  }
}

export interface Render {
  pixels: Set<string>;
  count: number;
  rows: number[];
}

export function renderMainScreen(model: MainScreenModel): Render {
  const ink = new Ink();
  if (usesLegacyLayout(model)) drawLegacyChannel(ink, model);
  else drawSettingsPage(ink, model);

  ink.drawHLine(RULE_X, RULE_Y, RULE_W);

  for (let tab = 0; tab < TAB_COUNT; ++tab) {
    const selected = tab === model.tab;
    if (selected) {
      ink.drawBox(tabSlotX(tab), TAB_BOX_Y, TAB_SLOT_W, TAB_BOX_H);
      ink.setDrawColor(0);
    }
    const cx = tabCentreX(tab);
    if (tab === TAB_SETTINGS) drawSettingsGlyph(ink, cx, TAB_GLYPH_TOP_Y);
    else {
      const label = tab === TAB_CLOCK ? VELVETSCREEN_CLOCK : String(tab);
      ink.drawStr(cx - 2, TAB_BASELINE_Y, label, VELVETSCREEN);
    }
    if (selected) ink.setDrawColor(1);
  }

  if (model.clockSource === CLOCK_SOURCE_INTERNAL) {
    ink.drawStr(
      model.running ? TRANSPORT_PLAY_X : TRANSPORT_STOP_X,
      TAB_BASELINE_Y,
      model.running ? VELVETSCREEN_PLAY : VELVETSCREEN_STOP,
      VELVETSCREEN,
    );
  }

  return { pixels: ink.pixels(), count: ink.count(), rows: ink.rowCounts() };
}

export { STK_L_HEIGHT, VELVETSCREEN_HEIGHT };

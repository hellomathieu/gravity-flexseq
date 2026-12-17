import { describe, expect, it } from "vitest";
import {
  bigValueTakesCursor,
  cursorOfLine,
  legacyLine,
  mainLabelOf,
  mainValueOf,
  modText,
  renderMainScreen,
  settingsLabel,
} from "../src/sim/MainScreenPixels.js";
import { MainParameter, mainScreenModelOf, type MainScreenModel } from "../src/domain/MainScreenModel.js";
import { SequencerEngine } from "../src/domain/SequencerEngine.js";
import { Transport } from "../src/domain/Transport.js";
import {
  SEQ_CHANNEL_TAB_FIELDS,
  SEQ_FIELD_INDEX_CONFIG,
  SEQ_FIELD_INDEX_EDIT_ENTRY,
  SEQ_FIELD_INDEX_PATTERN,
  SEQ_FIELD_INDEX_MODE,
  UiController,
  UiEvent,
  UiField,
} from "../src/domain/UiController.js";
import { ChannelMode } from "../src/domain/SequencerEngine.js";
import { CvDestination } from "../src/domain/CvDestination.js";
import { GLYPH_HEIGHT, STK_L, VELVETSCREEN, textAdvance, textWidth } from "../src/sim/oledFont.js";
import {
  LINE_0_BASELINE_Y,
  LINE_2_BASELINE_Y,
  LINE_SPACING_Y,
  LINE_LABEL_X,
  MAIN_CENTRE_X,
  MAIN_LABEL_BASELINE_Y,
  MAIN_VALUE_BASELINE_Y,
  RULE_Y,
  TAB_CLOCK,
  TAB_FIRST_CHANNEL,
  ROW_A_BOX_Y,
  ROW_B_BOX_Y,
  TAB_SETTINGS,
  TAB_WIDE_GLYPH_W,
  TAB_COUNT,
  TAB_SLOT_W,
  TRANSPORT_PLAY_X,
  TRANSPORT_STOP_X,
  TRANSPORT_STOP_W,
  tabCentreX,
} from "../src/sim/MainScreenDisplay.js";

/**
 * Le modele que `env:mainscreen` fige, releve dans `src/mainscreen_demo_main.cpp` :
 * onglet 2, curseur sur la troisieme ligne, dans l onglet, mode CLOCK par defaut,
 * `setSubdiv(-4)` donc `x4` en gros et 24 ticks par pas.
 */
const PANEL_MODEL: MainScreenModel = {
  tab: 2,
  insideTab: true,
  cursor: 2,
  fieldOpen: false,
  fieldCount: 3,
  patternIndex: 9,
  length: 20,
  subdiv: -4,
  barLength: 3,
  mode: ChannelMode.CLOCK,
  offset: 0,
  skipChance: 0,
  swing: 0,
  stepTicks: 24,
  mainParameter: MainParameter.Subdiv,
  cv1Target: 0,
  cv2Target: 0,
  configPage: false,
  settingsDone: false,
  confirmYes: false,
  tempo: 120,
  clockSource: 0,
  running: true,
};

/**
 * L encre que le PANNEAU recoit, relevee par `tools/run-screen-dump.sh` sur
 * `env:mainscreen`, remise en coordonnees logiques : `y logique = 63 - y panneau`.
 * Ces nombres ne sont pas calcules ici : ils sont lus sur la memoire du panneau.
 */
const PANEL_ROWS: ReadonlyArray<readonly [number, number]> = [
  [3, 20], [4, 19], [5, 23], [6, 23], [7, 30], [8, 7], [9, 6], [10, 7],
  [11, 6], [12, 6], [13, 6], [14, 33], [15, 20], [16, 36], [17, 25],
  [18, 34], [19, 20], [20, 18], [21, 15], [22, 9], [23, 11], [24, 28],
  [25, 31], [26, 23], [27, 29], [28, 16], [29, 16], [30, 19], [36, 23],
  [37, 18], [38, 21], [39, 18], [40, 22], [52, 120], [56, 12], [57, 12],
  [58, 26], [59, 30], [60, 30], [61, 28], [62, 25], [63, 12],
];

const PANEL_INK = 933;

describe("l ecran principal, confronte au PANNEAU (risque 89)", () => {
  it("rend exactement l encre que le panneau recoit", () => {
    expect(renderMainScreen(PANEL_MODEL).count).toBe(PANEL_INK);
  });

  it("rend la meme encre RANGEE PAR RANGEE, et pas seulement le meme total", () => {
    const rows = renderMainScreen(PANEL_MODEL).rows;
    const expected = new Map(PANEL_ROWS);
    for (let y = 0; y < rows.length; ++y) {
      expect(rows[y], `rangee ${y}`).toBe(expected.get(y) ?? 0);
    }
  });

  it("le total des rangees attendues vaut bien l encre attendue", () => {
    expect(PANEL_ROWS.reduce((s, [, n]) => s + n, 0)).toBe(PANEL_INK);
  });
});

describe("le champ ouvert, en pixels", () => {
  const seqTab = (fieldOpen: boolean): MainScreenModel => ({
    ...PANEL_MODEL,
    cursor: 0,
    fieldOpen,
    mode: ChannelMode.SEQ,
    mainParameter: MainParameter.Pattern,
  });

  it("encadre le nom du pattern quand le champ est ouvert", () => {
    const closed = renderMainScreen(seqTab(false)).count;
    const open = renderMainScreen(seqTab(true)).count;
    expect(open).toBeGreaterThan(closed);
  });
});

describe("les glyphes de la barre, en pixels", () => {
  const on = (px: Set<string>, x: number, y: number) => px.has(`${x},${y}`);

  it("les deux glyphes partagent la bande des chiffres, 58 a 62", () => {
    const px = renderMainScreen(PANEL_MODEL).pixels;
    for (const tab of [TAB_CLOCK, TAB_SETTINGS]) {
      const x0 = tabCentreX(tab) - 6;
      let top = -1;
      let bottom = -1;
      for (let y = 56; y <= 63; ++y) {
        for (let dx = 0; dx < 12; ++dx) {
          if (on(px, x0 + dx, y)) {
            if (top < 0) top = y;
            bottom = y;
          }
        }
      }
      expect(top, `haut du creneau ${tab}`).toBe(58);
      expect(bottom, `bas du creneau ${tab}`).toBe(62);
    }
  });

  it("le glyphe des reglages est deux curseurs de sept pixels", () => {
    expect(TAB_WIDE_GLYPH_W).toBe(7);
    const px = renderMainScreen(PANEL_MODEL).pixels;
    const cx = tabCentreX(TAB_SETTINGS);
    const x = cx - 3;
    for (let dx = 0; dx < 7; ++dx) {
      expect(on(px, x + dx, 59), `glissiere 1 en ${x + dx}`).toBe(true);
      expect(on(px, x + dx, 61), `glissiere 2 en ${x + dx}`).toBe(true);
      expect(on(px, x + dx, 60), `vide en ${x + dx}`).toBe(false);
    }
    expect(on(px, cx, 58)).toBe(true);
    expect(on(px, x + 1, 62)).toBe(true);
    expect(on(px, x, 58)).toBe(false);
    expect(on(px, x, 62)).toBe(false);
    expect(on(px, x + 7, 59)).toBe(false);
  });
});

describe("l indicateur de transport, hors de la navigation", () => {
  const on = (px: Set<string>, x: number, y: number) => px.has(`${x},${y}`);
  const inkRight = (px: Set<string>) => {
    let n = 0;
    for (let x = 118; x < 128; ++x) for (let y = 56; y <= 63; ++y) if (on(px, x, y)) ++n;
    return n;
  };

  it("montre Play a x = 122 quand le transport tourne", () => {
    expect(TRANSPORT_PLAY_X).toBe(122);
    const px = renderMainScreen({ ...PANEL_MODEL, running: true }).pixels;
    expect(inkRight(px)).toBe(9);
    for (const [x, y] of [[122, 58], [122, 59], [123, 59], [122, 60], [123, 60],
                          [124, 60], [122, 61], [123, 61], [122, 62]]) {
      expect(on(px, x!, y!), `${x},${y}`).toBe(true);
    }
    expect(on(px, 121, 60)).toBe(false);
  });

  it("montre Stop a x = 121 quand le transport est arrete", () => {
    expect(TRANSPORT_STOP_X).toBe(121);
    expect(TRANSPORT_STOP_W).toBe(5);
    const px = renderMainScreen({ ...PANEL_MODEL, running: false }).pixels;
    expect(inkRight(px)).toBe(25);
    for (let x = 121; x < 126; ++x) {
      for (let y = 58; y <= 62; ++y) expect(on(px, x, y), `${x},${y}`).toBe(true);
    }
    expect(on(px, 126, 60)).toBe(false);
  });

  it("n est pas dessine hors horloge interne", () => {
    for (const clockSource of [1, 2, 3, 4, 5]) {
      for (const running of [true, false]) {
        const px = renderMainScreen({ ...PANEL_MODEL, clockSource, running }).pixels;
        expect(inkRight(px), `source ${clockSource}`).toBe(0);
      }
    }
  });

  it("reste hors des huit creneaux de la barre", () => {
    expect(TAB_SLOT_W * TAB_COUNT).toBe(96);
    expect(TRANSPORT_STOP_X).toBeGreaterThanOrEqual(96);
  });
});

describe("les deux largeurs de u8g2, qui ne sont pas la meme chose", () => {
  it("getStrWidth retire l avance du dernier glyphe et ajoute son encre", () => {
    expect(textWidth("MOD:", VELVETSCREEN)).toBe(17);
    expect(textAdvance("MOD:", VELVETSCREEN)).toBe(18);
  });

  it("un texte vide mesure zero des deux facons", () => {
    expect(textWidth("", VELVETSCREEN)).toBe(0);
    expect(textAdvance("", VELVETSCREEN)).toBe(0);
  });

  it("un dernier glyphe sans encre ne subit aucun ajustement", () => {
    expect(textWidth("A ", VELVETSCREEN)).toBe(textAdvance("A ", VELVETSCREEN));
  });

  it("la grande police mesure ses propres largeurs", () => {
    expect(textWidth("x4", STK_L)).toBe(26);
    expect(textAdvance("x4", STK_L)).toBe(28);
  });
});

describe("la convention verticale de u8g2 (ADR 0012)", () => {
  it("l encre d une ligne de base occupe base - h a base - 1", () => {
    const rows = renderMainScreen(PANEL_MODEL).rows;
    expect(rows[LINE_0_BASELINE_Y - 5], "premiere rangee de la ligne 1").toBeGreaterThan(0);
    expect(rows[LINE_0_BASELINE_Y], "la ligne de base elle-meme reste vide").toBe(7);
  });

  it("le gros parametre tient au-dessus de sa ligne de base", () => {
    const { pixels } = renderMainScreen(PANEL_MODEL);
    const inkInRow = (y: number, x0: number, x1: number) => {
      let n = 0;
      for (let x = x0; x <= x1; ++x) if (pixels.has(`${x},${y}`)) n += 1;
      return n;
    };
    const left = MAIN_CENTRE_X - Math.floor(textWidth("x4", STK_L) / 2);
    const right = left + textAdvance("x4", STK_L);
    expect(inkInRow(MAIN_VALUE_BASELINE_Y - 23, left, right), "premiere rangee").toBeGreaterThan(0);
    expect(inkInRow(MAIN_VALUE_BASELINE_Y - 24, left, right), "rien au-dessus").toBe(0);
    expect(inkInRow(MAIN_VALUE_BASELINE_Y, left, right), "ni sur la ligne de base").toBe(0);
  });

  it("le pave du curseur fait h + 2 rangees, de base - h - 1 a base + 1", () => {
    const { pixels } = renderMainScreen(PANEL_MODEL);
    const boxX = LINE_LABEL_X - 1;
    const boxRight = boxX + textWidth("MOD:", VELVETSCREEN) + 1;
    for (let y = LINE_2_BASELINE_Y - 6; y <= LINE_2_BASELINE_Y; ++y) {
      expect(pixels.has(`${boxX},${y}`), `bord gauche du pave en ${y}`).toBe(true);
      expect(pixels.has(`${boxRight},${y}`), `bord droit du pave en ${y}`).toBe(true);
    }
    expect(pixels.has(`${boxX},${LINE_2_BASELINE_Y - 7}`), "rien au-dessus").toBe(false);
    expect(pixels.has(`${boxX},${LINE_2_BASELINE_Y + 1}`), "rien en dessous").toBe(false);
  });

  it("l etiquette du parametre principal et le filet ne se touchent pas", () => {
    const rows = renderMainScreen(PANEL_MODEL).rows;
    expect(rows[MAIN_LABEL_BASELINE_Y - 1]).toBeGreaterThan(0);
    for (let y = MAIN_LABEL_BASELINE_Y; y < RULE_Y; ++y) {
      expect(rows[y], `rangee ${y} entre l etiquette et le filet`).toBe(0);
    }
    expect(rows[RULE_Y]).toBe(120);
  });
});

/**
 * Le meme releve, pour un onglet de canal en SEQ. Lu sur `env:mainscreen`
 * compile avec `-DFLEXSEQ_DEMO_MODE_SEQ=1`, meme methode et meme modele : seuls
 * le mode et le parametre principal changent.
 *
 * ⚠️ RELEVE A NOUVEAU le 2026-09-14 apres le retrait de l onglet PATTERNS : 925
 * pixels, soit 931 moins les six points du glyphe qui a disparu de la barre. Le curseur du panneau est en position 2, qui nomme EDIT tant que la
 * grande valeur tient la position 0. Le chiffre a valu 931, puis 977 sous
 * l amendement 1ter qui retirait cette position, et il revaut 931 : ce n est pas
 * un aller-retour fortuit, c est la meme ligne qui reprend sa surbrillance.
 */
const SEQ_PANEL_ROWS: ReadonlyArray<readonly [number, number]> = [
  [3, 20], [4, 14], [5, 35], [6, 32], [7, 41], [8, 15], [9, 12], [10, 12],
  [11, 9], [12, 9], [13, 27], [14, 21], [15, 29], [16, 28], [17, 27], [18, 21],
  [19, 28], [20, 10], [21, 9], [22, 9], [23, 9], [24, 10], [25, 37], [26, 34],
  [27, 36], [28, 11], [29, 10], [36, 20], [37, 12], [38, 19], [39, 11], [40, 13],
  [52, 120], [56, 12], [57, 12], [58, 26], [59, 30], [60, 30], [61, 28], [62, 25],
  [63, 12],
];

const SEQ_PANEL_INK = 925;

describe("l onglet d un canal en SEQ", () => {
  const seq: MainScreenModel = {
    ...PANEL_MODEL,
    mode: ChannelMode.SEQ,
    mainParameter: MainParameter.Pattern,
  };

  it("rend exactement l encre que le panneau recoit", () => {
    expect(renderMainScreen(seq).count).toBe(SEQ_PANEL_INK);
  });

  it("rend la meme encre RANGEE PAR RANGEE", () => {
    const rows = renderMainScreen(seq).rows;
    const expected = new Map(SEQ_PANEL_ROWS);
    for (let y = 0; y < rows.length; ++y) {
      expect(rows[y], `rangee ${y}`).toBe(expected.get(y) ?? 0);
    }
  });

  it("le total des rangees attendues vaut bien l encre attendue", () => {
    expect(SEQ_PANEL_ROWS.reduce((s, [, n]) => s + n, 0)).toBe(SEQ_PANEL_INK);
  });

  it("porte MODE, EDIT et CONFIG, les trois lignes de l original", () => {
    expect(legacyLine(seq, 0)).toEqual(["MODE:", "SEQ"]);
    expect(legacyLine(seq, 1)).toEqual(["EDIT", ""]);
    expect(legacyLine(seq, 2)).toEqual(["CONFIG", ""]);
  });

  it("EDIT et CONFIG sont des entrees : elles ne portent aucune valeur", () => {
    expect(legacyLine(seq, 1)?.[1]).toBe("");
    expect(legacyLine(seq, 2)?.[1]).toBe("");
  });
});

describe("la ligne MOD nomme le routage des deux entrees", () => {
  const avec = (a: number, b: number): MainScreenModel =>
    ({ ...PANEL_MODEL, mode: ChannelMode.SEQ, configPage: true, cv1Target: a, cv2Target: b });

  it("la position nomme l entree, CV1 avant CV2", () => {
    expect(modText(avec(CvDestination.PATTERN, CvDestination.LENGTH))).toBe("P/L");
    expect(modText(avec(CvDestination.LENGTH, CvDestination.PATTERN))).toBe("L/P");
  });

  it("une entree libre s ecrit avec un tiret", () => {
    expect(modText(avec(CvDestination.RESET, CvDestination.NONE))).toBe("R/-");
    expect(modText(avec(CvDestination.NONE, CvDestination.STEP))).toBe("-/S");
  });

  it("aucun routage se lit OFF", () => {
    expect(modText(avec(CvDestination.NONE, CvDestination.NONE))).toBe("OFF");
  });

  it("le nommage accepte un routage que le cycle ne produit pas", () => {
    expect(modText(avec(CvDestination.PATTERN, CvDestination.PATTERN))).toBe("P/P");
  });

  it("la ligne 3 de la page CONFIG porte ce nom", () => {
    expect(legacyLine(avec(CvDestination.STEP, CvDestination.RESET), 2)).toEqual(["MOD:", "S/R"]);
  });
});

/**
 * Le meme releve, pour la page CONFIG PATTERN d'un canal en SEQ dont CV1 va au
 * PATTERN et CV2 a la LENGTH, curseur sur MOD. Lu sur `env:mainscreen` compile
 * avec `-DFLEXSEQ_DEMO_MOD=1`.
 *
 * ⚠️ RELEVE A NOUVEAU le 2026-09-14 : 983 pixels. Le banc de demonstration
 * portait une copie EN DUR de l index du champ CONFIG, et l amendement 1quater
 * l avait deplace : la course n atteignait plus la page. Il lit desormais
 * SEQ_FIELD_INDEX_CONFIG par son nom.
 */
const CONFIG_PANEL_ROWS: ReadonlyArray<readonly [number, number]> = [
  [3, 19], [4, 13], [5, 36], [6, 34], [7, 42], [8, 15], [9, 12], [10, 12],
  [11, 9], [12, 9], [13, 10], [14, 31], [15, 30], [16, 37], [17, 28],
  [18, 29], [19, 11], [20, 10], [21, 9], [22, 9], [23, 9], [24, 29],
  [25, 40], [26, 38], [27, 40], [28, 15], [29, 18], [30, 19], [36, 39],
  [37, 27], [38, 36], [39, 27], [40, 32], [52, 120], [56, 12], [57, 12],
  [58, 26], [59, 30], [60, 30], [61, 28], [62, 25], [63, 12],
];

const CONFIG_PANEL_INK = 1069;

describe("la page CONFIG PATTERN, confrontee au PANNEAU", () => {
  const config: MainScreenModel = {
    ...PANEL_MODEL,
    mode: ChannelMode.SEQ,
    mainParameter: MainParameter.Pattern,
    configPage: true,
    cv1Target: CvDestination.PATTERN,
    cv2Target: CvDestination.LENGTH,
    swing: 33,
  };

  it("la ligne 4 porte SWING et sa valeur en pour cent", () => {
    expect(legacyLine(config, 3)).toEqual(["SWING:", "33%"]);
    expect(legacyLine({ ...config, swing: 0 }, 3)).toEqual(["SWING:", "0%"]);
  });

  it("un onglet de mode ne porte pas la ligne SWING", () => {
    const tab = { ...config, configPage: false };
    expect(renderMainScreen(tab).count).toBeLessThan(renderMainScreen(config).count);
  });

  it("rend exactement l encre que le panneau recoit", () => {
    expect(renderMainScreen(config).count).toBe(CONFIG_PANEL_INK);
  });

  it("rend la meme encre RANGEE PAR RANGEE", () => {
    const rows = renderMainScreen(config).rows;
    const expected = new Map(CONFIG_PANEL_ROWS);
    for (let y = 0; y < rows.length; ++y) {
      expect(rows[y], `rangee ${y}`).toBe(expected.get(y) ?? 0);
    }
  });

  it("le total des rangees attendues vaut bien l encre attendue", () => {
    expect(CONFIG_PANEL_ROWS.reduce((s, [, n]) => s + n, 0)).toBe(CONFIG_PANEL_INK);
  });
});

// Lot 16E etape 5a : le curseur peut se poser sur la grande valeur, et il faut
// le VOIR. L etiquette s inverse, comme la valeur ouverte d un en-tete.
// Le curseur peut se poser sur la grande valeur, et il faut le VOIR.
describe("le curseur sur la grande valeur", () => {
  const seqTab = (insideTab: boolean): MainScreenModel => ({
    ...PANEL_MODEL,
    tab: TAB_FIRST_CHANNEL,
    mode: ChannelMode.SEQ,
    insideTab,
    cursor: 0,
    fieldCount: SEQ_CHANNEL_TAB_FIELDS,
    mainParameter: MainParameter.Pattern,
  });

  const inkAround = (insideTab: boolean): number => {
    const { pixels } = renderMainScreen(seqTab(insideTab));
    let n = 0;
    for (const key of pixels) {
      const parts = key.split(",");
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (x < MAIN_CENTRE_X + 30 && y > MAIN_LABEL_BASELINE_Y - 8 && y <= MAIN_LABEL_BASELINE_Y + 1) {
        n += 1;
      }
    }
    return n;
  };

  it("encre davantage quand le curseur y est pose", () => {
    expect(inkAround(true)).toBeGreaterThan(inkAround(false));
  });
});

// Lot 16E etape 5a-bis : la ligne en surbrillance porte l etiquette du champ que
// le domaine nomme. La grande valeur ayant pris la position 0, une comparaison
// du curseur au NUMERO DE LIGNE decale les trois lignes d un rang.
describe("la surbrillance suit le champ, pas le numero de ligne", () => {
  // La rangee du HAUT de la boite : les glyphes de velvetscreen occupent base-5
  // a base-1, donc seule l inversion encre base-6.
  const topRowInk = (rows: Map<string, true> | Set<string>, baseline: number,
                     x0: number, x1: number): number => {
    const y = baseline - GLYPH_HEIGHT - 1;
    let n = 0;
    for (const key of rows as Set<string>) {
      const parts = key.split(",");
      const x = Number(parts[0]);
      if (Number(parts[1]) === y && x >= x0 && x < x1) n += 1;
    }
    return n;
  };

  const lineInk = (pixels: Set<string>, line: number): number =>
    topRowInk(pixels, LINE_0_BASELINE_Y + line * LINE_SPACING_Y,
              LINE_LABEL_X - 1, LINE_LABEL_X + 40);

  const bigInk = (pixels: Set<string>): number =>
    topRowInk(pixels, MAIN_LABEL_BASELINE_Y, 0, LINE_LABEL_X - 2);

  const seqTab = (cursor: number): MainScreenModel => ({
    ...PANEL_MODEL,
    tab: TAB_FIRST_CHANNEL,
    mode: ChannelMode.SEQ,
    insideTab: true,
    cursor,
    fieldCount: SEQ_CHANNEL_TAB_FIELDS,
    mainParameter: MainParameter.Pattern,
  });

  it("le curseur sur MODE marque la premiere ligne, et elle seule", () => {
    const { pixels } = renderMainScreen(seqTab(SEQ_FIELD_INDEX_MODE));
    expect(lineInk(pixels, 0)).toBeGreaterThan(0);
    expect(lineInk(pixels, 1)).toBe(0);
    expect(lineInk(pixels, 2)).toBe(0);
    expect(bigInk(pixels)).toBe(0);
  });

  it("le curseur sur EDIT marque la deuxieme ligne", () => {
    const { pixels } = renderMainScreen(seqTab(SEQ_FIELD_INDEX_EDIT_ENTRY));
    expect(lineInk(pixels, 1)).toBeGreaterThan(0);
    expect(lineInk(pixels, 0)).toBe(0);
    expect(lineInk(pixels, 2)).toBe(0);
  });

  it("le curseur sur CONFIG marque la troisieme ligne", () => {
    const { pixels } = renderMainScreen(seqTab(SEQ_FIELD_INDEX_CONFIG));
    expect(lineInk(pixels, 2)).toBeGreaterThan(0);
    expect(lineInk(pixels, 0)).toBe(0);
    expect(lineInk(pixels, 1)).toBe(0);
  });

  it("le curseur sur la grande valeur ne marque aucune ligne", () => {
    const { pixels } = renderMainScreen(seqTab(SEQ_FIELD_INDEX_PATTERN));
    expect(bigInk(pixels)).toBeGreaterThan(0);
    expect(lineInk(pixels, 0)).toBe(0);
    expect(lineInk(pixels, 1)).toBe(0);
    expect(lineInk(pixels, 2)).toBe(0);
  });

  // L ORACLE : le domaine nomme le champ, l ecran marque sa ligne. Un VRAI
  // controleur les confronte a chaque position, ce qu un modele ecrit a la main
  // ne peut pas faire.
  it("le domaine nomme le champ et l ecran marque sa ligne", () => {
    const engine = new SequencerEngine();
    engine.setChannelMode(0, ChannelMode.SEQ);
    const ui = new UiController(engine, new Transport(engine));
    for (let guard = 0; guard < 2 * TAB_COUNT; guard += 1) {
      if (ui.currentTab === TAB_FIRST_CHANNEL) break;
      ui.handle(UiEvent.Rotate, 1);
    }
    expect(ui.currentTab).toBe(TAB_FIRST_CHANNEL);
    ui.handle(UiEvent.Press);
    expect(ui.fieldCount).toBe(SEQ_CHANNEL_TAB_FIELDS);

    const expected: Record<number, number> = {
      [UiField.Mode]: 0,
      [UiField.EditEntry]: 1,
      [UiField.Config]: 2,
      [UiField.Pattern]: -1,
    };

    for (let position = 0; position < SEQ_CHANNEL_TAB_FIELDS; position += 1) {
      for (let guard = 0; guard < 2 * SEQ_CHANNEL_TAB_FIELDS; guard += 1) {
        if (ui.cursor === position) break;
        ui.handle(UiEvent.Rotate, 1);
      }
      expect(ui.cursor).toBe(position);

      const { pixels } = renderMainScreen(mainScreenModelOf(ui, engine));
      const marked: number[] = [];
      for (let line = 0; line < 3; line += 1) {
        if (lineInk(pixels, line) > 0) marked.push(line);
      }
      const onBigValue = bigInk(pixels) > 0;
      expect(marked.length + (onBigValue ? 1 : 0)).toBe(1);

      if (ui.field === UiField.Pattern) {
        expect(onBigValue).toBe(true);
      } else {
        expect(marked[0]).toBe(expected[ui.field]);
      }
    }
  });
});

// Lot 16E etape 5c : le champ de la grande valeur, une fois OUVERT, nomme
// l action au lieu de nommer le parametre. C est le seul signal qui separe
// « le curseur est ici » de « le champ est ouvert ».


describe("l onglet horloge : MODE et PPQN, deux vues de l octet de source", () => {
  const clock = (clockSource: number, extra: Partial<MainScreenModel> = {}): MainScreenModel => ({
    ...PANEL_MODEL,
    tab: 0,
    mainParameter: clockSource === 0 ? MainParameter.Tempo : MainParameter.None,
    tempo: 240,
    clockSource,
    running: false,
    ...extra,
  });

  it("en INT, la grande valeur est le tempo, et son etiquette est BPM", () => {
    expect(mainValueOf(clock(0))).toBe("240");
    expect(mainLabelOf(clock(0))).toBe("BPM");
  });

  it("en EXT et en MIDI, le nom du mode prend la place du nombre, sans etiquette", () => {
    for (const source of [1, 2, 3, 4]) {
      expect(mainValueOf(clock(source))).toBe("EXT");
      expect(mainLabelOf(clock(source))).toBeNull();
    }
    expect(mainValueOf(clock(5))).toBe("MIDI");
    expect(mainLabelOf(clock(5))).toBeNull();
  });

  it("le nombre de lignes suit le mode : une en INT, deux en EXT, une en MIDI", () => {
    expect(legacyLine(clock(0), 0)).toEqual(["MODE:", "INT"]);
    expect(legacyLine(clock(0), 1)).toBeNull();
    expect(legacyLine(clock(0), 2)).toBeNull();
    expect(legacyLine(clock(1), 0)).toEqual(["MODE:", "EXT"]);
    expect(legacyLine(clock(1), 2)).toBeNull();
    expect(legacyLine(clock(5), 0)).toEqual(["MODE:", "MIDI"]);
    expect(legacyLine(clock(5), 1)).toBeNull();
  });

  it("PPQN porte les quatre cadences de l entree, dans l ordre 24, 4, 2, 1", () => {
    expect(legacyLine(clock(1), 1)).toEqual(["PPQN:", "24"]);
    expect(legacyLine(clock(2), 1)).toEqual(["PPQN:", "4"]);
    expect(legacyLine(clock(3), 1)).toEqual(["PPQN:", "2"]);
    expect(legacyLine(clock(4), 1)).toEqual(["PPQN:", "1"]);
  });

  it("la grande valeur ne prend le curseur qu en INT", () => {
    expect(bigValueTakesCursor(clock(0))).toBe(true);
    expect(bigValueTakesCursor(clock(1))).toBe(false);
    expect(bigValueTakesCursor(clock(5))).toBe(false);
    expect(cursorOfLine(clock(0), 0)).toBe(1);
    expect(cursorOfLine(clock(1), 0)).toBe(0);
    expect(cursorOfLine(clock(1), 1)).toBe(1);
  });

  it("les trois grandes valeurs tiennent a gauche de la colonne des champs", () => {
    for (const model of [clock(0, { tempo: 300 }), clock(1), clock(5)]) {
      const px = renderMainScreen(model).pixels;
      let left = 0;
      let between = 0;
      for (let y = 0; y <= 28; y += 1) {
        for (let x = 0; x < 61; x += 1) if (px.has(`${x},${y}`)) left += 1;
        if (px.has(`60,${y}`) || px.has(`61,${y}`)) between += 1;
      }
      expect(left).toBeGreaterThan(40);
      expect(between).toBe(0);
    }
  });

  const PANEL_CLOCK: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 1, 2, 888],
    [2, 1, 2, 880],
    [5, 0, 1, 915],
  ];
  const PANEL_CLOCK_ROWS: Record<number, ReadonlyArray<readonly [number, number]>> = {
    0: [[2, 24], [3, 19], [4, 19], [5, 35], [6, 44], [7, 44], [8, 46], [9, 19], [10, 18], [11, 14], [12, 12], [13, 13], [14, 15], [15, 17], [16, 19], [17, 19], [18, 17], [19, 15], [20, 13], [21, 12], [22, 12], [23, 12], [24, 14], [25, 33], [26, 31], [27, 29], [36, 8], [37, 8], [38, 9], [39, 5], [40, 6], [52, 120], [56, 12], [57, 12], [58, 26], [59, 26], [60, 26], [61, 26], [62, 27], [63, 12]],
    2: [[3, 20], [4, 14], [5, 49], [6, 43], [7, 51], [8, 12], [9, 14], [10, 14], [11, 12], [12, 14], [13, 36], [14, 33], [15, 31], [16, 32], [17, 29], [18, 31], [19, 38], [20, 12], [21, 14], [22, 14], [23, 12], [24, 14], [25, 21], [26, 21], [27, 21], [52, 120], [56, 12], [57, 12], [58, 25], [59, 24], [60, 23], [61, 24], [62, 26], [63, 12]],
    5: [[2, 24], [3, 20], [4, 22], [5, 39], [6, 44], [7, 43], [8, 44], [9, 22], [10, 22], [11, 24], [12, 24], [13, 22], [14, 23], [15, 23], [16, 21], [17, 21], [18, 21], [19, 19], [20, 19], [21, 18], [22, 19], [23, 18], [24, 19], [25, 23], [26, 22], [27, 21], [52, 120], [56, 12], [57, 12], [58, 25], [59, 24], [60, 23], [61, 24], [62, 26], [63, 12]],
  };

  it("rend l encre que le PANNEAU recoit, rangee par rangee, dans les trois modes", () => {
    for (const [source, cursor, fieldCount, ink] of PANEL_CLOCK) {
      const r = renderMainScreen(
        clock(source, { tempo: 120, running: true, insideTab: true, cursor, fieldCount }),
      );
      expect(r.count, `source ${source}`).toBe(ink);
      const rows = r.rows.map((n, y) => [y, n] as const).filter(([, n]) => n > 0);
      expect(rows, `source ${source}`).toEqual(PANEL_CLOCK_ROWS[source]);
    }
  });

  it("n ecrit plus le champ SRC ni le titre centre", () => {
    const rows = renderMainScreen(clock(5)).rows;
    for (let y = 31; y < 52; y += 1) expect(rows[y], `rangee ${y}`).toBe(0);
  });

  it("le champ ouvert encadre le tempo, comme le nom d un pattern", () => {
    const closed = renderMainScreen(clock(0, { insideTab: true, cursor: 0 })).count;
    const open = renderMainScreen(clock(0, { insideTab: true, cursor: 0, fieldOpen: true })).count;
    expect(open).not.toBe(closed);
    const offClock = renderMainScreen(clock(1, { insideTab: true, cursor: 0, fieldOpen: true }));
    const top = 28 - 22 - 2;
    let frameInk = 0;
    for (let x = 0; x < 60; x += 1) if (offClock.pixels.has(`${x},${top}`)) frameInk += 1;
    expect(frameInk).toBe(0);
  });
});

describe("la page des reglages", () => {
  const settings = (extra: Partial<MainScreenModel> = {}): MainScreenModel => ({
    ...PANEL_MODEL,
    tab: 7,
    insideTab: false,
    cursor: 0,
    mainParameter: MainParameter.None,
    running: false,
    ...extra,
  });
  const inkOfRows = (rows: number[], from: number, to: number) => {
    let n = 0;
    for (let y = from; y <= to; y += 1) n += rows[y]!;
    return n;
  };

  const PANEL_SETTINGS: ReadonlyArray<
    readonly [string, number, boolean, number, ReadonlyArray<readonly [number, number]>]
  > = [
    ["le curseur sur la premiere ligne", 0, false, 1094, [[12, 72], [13, 41], [14, 49], [15, 41], [16, 49], [17, 42], [18, 72], [23, 35], [24, 19], [25, 32], [26, 19], [27, 29], [33, 43], [34, 23], [35, 41], [36, 23], [37, 39], [43, 35], [44, 18], [45, 29], [46, 17], [47, 25], [52, 120], [56, 12], [57, 12], [58, 34], [59, 21], [60, 36], [61, 19], [62, 35], [63, 12]]],
    ["l ecran non retourne, apres ROTATE SCREEN", 1, false, 1039, [[13, 31], [14, 23], [15, 31], [16, 23], [17, 30], [22, 63], [23, 28], [24, 44], [25, 31], [26, 44], [27, 34], [28, 63], [33, 43], [34, 23], [35, 41], [36, 23], [37, 39], [43, 35], [44, 18], [45, 29], [46, 17], [47, 25], [52, 120], [56, 12], [57, 12], [58, 34], [59, 21], [60, 36], [61, 19], [62, 35], [63, 12]]],
    ["l encadre DONE, apres CALIBRATE CV INS", 0, true, 714, [[15, 64], [16, 2], [17, 4], [18, 4], [19, 4], [20, 4], [21, 4], [22, 4], [23, 4], [24, 4], [25, 4], [26, 4], [27, 15], [28, 12], [29, 15], [30, 12], [31, 15], [32, 4], [33, 4], [34, 4], [35, 4], [36, 4], [37, 4], [38, 4], [39, 4], [40, 4], [41, 4], [42, 4], [43, 66], [44, 64], [45, 64], [52, 120], [56, 12], [57, 12], [58, 34], [59, 21], [60, 36], [61, 19], [62, 35], [63, 12]]],
  ];

  it("rend l encre que le PANNEAU du firmware de production recoit, rangee par rangee", () => {
    for (const [name, cursor, settingsDone, ink, expected] of PANEL_SETTINGS) {
      const r = renderMainScreen(
        settings({ insideTab: true, cursor, fieldCount: 4, settingsDone, tempo: 120 }),
      );
      expect(r.count, name).toBe(ink);
      const rows = r.rows.map((n, y) => [y, n] as const).filter(([, n]) => n > 0);
      expect(rows, name).toEqual(expected);
    }
  });

  it("porte les quatre entrees de l original, dans l ordre", () => {
    expect(settingsLabel(settings(), 0)).toBe("CALIBRATE CV INS");
    expect(settingsLabel(settings(), 1)).toBe("ROTATE SCREEN");
    expect(settingsLabel(settings(), 2)).toBe("REVERSE ENCODER");
    expect(settingsLabel(settings(), 3)).toBe("FACTORY RESET");
  });

  it("encre les quatre lignes aux lignes de base 18, 28, 38 et 48, et rien au-dessus", () => {
    const rows = renderMainScreen(settings()).rows;
    expect(inkOfRows(rows, 0, 12)).toBe(0);
    for (const base of [18, 28, 38, 48]) {
      expect(inkOfRows(rows, base - 5, base - 1), `ligne ${base}`).toBeGreaterThan(20);
      expect(rows[base], `sous la ligne ${base}`).toBe(0);
    }
    expect(inkOfRows(rows, 49, 51)).toBe(0);
  });

  it("le curseur inverse sa ligne, et elle seule", () => {
    const plain = renderMainScreen(settings()).rows;
    for (let cursor = 0; cursor < 4; cursor += 1) {
      const marked = renderMainScreen(settings({ insideTab: true, cursor })).rows;
      for (let line = 0; line < 4; line += 1) {
        const base = 18 + line * 10;
        const a = inkOfRows(plain, base - 6, base);
        const b = inkOfRows(marked, base - 6, base);
        if (line === cursor) expect(b, `ligne ${line}`).toBeGreaterThan(a);
        else expect(b, `ligne ${line}`).toBe(a);
      }
    }
  });

  it("FACTORY RESET pose sa question un mot a la fois, et NO vient d abord", () => {
    const open = settings({ insideTab: true, cursor: 3, fieldOpen: true });
    expect(settingsLabel(open, 3)).toBe("SURE: NO");
    expect(settingsLabel({ ...open, confirmYes: true }, 3)).toBe("SURE: YES");
    expect(settingsLabel({ ...open, cursor: 2, confirmYes: true }, 3)).toBe("FACTORY RESET");
    expect(settingsLabel(settings({ cursor: 3, fieldOpen: true }), 3)).toBe("FACTORY RESET");
  });

  it("DONE remplace les quatre lignes par un encadre centre avec son ombre", () => {
    const r = renderMainScreen(settings({ insideTab: true, settingsDone: true }));
    const has = (x: number, y: number) => r.pixels.has(`${x},${y}`);
    expect(has(32, 15) && has(95, 15) && has(32, 43) && has(95, 43)).toBe(true);
    expect(has(33, 16)).toBe(false);
    expect(has(34, 44) && has(97, 45) && has(96, 17)).toBe(true);
    expect(has(32, 44)).toBe(false);
    expect(has(96, 15)).toBe(false);
    for (let y = 0; y < 52; y += 1) {
      for (let x = 0; x < 32; x += 1) expect(has(x, y), `${x},${y}`).toBe(false);
    }
    expect(inkOfRows(r.rows, 46, 51)).toBe(0);
    expect(inkOfRows(r.rows, 27, 31)).toBeGreaterThan(5 * 4);
  });
});

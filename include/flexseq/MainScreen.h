#ifndef FLEXSEQ_MAIN_SCREEN_H
#define FLEXSEQ_MAIN_SCREEN_H

#include <stdint.h>
#include <string.h>

#if defined(__AVR__)
#include <avr/pgmspace.h>
#endif

#include <flexseq/ChannelMode.h>
#include <flexseq/ClockSource.h>
#include <flexseq/CvDestination.h>
#include <flexseq/MainScreenModel.h>
#include <flexseq/OriginalFonts.h>
#include <flexseq/Subdiv.h>
#include <flexseq/PatternScreen.h>

namespace flexseq {

namespace mainscreen {

constexpr uint8_t TAB_COUNT = 8;
constexpr uint8_t TAB_SLOT_W = 12;
constexpr uint8_t TAB_CLOCK = 0;
constexpr uint8_t TAB_FIRST_CHANNEL = 1;
constexpr uint8_t TAB_LAST_CHANNEL = 6;
constexpr uint8_t TAB_SETTINGS = 7;

static_assert(TAB_SLOT_W * TAB_COUNT <= screen::WIDTH,
              "the eight slots must fit the width of the screen");
static_assert(TAB_SETTINGS == TAB_LAST_CHANNEL + 1,
              "CONF follows the last channel");
static_assert(TAB_SETTINGS == TAB_COUNT - 1,
              "CONF stays the last tab of the bar");
constexpr uint8_t TAB_BASELINE_Y = screen::HEIGHT - 1;
constexpr uint8_t TAB_TOP_Y =
    TAB_BASELINE_Y - (FONT_VELVETSCREEN_HEIGHT - 1);
constexpr uint8_t TAB_BOX_H_ = 8;
constexpr uint8_t TAB_BOX_Y = screen::HEIGHT - TAB_BOX_H_;
constexpr uint8_t TAB_BOX_H = TAB_BOX_H_;

constexpr uint8_t TAB_GLYPH_TOP_Y =
    static_cast<uint8_t>(TAB_BASELINE_Y - FONT_VELVETSCREEN_HEIGHT);
constexpr uint8_t TAB_GLYPH_H = FONT_VELVETSCREEN_HEIGHT;
constexpr char VELVETSCREEN_CLOCK = 'w';
constexpr uint8_t TAB_WIDE_GLYPH_W = 7;
constexpr char VELVETSCREEN_PLAY = 'r';
constexpr char VELVETSCREEN_STOP = 't';
constexpr uint8_t CLOCK_SOURCE_INTERNAL = 0;
constexpr uint8_t TRANSPORT_STOP_X = 121;
constexpr uint8_t TRANSPORT_PLAY_X = 122;
constexpr uint8_t TRANSPORT_STOP_W = 5;

static_assert(TAB_SLOT_W * TAB_COUNT <= TRANSPORT_STOP_X,
              "the transport indicator must sit outside the eight slots");
static_assert(TRANSPORT_STOP_X + TRANSPORT_STOP_W <= screen::WIDTH,
              "the transport indicator must fit the width of the screen");
static_assert(TRANSPORT_PLAY_X > TRANSPORT_STOP_X,
              "play is narrower than stop, so it starts one pixel later");

static_assert(TAB_WIDE_GLYPH_W < TAB_SLOT_W,
              "a wide glyph must leave a margin inside its slot");

static_assert(TAB_GLYPH_TOP_Y + TAB_GLYPH_H - 1 <= screen::HEIGHT - 1,
              "aucun glyphe de la barre ne doit etre rogne par le bas");
constexpr uint8_t RULE_Y = 52;
constexpr uint8_t RULE_X = 4;
constexpr uint8_t RULE_W = 120;

constexpr uint8_t HEADLINE_BOX_Y = 1;
constexpr uint8_t HEADLINE_BOX_H = 10;
constexpr uint8_t HEADLINE_BASELINE_Y = 8;
constexpr uint8_t HEADLINE_BOX_X = 2;
constexpr uint8_t HEADLINE_BOX_W = screen::WIDTH - 2 * HEADLINE_BOX_X;

constexpr uint8_t ROW_A_BOX_Y = 14;
constexpr uint8_t ROW_B_BOX_Y = 22;

constexpr uint8_t ROW_BOX_H = 8;
constexpr uint8_t ROW_A_BASELINE_Y = ROW_A_BOX_Y + 7;
constexpr uint8_t ROW_B_BASELINE_Y = ROW_B_BOX_Y + 7;

constexpr uint8_t COL_LEFT_X = 2;
constexpr uint8_t COL_RIGHT_X = 66;
constexpr uint8_t COL_W = 60;
constexpr uint8_t TEXT_INSET = 2;

constexpr uint8_t GLYPH_SIZE = 7;

constexpr uint8_t LINE_LABEL_X = 62;
constexpr uint8_t LINE_VALUE_X = 99;
constexpr uint8_t LINE_0_BASELINE_Y = 8;
constexpr uint8_t LINE_1_BASELINE_Y = 19;
constexpr uint8_t LINE_2_BASELINE_Y = 30;
constexpr uint8_t LINE_SPACING_Y = 11;

constexpr uint8_t MAIN_CENTRE_X = 29;
constexpr uint8_t MAIN_BOX_W = 55;
constexpr uint8_t MAIN_VALUE_BASELINE_Y = 28;
constexpr uint8_t MAIN_LABEL_BASELINE_Y = 41;

constexpr uint8_t SETTINGS_LINE_COUNT = 4;
constexpr uint8_t SETTINGS_LABEL_X = 8;
constexpr uint8_t SETTINGS_LINE_0_BASELINE_Y = 18;
constexpr uint8_t SETTINGS_LINE_SPACING_Y = 10;

constexpr uint8_t DONE_BOX_X = 32;
constexpr uint8_t DONE_BOX_Y = 15;
constexpr uint8_t DONE_BOX_W = 64;
constexpr uint8_t DONE_BOX_H = 29;
constexpr uint8_t DONE_SHADOW = 2;
constexpr uint8_t DONE_BASELINE_Y = 32;

static_assert(SETTINGS_LINE_0_BASELINE_Y >= FONT_VELVETSCREEN_HEIGHT + 1,
              "the cursor box of the first settings line must fit the screen");
static_assert(SETTINGS_LINE_SPACING_Y >= FONT_VELVETSCREEN_HEIGHT + 3,
              "the cursor boxes of two settings lines must not touch");
static_assert(SETTINGS_LINE_0_BASELINE_Y
                  + (SETTINGS_LINE_COUNT - 1) * SETTINGS_LINE_SPACING_Y + 1 < RULE_Y,
              "the last settings line must clear the rule");
static_assert(DONE_BOX_X + DONE_BOX_W / 2 == screen::WIDTH / 2,
              "the done box is centred on the screen");
static_assert(DONE_BOX_Y + DONE_BOX_H + DONE_SHADOW <= RULE_Y,
              "the done box and its shadow must clear the rule");
static_assert(DONE_BASELINE_Y > DONE_BOX_Y + FONT_VELVETSCREEN_HEIGHT,
              "the done text must sit inside its box");
static_assert(DONE_BASELINE_Y < DONE_BOX_Y + DONE_BOX_H - 1,
              "the done text must sit inside its box");

static_assert(LINE_1_BASELINE_Y == LINE_0_BASELINE_Y + LINE_SPACING_Y,
              "the three lines of the original are evenly spaced");
static_assert(LINE_2_BASELINE_Y == LINE_0_BASELINE_Y + 2 * LINE_SPACING_Y,
              "the three lines of the original are evenly spaced");
static_assert(LINE_LABEL_X < LINE_VALUE_X,
              "the label column comes before the value column");
static_assert(LINE_0_BASELINE_Y < LINE_1_BASELINE_Y,
              "the three lines go down the screen");
static_assert(LINE_1_BASELINE_Y < LINE_2_BASELINE_Y,
              "the three lines go down the screen");
static_assert(LINE_1_BASELINE_Y - LINE_0_BASELINE_Y >= FONT_VELVETSCREEN_HEIGHT,
              "two lines of the column must not overlap");
static_assert(LINE_2_BASELINE_Y - LINE_1_BASELINE_Y >= FONT_VELVETSCREEN_HEIGHT,
              "two lines of the column must not overlap");
static_assert(LINE_2_BASELINE_Y < RULE_Y,
              "the third line must clear the rule");
static_assert(MAIN_CENTRE_X + MAIN_BOX_W / 2 < LINE_LABEL_X,
              "the main parameter must clear the column of fields");
static_assert(MAIN_VALUE_BASELINE_Y >= FONT_STK_L_HEIGHT - 1,
              "the large value must fit above its baseline");
static_assert(MAIN_LABEL_BASELINE_Y - MAIN_VALUE_BASELINE_Y >= FONT_VELVETSCREEN_HEIGHT,
              "the label must clear the large value");
static_assert(MAIN_LABEL_BASELINE_Y < RULE_Y,
              "the label of the main parameter must clear the rule");

static_assert(ROW_B_BASELINE_Y < RULE_Y, "the second field row must clear the rule");
static_assert(RULE_Y < TAB_BOX_Y, "the rule must clear the tab bar");
static_assert(HEADLINE_BOX_Y + HEADLINE_BOX_H <= ROW_A_BOX_Y,
              "the headline must clear the first field row");
static_assert(ROW_B_BOX_Y + ROW_BOX_H < RULE_Y,
              "the space below the second row is reserved for the CV fields of PRD 10.2");
static_assert(ROW_A_BOX_Y + ROW_BOX_H <= ROW_B_BOX_Y,
              "the two field rows must not overlap");
static_assert(COL_LEFT_X + COL_W <= COL_RIGHT_X,
              "the two field columns must not overlap");
static_assert(TAB_TOP_Y / 8 == TAB_BASELINE_Y / 8,
              "the tab bar must fit in a single 8-pixel band");
static_assert(TAB_BOX_Y + TAB_BOX_H == screen::HEIGHT,
              "the tab highlight must end exactly at the last row");
static_assert(TAB_BOX_Y / 8 == TAB_BASELINE_Y / 8,
              "the tab highlight must not spill into the band above");

inline uint8_t tabSlotX(uint8_t tab) {
    return static_cast<uint8_t>(tab * TAB_SLOT_W);
}

inline uint8_t tabCentreX(uint8_t tab) {
    return static_cast<uint8_t>(tabSlotX(tab) + TAB_SLOT_W / 2);
}

}  // namespace mainscreen


namespace detail {

inline uint8_t writeUnsigned(char* out, uint16_t value) {
    constexpr uint8_t MAX_DIGITS = 5;
    char digits[MAX_DIGITS];
    uint8_t n = 0;
    do {
        digits[n++] = static_cast<char>('0' + value % 10u);
        value = static_cast<uint16_t>(value / 10u);
    } while (value != 0 && n < MAX_DIGITS);
    for (uint8_t i = 0; i < n; ++i) {
        out[i] = digits[n - 1 - i];
    }
    out[n] = '\0';
    return n;
}

inline void patternName(int8_t index, char* out) {
    if (index < 0) {
        out[0] = '-';
        out[1] = '-';
        out[2] = '\0';
        return;
    }
    out[0] = index < 8 ? 'A' : 'B';
    out[1] = static_cast<char>('1' + (index % 8));
    out[2] = '\0';
}

inline void subdivLabel(int16_t subdiv, char* out) {
    if (subdiv == 0) {
        out[0] = '?';
        out[1] = '\0';
        return;
    }
    out[0] = subdiv <= 1 ? 'x' : '/';
    writeUnsigned(out + 1, static_cast<uint16_t>(subdiv < 0 ? -subdiv : subdiv));
}

inline void barLabel(uint8_t steps, char* out) {
    if (steps == 0) {
        out[0] = '-';
        out[1] = '\0';
        return;
    }
    writeUnsigned(out, steps);
}

template <typename Canvas>
void drawSettingsGlyph(Canvas& canvas, uint8_t cx, uint8_t topY) {
    const uint8_t x = static_cast<uint8_t>(cx - mainscreen::TAB_WIDE_GLYPH_W / 2);
    canvas.drawHLine(x, static_cast<uint8_t>(topY + 1), mainscreen::TAB_WIDE_GLYPH_W);
    canvas.drawHLine(x, static_cast<uint8_t>(topY + 3), mainscreen::TAB_WIDE_GLYPH_W);
    canvas.drawHLine(cx, topY, 1);
    canvas.drawHLine(static_cast<uint8_t>(x + 1),
                     static_cast<uint8_t>(topY + mainscreen::TAB_GLYPH_H - 1), 1);
}

#if defined(__AVR__)
#define FLEXSEQ_LABEL(name, text) static const char name[] PROGMEM = text
inline const char* label(const char* flash, char* scratch) {
    strcpy_P(scratch, flash);
    return scratch;
}
inline void copyLabel(const char* flash, char* dest) { strcpy_P(dest, flash); }
#else
#define FLEXSEQ_LABEL(name, text) static const char name[] = text
inline const char* label(const char* flash, char*) { return flash; }
inline void copyLabel(const char* flash, char* dest) { strcpy(dest, flash); }
#endif

inline bool isChannelTab(const MainScreenModel& model) {
    return model.tab >= mainscreen::TAB_FIRST_CHANNEL
        && model.tab <= mainscreen::TAB_LAST_CHANNEL;
}

// Les onglets qui prennent les trois lignes de l original : les six canaux.
inline bool usesLegacyLayout(const MainScreenModel& model) {
    return isChannelTab(model) || model.tab == mainscreen::TAB_CLOCK;
}

// La grande valeur prend la PREMIERE position du curseur sur un canal en SEQ —
FLEXSEQ_LABEL(LBL_MODE, "MODE:");
FLEXSEQ_LABEL(LBL_OFFSET, "OFFSET:");
FLEXSEQ_LABEL(LBL_SUBDIV_FIELD, "SUBDIV:");
FLEXSEQ_LABEL(LBL_MOD, "MOD:");
FLEXSEQ_LABEL(LBL_SWING, "SWING:");
FLEXSEQ_LABEL(LBL_EDIT, "EDIT");
FLEXSEQ_LABEL(LBL_CONFIG, "CONFIG");
FLEXSEQ_LABEL(LBL_OFF, "OFF");
FLEXSEQ_LABEL(LBL_CLOCK, "CLOCK");
FLEXSEQ_LABEL(LBL_RAND, "RAND");
FLEXSEQ_LABEL(LBL_SEQ, "SEQ");
FLEXSEQ_LABEL(LBL_SUBDIVISION, "SUBDIVISION");
FLEXSEQ_LABEL(LBL_SKIP_CHANCE, "SKIP CHANCE");
FLEXSEQ_LABEL(LBL_LENGTH, "LENGTH:");
FLEXSEQ_LABEL(LBL_PATTERN, "PATTERN");
FLEXSEQ_LABEL(LBL_BPM, "BPM");
FLEXSEQ_LABEL(LBL_PPQN, "PPQN:");
FLEXSEQ_LABEL(LBL_INT, "INT");
FLEXSEQ_LABEL(LBL_EXT, "EXT");
FLEXSEQ_LABEL(LBL_MIDI, "MIDI");
FLEXSEQ_LABEL(LBL_CALIBRATE, "CALIBRATE CV INS");
FLEXSEQ_LABEL(LBL_ROTATE_SCREEN, "ROTATE SCREEN");
FLEXSEQ_LABEL(LBL_REVERSE_ENCODER, "REVERSE ENCODER");
FLEXSEQ_LABEL(LBL_FACTORY_RESET, "FACTORY RESET");
FLEXSEQ_LABEL(LBL_SURE_NO, "SURE: NO");
FLEXSEQ_LABEL(LBL_SURE_YES, "SURE: YES");
FLEXSEQ_LABEL(LBL_DONE, "DONE");

constexpr uint8_t SETTINGS_SCRATCH = 17;
static_assert(sizeof(LBL_CALIBRATE) <= SETTINGS_SCRATCH,
              "the settings scratch must hold the longest label");
static_assert(sizeof(LBL_REVERSE_ENCODER) <= SETTINGS_SCRATCH,
              "the settings scratch must hold the longest label");

inline const char* settingsLabel(const MainScreenModel& model, uint8_t line) {
    switch (line) {
        case 0: return LBL_CALIBRATE;
        case 1: return LBL_ROTATE_SCREEN;
        case 2: return LBL_REVERSE_ENCODER;
        default: break;
    }
    if (model.insideTab && model.fieldOpen && model.cursor == line) {
        return model.confirmYes ? LBL_SURE_YES : LBL_SURE_NO;
    }
    return LBL_FACTORY_RESET;
}

inline const char* clockModeText(uint8_t source) {
    switch (clockModeOf(source)) {
        case CLOCK_MODE_INT: return LBL_INT;
        case CLOCK_MODE_EXT: return LBL_EXT;
        default:             return LBL_MIDI;
    }
}

inline const char* modeText(uint8_t mode) {
    switch (static_cast<ChannelMode>(mode)) {
        case MODE_CLOCK:  return LBL_CLOCK;
        case MODE_RANDOM: return LBL_RAND;
        default:          return LBL_SEQ;
    }
}

inline void skipText(uint8_t skipChance, char* out) {
    const uint8_t n = writeUnsigned(out, skipChance);
    out[n] = '0';
    out[n + 1] = '%';
    out[n + 2] = '\0';
}

inline void mainValueOf(const MainScreenModel& model, char* out) {
    if (model.tab == mainscreen::TAB_CLOCK) {
        if (clockModeOf(model.clockSource) == CLOCK_MODE_INT) {
            writeUnsigned(out, model.tempo);
        } else {
            copyLabel(clockModeText(model.clockSource), out);
        }
        return;
    }
    if (model.configPage || model.mainParameter == MAIN_PATTERN) {
        patternName(model.patternIndex, out);
        return;
    }
    if (model.mainParameter == MAIN_NONE) {
        out[0] = '\0';
        return;
    }
    if (model.mainParameter == MAIN_SKIP_CHANCE) {
        skipText(model.skipChance, out);
        return;
    }
    subdivLabel(model.subdiv, out);
}

// PRD 5.0 amendement 1ter : la grande valeur ne nomme plus d action. Elle porte
// la QUESTION tant qu un chargement destructeur attend sa reponse, et le numero
// sous elle ne bouge pas pendant ce temps.
//
// La question se lit sur la barre d onglets comme dans l onglet : c est la ou le
// geste vit, et la lier au curseur la rendrait invisible la ou elle est posee.
// PRD 5.0 amendement 1quater. Les trois lignes de l original suivent donc d un
// rang, et le numero d une ligne N EST PLUS l index du curseur.
//
// Les deux sites qui marquent le curseur lisent CETTE fonction : deux lectures
// separees du meme etat finissent par diverger, et l ecran montre alors autre
// chose que ce que le curseur designe.
inline bool bigValueTakesCursor(const MainScreenModel& model) {
    if (model.tab == mainscreen::TAB_CLOCK) {
        return clockModeOf(model.clockSource) == CLOCK_MODE_INT;
    }
    return isChannelTab(model) && !model.configPage
        && model.mode == static_cast<uint8_t>(MODE_SEQ);
}

inline uint8_t cursorOfLine(const MainScreenModel& model, uint8_t line) {
    return static_cast<uint8_t>(line + (bigValueTakesCursor(model) ? 1 : 0));
}

// Le champ de la grande valeur est OUVERT : le nom du template s encadre, et la
// rotation le change.
inline bool patternFieldIsOpen(const MainScreenModel& model) {
    return bigValueTakesCursor(model) && model.insideTab && model.fieldOpen
        && model.cursor == 0;
}

inline const char* mainLabelOf(const MainScreenModel& model) {
    if (model.tab == mainscreen::TAB_CLOCK) {
        return clockModeOf(model.clockSource) == CLOCK_MODE_INT ? LBL_BPM : nullptr;
    }
    if (model.configPage || model.mainParameter == MAIN_PATTERN) {
        return LBL_PATTERN;
    }
    return model.mainParameter == MAIN_SKIP_CHANCE ? LBL_SKIP_CHANCE : LBL_SUBDIVISION;
}

// Le nommage est TOTAL : il accepte les vingt-cinq combinaisons que le format
// peut porter, dont les quatre que le cycle de MOD ne produit pas. L'ecran ne
// peut donc jamais tomber sur un routage qu'il ne sait pas nommer.
inline char modLetter(uint8_t destination) {
    switch (destination) {
        case CV_DEST_PATTERN: return 'P';
        case CV_DEST_LENGTH:  return 'L';
        case CV_DEST_RESET:   return 'R';
        case CV_DEST_STEP:    return 'S';
        default:              return '-';
    }
}

inline void modText(const MainScreenModel& model, char* out) {
    if (model.cv1Target == CV_DEST_NONE && model.cv2Target == CV_DEST_NONE) {
        copyLabel(LBL_OFF, out);
        return;
    }
    out[0] = modLetter(model.cv1Target);
    out[1] = '/';
    out[2] = modLetter(model.cv2Target);
    out[3] = '\0';
}

inline void configLine(const MainScreenModel& model, uint8_t index,
                       const char** out, char* value) {
    if (index == 0) {
        *out = LBL_LENGTH;
        writeUnsigned(value, model.length);
        return;
    }
    if (index == 1) {
        *out = LBL_SUBDIV_FIELD;
        subdivLabel(model.subdiv, value);
        return;
    }
    if (index == 3) {
        *out = LBL_SWING;
        const uint8_t n = writeUnsigned(value, model.swing);
        value[n] = '%';
        value[n + 1] = '\0';
        return;
    }
    *out = LBL_MOD;
    modText(model, value);
}

inline void clockLine(const MainScreenModel& model, uint8_t index,
                      const char** out, char* value) {
    if (index == 0) {
        *out = LBL_MODE;
        copyLabel(clockModeText(model.clockSource), value);
        return;
    }
    if (index == 1 && clockModeOf(model.clockSource) == CLOCK_MODE_EXT) {
        *out = LBL_PPQN;
        writeUnsigned(value, ppqnAtIndex(ppqnIndexOf(model.clockSource)));
        return;
    }
    *out = nullptr;
}

inline void legacyLine(const MainScreenModel& model, uint8_t index,
                       const char** out, char* value) {
    if (model.tab == mainscreen::TAB_CLOCK) {
        clockLine(model, index, out, value);
        return;
    }
    if (model.configPage) {
        configLine(model, index, out, value);
        return;
    }
    if (index == 0) {
        *out = LBL_MODE;
        copyLabel(modeText(model.mode), value);
        return;
    }
    if (model.mode == static_cast<uint8_t>(MODE_SEQ)) {
        *out = index == 1 ? LBL_EDIT : LBL_CONFIG;
        value[0] = '\0';
        return;
    }
    if (index == 1) {
        if (model.mode == static_cast<uint8_t>(MODE_CLOCK)) {
            *out = LBL_OFFSET;
            const uint8_t n = writeUnsigned(value, model.offset);
            value[n] = '/';
            writeUnsigned(value + n + 1, model.stepTicks);
            return;
        }
        *out = LBL_SUBDIV_FIELD;
        subdivLabel(model.subdiv, value);
        return;
    }
    *out = LBL_MOD;
    modText(model, value);
}

constexpr uint8_t LABEL_SCRATCH = 14;
constexpr uint8_t VALUE_SCRATCH = 10;

static_assert(sizeof(LBL_SUBDIVISION) <= LABEL_SCRATCH,
              "le tampon d'etiquette doit contenir la plus longue");
static_assert(sizeof(LBL_SKIP_CHANCE) <= LABEL_SCRATCH,
              "le tampon d'etiquette doit contenir la plus longue");
static_assert(sizeof(LBL_OFFSET) <= LABEL_SCRATCH, "idem");
static_assert(sizeof(LBL_SUBDIV_FIELD) <= LABEL_SCRATCH, "idem");
static_assert(sizeof(LBL_EDIT) <= LABEL_SCRATCH, "idem");
static_assert(sizeof(LBL_CLOCK) <= VALUE_SCRATCH,
              "le tampon de valeur doit contenir le nom d'un mode");
static_assert(3 + 1 + 5 + 1 <= VALUE_SCRATCH,
              "offset/ticksPerStep : trois chiffres, une barre, cinq chiffres, le zero final");

}  // namespace detail

namespace detail {

template <typename Canvas>
void drawLegacyChannel(Canvas& canvas, const Band& band, const MainScreenModel& model) {
    namespace ms = mainscreen;
    char value[10];

    const int16_t valueTop =
        static_cast<int16_t>(ms::MAIN_VALUE_BASELINE_Y) - (FONT_STK_L_HEIGHT - 1);
    if (touches(band, valueTop, ms::MAIN_VALUE_BASELINE_Y)) {
        mainValueOf(model, value);
        if (value[0] != '\0') {
            canvas.setFont(FONT_STK_L);
            const uint8_t w = static_cast<uint8_t>(canvas.getStrWidth(value));
            const uint8_t vx = static_cast<uint8_t>(ms::MAIN_CENTRE_X - w / 2);
            canvas.drawStr(vx, ms::MAIN_VALUE_BASELINE_Y, value);
            // PRD 5.0 amendement 1quater : le champ ouvert ENCADRE le nom. Le
            // cadre et non l inverse, la grande police etant trop haute pour
            // qu un pave reste lisible.
            if (patternFieldIsOpen(model)) {
                canvas.drawFrame(static_cast<uint8_t>(vx - 2),
                                 static_cast<uint8_t>(valueTop - 2),
                                 static_cast<uint8_t>(w + 4),
                                 static_cast<uint8_t>(FONT_STK_L_HEIGHT + 4));
            }
            canvas.setFont(FONT_VELVETSCREEN);
        }
    }

    const int16_t labelTop =
        static_cast<int16_t>(ms::MAIN_LABEL_BASELINE_Y) - (FONT_VELVETSCREEN_HEIGHT - 1);
    const char* flashMainLabel = mainLabelOf(model);
    if (flashMainLabel != nullptr
        && touches(band, labelTop, ms::MAIN_LABEL_BASELINE_Y)) {
        canvas.setFont(FONT_VELVETSCREEN);
        char scratch[14];
        const char* text = label(flashMainLabel, scratch);
        const uint8_t w = static_cast<uint8_t>(canvas.getStrWidth(text));
        const uint8_t textX = static_cast<uint8_t>(ms::MAIN_CENTRE_X - w / 2);
        // Le curseur sur la grande valeur : l etiquette s inverse, comme la
        // valeur ouverte d un en-tete. Sans elle on ne verrait pas ou est le
        // curseur sur cette position.
        // ⚠️ PAS sur la page CONFIG, ou la position 0 designe LENGTH.
        if (bigValueTakesCursor(model) && model.insideTab && model.cursor == 0
            && !model.fieldOpen) {
            canvas.drawBox(static_cast<uint8_t>(textX - 1),
                           static_cast<uint8_t>(ms::MAIN_LABEL_BASELINE_Y
                                                - FONT_VELVETSCREEN_HEIGHT - 1),
                           static_cast<uint8_t>(w + 2),
                           static_cast<uint8_t>(FONT_VELVETSCREEN_HEIGHT + 2));
            canvas.setDrawColor(0);
            canvas.drawStr(textX, ms::MAIN_LABEL_BASELINE_Y, text);
            canvas.setDrawColor(1);
        } else {
            canvas.drawStr(textX, ms::MAIN_LABEL_BASELINE_Y, text);
        }
    }

    for (uint8_t line = 0; line < (model.configPage ? 4 : 3); ++line) {
        const uint8_t base = static_cast<uint8_t>(
            ms::LINE_0_BASELINE_Y + line * ms::LINE_SPACING_Y);
        const int16_t top =
            static_cast<int16_t>(base) - (FONT_VELVETSCREEN_HEIGHT + 1);
        if (!touches(band, top, static_cast<int16_t>(base) + 1)) {
            continue;
        }
        canvas.setFont(FONT_VELVETSCREEN);
        const char* flashLabel = nullptr;
        legacyLine(model, line, &flashLabel, value);
        if (flashLabel == nullptr) {
            continue;
        }
        char scratch[10];
        const char* text = label(flashLabel, scratch);
        const bool onCursor =
            model.insideTab && model.cursor == cursorOfLine(model, line);

        const uint8_t labelW = static_cast<uint8_t>(canvas.getStrWidth(text));
        if (onCursor && !model.fieldOpen) {
            canvas.drawBox(static_cast<uint8_t>(ms::LINE_LABEL_X - 1),
                           static_cast<uint8_t>(base - FONT_VELVETSCREEN_HEIGHT - 1),
                           static_cast<uint8_t>(labelW + 2),
                           static_cast<uint8_t>(FONT_VELVETSCREEN_HEIGHT + 2));
            canvas.setDrawColor(0);
            canvas.drawStr(ms::LINE_LABEL_X, base, text);
            canvas.setDrawColor(1);
        } else {
            canvas.drawStr(ms::LINE_LABEL_X, base, text);
        }

        if (value[0] != '\0') {
            if (onCursor && model.fieldOpen) {
                const uint8_t w = static_cast<uint8_t>(canvas.getStrWidth(value));
                canvas.drawFrame(static_cast<uint8_t>(ms::LINE_VALUE_X - 2),
                                 static_cast<uint8_t>(base - FONT_VELVETSCREEN_HEIGHT - 2),
                                 static_cast<uint8_t>(w + 4),
                                 static_cast<uint8_t>(FONT_VELVETSCREEN_HEIGHT + 4));
            }
            canvas.drawStr(ms::LINE_VALUE_X, base, value);
        }
    }
}

}  // namespace detail

namespace detail {

template <typename Canvas>
void drawSettingsPage(Canvas& canvas, const Band& band, const MainScreenModel& model) {
    namespace ms = mainscreen;
    char scratch[SETTINGS_SCRATCH];

    if (model.settingsDone) {
        if (!touches(band, ms::DONE_BOX_Y,
                     ms::DONE_BOX_Y + ms::DONE_BOX_H + ms::DONE_SHADOW - 1)) {
            return;
        }
        canvas.drawFrame(ms::DONE_BOX_X, ms::DONE_BOX_Y, ms::DONE_BOX_W, ms::DONE_BOX_H);
        canvas.drawBox(static_cast<uint8_t>(ms::DONE_BOX_X + ms::DONE_SHADOW),
                       static_cast<uint8_t>(ms::DONE_BOX_Y + ms::DONE_BOX_H),
                       ms::DONE_BOX_W, ms::DONE_SHADOW);
        canvas.drawBox(static_cast<uint8_t>(ms::DONE_BOX_X + ms::DONE_BOX_W),
                       static_cast<uint8_t>(ms::DONE_BOX_Y + ms::DONE_SHADOW),
                       ms::DONE_SHADOW, ms::DONE_BOX_H);
        const char* text = label(LBL_DONE, scratch);
        const uint8_t w = static_cast<uint8_t>(canvas.getStrWidth(text));
        canvas.drawStr(static_cast<uint8_t>((screen::WIDTH - w) / 2),
                       ms::DONE_BASELINE_Y, text);
        return;
    }

    for (uint8_t line = 0; line < ms::SETTINGS_LINE_COUNT; ++line) {
        const uint8_t base = static_cast<uint8_t>(
            ms::SETTINGS_LINE_0_BASELINE_Y + line * ms::SETTINGS_LINE_SPACING_Y);
        const int16_t top = static_cast<int16_t>(base) - (FONT_VELVETSCREEN_HEIGHT + 1);
        if (!touches(band, top, static_cast<int16_t>(base) + 1)) {
            continue;
        }
        const char* text = label(settingsLabel(model, line), scratch);
        if (model.insideTab && model.cursor == line) {
            const uint8_t w = static_cast<uint8_t>(canvas.getStrWidth(text));
            canvas.drawBox(static_cast<uint8_t>(ms::SETTINGS_LABEL_X - 1),
                           static_cast<uint8_t>(base - FONT_VELVETSCREEN_HEIGHT - 1),
                           static_cast<uint8_t>(w + 2),
                           static_cast<uint8_t>(FONT_VELVETSCREEN_HEIGHT + 2));
            canvas.setDrawColor(0);
            canvas.drawStr(ms::SETTINGS_LABEL_X, base, text);
            canvas.setDrawColor(1);
        } else {
            canvas.drawStr(ms::SETTINGS_LABEL_X, base, text);
        }
    }
}

}  // namespace detail

template <typename Canvas>
void drawMainScreen(Canvas& canvas, const MainScreenModel& model,
                    Band band = Band{0, screen::HEIGHT - 1}) {
    namespace ms = mainscreen;

    if (detail::usesLegacyLayout(model)) {
        detail::drawLegacyChannel(canvas, band, model);
    } else {
        detail::drawSettingsPage(canvas, band, model);
    }

    if (touches(band, ms::RULE_Y, ms::RULE_Y)) {
        canvas.drawHLine(ms::RULE_X, ms::RULE_Y, ms::RULE_W);
    }

    if (touches(band, ms::TAB_BOX_Y, ms::TAB_BOX_Y + ms::TAB_BOX_H - 1)) {
        for (uint8_t tab = 0; tab < ms::TAB_COUNT; ++tab) {
            const bool selected = (tab == model.tab);
            if (selected) {
                canvas.drawBox(ms::tabSlotX(tab), ms::TAB_BOX_Y, ms::TAB_SLOT_W,
                               ms::TAB_BOX_H);
                canvas.setDrawColor(0);
            }
            const uint8_t cx = ms::tabCentreX(tab);
            char label[2];
            label[1] = '\0';
            if (tab == ms::TAB_SETTINGS) {
                detail::drawSettingsGlyph(canvas, cx, ms::TAB_GLYPH_TOP_Y);
            } else {
                label[0] = tab == ms::TAB_CLOCK
                               ? ms::VELVETSCREEN_CLOCK
                               : static_cast<char>('0' + tab);
                canvas.drawStr(static_cast<uint8_t>(cx - 2), ms::TAB_BASELINE_Y, label);
            }
            if (selected) {
                canvas.setDrawColor(1);
            }
        }
        if (model.clockSource == ms::CLOCK_SOURCE_INTERNAL) {
            char indicator[2];
            indicator[0] = model.running ? ms::VELVETSCREEN_PLAY : ms::VELVETSCREEN_STOP;
            indicator[1] = '\0';
            canvas.drawStr(model.running ? ms::TRANSPORT_PLAY_X : ms::TRANSPORT_STOP_X,
                           ms::TAB_BASELINE_Y, indicator);
        }
    }
}

}  // namespace flexseq

#endif // FLEXSEQ_MAIN_SCREEN_H

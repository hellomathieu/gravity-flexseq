#include <flexseq/UiController.h>

#include <flexseq/Pattern.h>
#include <flexseq/Subdiv.h>

namespace flexseq {

namespace {

uint8_t barLengthAtIndex(uint8_t index) {
    if (index == 0) return 0;
    if (index == 1) return 2;
    if (index == 2) return 3;
    if (index == 3) return 4;
    return 6;
}

__attribute__((noinline))
uint8_t wrapIndex(uint8_t current, int16_t delta, uint8_t count) {
    if (count == 0) {
        return 0;
    }
    const int16_t span = static_cast<int16_t>(count);
    int16_t value = static_cast<int16_t>(static_cast<int16_t>(current) + delta) % span;
    if (value < 0) {
        value = static_cast<int16_t>(value + span);
    }
    return static_cast<uint8_t>(value);
}

int16_t clampRange(int16_t value, int16_t low, int16_t high) {
    if (value < low) {
        return low;
    }
    if (value > high) {
        return high;
    }
    return value;
}

__attribute__((noinline))
uint8_t clampIndex(uint8_t current, int16_t delta, uint8_t count) {
    if (count == 0) {
        return 0;
    }
    const int16_t value = clampRange(
        static_cast<int16_t>(static_cast<int16_t>(current) + delta),
        0,
        static_cast<int16_t>(count - 1)
    );
    return static_cast<uint8_t>(value);
}

__attribute__((noinline))
int8_t oneStep(int8_t delta) {
    if (delta > 0) {
        return 1;
    }
    if (delta < 0) {
        return -1;
    }
    return 0;
}

int8_t indexOfChoice(uint8_t (*choiceAt)(uint8_t), uint8_t count, uint8_t value) {
    for (uint8_t index = 0; index < count; ++index) {
        if (choiceAt(index) == value) {
            return static_cast<int8_t>(index);
        }
    }
    return -1;
}

}  // namespace

UiController::UiController(SequencerEngine& engine, Transport& transport)
    : engine_(engine),
      transport_(transport),
      level_(LEVEL_TAB_BAR),
      currentTab_(TAB_FIRST_CHANNEL),
      cursor_(0),
      stepCursor_(0),
      onHeader_(false),
      onHeaderLength_(false),
      onConfigPage_(false),
      fieldOpen_(false),
      patternBrowse_(NO_BROWSE),
      tempo_(DEFAULT_TEMPO),
      clockSource_(0),
      revision_(0),
      pendingSettingsAction_(SETTINGS_NONE),
      doneShown_(false),
      confirmYes_(false) {}

bool UiController::isChannelTab() const {
    return currentTab_ >= TAB_FIRST_CHANNEL
        && currentTab_ < TAB_FIRST_CHANNEL + SequencerEngine::CHANNEL_COUNT;
}

int8_t UiController::selectedChannel() const {
    if (!isChannelTab()) {
        return -1;
    }
    return static_cast<int8_t>(currentTab_ - TAB_FIRST_CHANNEL);
}

bool UiController::isLegacyModeTab() const {
    const int8_t channel = selectedChannel();
    if (channel < 0) {
        return false;
    }
    const ChannelMode mode = engine_.getChannelMode(static_cast<uint8_t>(channel));
    return mode == MODE_CLOCK || mode == MODE_RANDOM;
}

bool UiController::editIsReadOnly() const {
    const int8_t channel = selectedChannel();
    return channel >= 0
        && engine_.isRoutedTo(static_cast<uint8_t>(channel), CV_DEST_PATTERN);
}

// Le nom que l ECRAN montre. Sans choix en cours, c est celui que le canal joue.
int8_t UiController::displayedPattern() const {
    if (patternBrowse_ != NO_BROWSE) {
        return patternBrowse_;
    }
    const int8_t channel = selectedChannel();
    return channel < 0 ? NO_BROWSE : engine_.getSelectedPattern(
        static_cast<uint8_t>(channel));
}

// SHIFT plus une rotation, et la rotation dans le champ ouvert, deplacent le
// meme choix. PRD 5.0 amendement 1quater : ce geste ne charge RIEN.
void UiController::browsePattern(int8_t delta) {
    const int8_t shown = displayedPattern();
    if (shown < 0) {
        return;
    }
    patternBrowse_ = static_cast<int8_t>(clampIndex(
        static_cast<uint8_t>(shown), oneStep(delta),
        SequencerEngine::PATTERN_COUNT));
}

void UiController::postPatternLoad() {
    const int8_t channel = selectedChannel();
    const int8_t wanted = displayedPattern();
    if (channel < 0 || wanted < 0) {
        return;
    }
    engine_.setSelectedPattern(static_cast<uint8_t>(channel),
                               static_cast<uint8_t>(wanted));
    patternBrowse_ = NO_BROWSE;
}

uint8_t UiController::fieldCount() const {
    if (currentTab_ == TAB_CLOCK) {
        switch (clockModeOf(clockSource_)) {
            case CLOCK_MODE_INT: return CLOCK_TAB_FIELDS_INT;
            case CLOCK_MODE_EXT: return CLOCK_TAB_FIELDS_EXT;
            default:             return CLOCK_TAB_FIELDS_MIDI;
        }
    }
    if (isChannelTab()) {
        if (onConfigPage_) {
            return CONFIG_PAGE_FIELDS;
        }
        // La grande valeur n existe qu en SEQ : les deux autres modes ne lisent
        // aucun pattern.
        return isLegacyModeTab() ? CHANNEL_TAB_FIELDS : SEQ_CHANNEL_TAB_FIELDS;
    }
    return SETTINGS_TAB_FIELDS;
}

UiController::Field UiController::fieldAt(uint8_t index) const {
    if (index >= fieldCount()) {
        return FIELD_NONE;
    }
    if (currentTab_ == TAB_CLOCK) {
        const ClockMode mode = clockModeOf(clockSource_);
        if (mode == CLOCK_MODE_INT) {
            return index == CLOCK_FIELD_INDEX_MODE_INT ? FIELD_CLOCK_MODE : FIELD_TEMPO;
        }
        return index == CLOCK_FIELD_INDEX_MODE_EXTERNAL ? FIELD_CLOCK_MODE : FIELD_PPQN;
    }
    if (currentTab_ == TAB_SETTINGS) {
        return static_cast<Field>(FIELD_CALIBRATE + index);
    }
    if (onConfigPage_) {
        switch (index) {
            case CONFIG_FIELD_INDEX_LENGTH: return FIELD_LENGTH;
            case CONFIG_FIELD_INDEX_SUBDIV: return FIELD_SUBDIV;
            case CONFIG_FIELD_INDEX_MOD: return FIELD_MOD;
            default: return FIELD_SWING;
        }
    }
    if (isLegacyModeTab()) {
        const int8_t channel = selectedChannel();
        const ChannelMode mode = engine_.getChannelMode(static_cast<uint8_t>(channel));
        switch (index) {
            case 0: return FIELD_MODE;
            case 1: return mode == MODE_CLOCK ? FIELD_OFFSET : FIELD_SUBDIV;
            default: return FIELD_MOD;
        }
    }
    switch (index) {
        case SEQ_FIELD_INDEX_PATTERN: return FIELD_PATTERN;
        case SEQ_FIELD_INDEX_MODE: return FIELD_MODE;
        case SEQ_FIELD_INDEX_EDIT_ENTRY: return FIELD_EDIT_ENTRY;
        default: return FIELD_CONFIG;
    }
}

Pattern* UiController::currentPattern() const {
    const int8_t channel = selectedChannel();
    if (channel < 0) {
        return nullptr;
    }
    return engine_.patternForChannel(static_cast<uint8_t>(channel));
}

void UiController::handle(Event event, int8_t delta) {
    ++revision_;
    if (event == EVENT_PLAY_PRESS) {
        togglePlay();
        return;
    }
    if (event == EVENT_SHIFT_PRESS || event == EVENT_SHIFT_PLAY_PRESS) {
        return;
    }
    if (doneShown_) {
        if (event == EVENT_PRESS || event == EVENT_LONG_PRESS) {
            doneShown_ = false;
        }
        return;
    }
    switch (level_) {
        case LEVEL_TAB_BAR: handleTabBar(event, delta); break;
        case LEVEL_TAB: handleTab(event, delta); break;
        case LEVEL_EDIT: handleEdit(event, delta); break;
    }
}

void UiController::handleTabBar(Event event, int8_t delta) {
    switch (event) {
        case EVENT_ROTATE:
            currentTab_ = wrapIndex(currentTab_, oneStep(delta), TAB_COUNT);
            cursor_ = 0;
            fieldOpen_ = false;
            // ⚠️ Le choix en cours appartient au canal qu on quitte. Sans ce
            // retour a la sentinelle, l onglet suivant afficherait un nom qui
            // n est pas le sien, et un octet par canal serait la seule autre
            // facon de l eviter.
            patternBrowse_ = NO_BROWSE;
            break;
        case EVENT_SHIFT_ROTATE:
            // Le geste de l original : il choisit la valeur du champ principal.
            // Sur un canal en SEQ ce champ est le PATTERN, et PRD 5.0 amendement
            // 1quater dit que ce choix ne charge RIEN. Le chargement demande un
            // appui court dans le champ.
            if (mainField() == FIELD_PATTERN) {
                browsePattern(delta);
            } else {
                adjustFieldValue(mainField(), delta);
            }
            break;
        case EVENT_PRESS:
            if (fieldCount() > 0) {
                level_ = LEVEL_TAB;
                cursor_ = 0;
                fieldOpen_ = false;
            }
            break;
        default:
            break;
    }
}

void UiController::handleTab(Event event, int8_t delta) {
    switch (event) {
        case EVENT_ROTATE:
            if (fieldOpen_ && field() == FIELD_PATTERN) {
                browsePattern(delta);
            } else if (fieldOpen_) {
                adjustField(delta);
            } else {
                cursor_ = wrapIndex(cursor_, oneStep(delta), fieldCount());
            }
            break;
        case EVENT_SHIFT_ROTATE:
            // Le meme choix que depuis la barre : le champ principal d un canal
            // en SEQ est le PATTERN, et ce geste ne charge rien.
            if (field() == FIELD_PATTERN) {
                browsePattern(delta);
            } else {
                adjustField(delta);
            }
            break;
        case EVENT_PRESS:
            if (currentTab_ == TAB_SETTINGS) {
                pressSettingsField();
            } else if (fieldOpen_) {
                if (field() == FIELD_PATTERN) {
                    postPatternLoad();
                }
                fieldOpen_ = false;
            } else if (field() == FIELD_EDIT_ENTRY) {
                level_ = LEVEL_EDIT;
                stepCursor_ = 0;
                onHeader_ = false;
                onHeaderLength_ = false;
            } else if (field() == FIELD_CONFIG) {
                onConfigPage_ = true;
                cursor_ = CONFIG_FIELD_INDEX_LENGTH;
            } else if (field() != FIELD_NONE) {
                fieldOpen_ = true;
            }
            break;
        case EVENT_LONG_PRESS:
            if (fieldOpen_) {
                fieldOpen_ = false;
                patternBrowse_ = NO_BROWSE;
            } else if (onConfigPage_) {
                onConfigPage_ = false;
                cursor_ = SEQ_FIELD_INDEX_CONFIG;
            } else {
                level_ = LEVEL_TAB_BAR;
            }
            break;
        default:
            break;
    }
}

void UiController::handleEdit(Event event, int8_t delta) {
    const int8_t step = oneStep(delta);
    switch (event) {
        case EVENT_ROTATE:
            if (onHeader_) {
                if (fieldOpen_) {
                    adjustFieldValue(onHeaderLength_ ? FIELD_LENGTH : FIELD_BAR_LENGTH, delta);
                } else if (step < 0) {
                    onHeaderLength_ = true;
                } else if (onHeaderLength_) {
                    onHeaderLength_ = false;
                } else if (step > 0) {
                    onHeader_ = false;
                    stepCursor_ = 0;
                }
            } else if (step < 0 && stepCursor_ == 0) {
                onHeader_ = true;
            } else {
                stepCursor_ = wrapIndex(stepCursor_, step, STEP_COUNT);
            }
            break;
        case EVENT_PRESS:
            if (onHeader_) {
                fieldOpen_ = !fieldOpen_;
            } else {
                toggleStep();
            }
            break;
        case EVENT_LONG_PRESS:
            if (onHeader_) {
                onHeader_ = false;
                onHeaderLength_ = false;
                fieldOpen_ = false;
                stepCursor_ = 0;
            } else {
                level_ = LEVEL_TAB;
                fieldOpen_ = false;
            }
            break;
        case EVENT_SHIFT_ROTATE:
            if (!onHeader_) {
                adjustRatchet(delta);
            }
            break;
        case EVENT_SHIFT_LONG_PRESS:
            clearPattern();
            break;
        default:
            break;
    }
}

static_assert(UiController::FIELD_FACTORY_RESET - UiController::FIELD_CALIBRATE
                  == UiController::SETTINGS_TAB_FIELDS - 1,
              "the four settings fields must be contiguous");
static_assert(UiController::SETTINGS_FACTORY_RESET - UiController::SETTINGS_CALIBRATE
                  == UiController::FIELD_FACTORY_RESET - UiController::FIELD_CALIBRATE,
              "the settings actions must follow the order of the settings fields");

void UiController::pressSettingsField() {
    const Field target = field();
    if (target == FIELD_FACTORY_RESET) {
        if (!fieldOpen_) {
            fieldOpen_ = true;
            confirmYes_ = false;
            return;
        }
        fieldOpen_ = false;
        if (!confirmYes_) {
            return;
        }
        pendingSettingsAction_ = SETTINGS_FACTORY_RESET;
        doneShown_ = true;
        return;
    }
    pendingSettingsAction_ = static_cast<uint8_t>(
        SETTINGS_CALIBRATE + (target - FIELD_CALIBRATE));
    doneShown_ = target != FIELD_ROTATE_SCREEN;
}

UiController::SettingsAction UiController::takeSettingsAction() {
    const SettingsAction action = static_cast<SettingsAction>(pendingSettingsAction_);
    pendingSettingsAction_ = SETTINGS_NONE;
    return action;
}

bool UiController::setTempo(uint16_t bpm) {
    if (bpm < MIN_TEMPO || bpm > MAX_TEMPO) {
        return false;
    }
    tempo_ = bpm;
    ++revision_;
    return true;
}

bool UiController::setClockSource(uint8_t source) {
    if (source >= CLOCK_SOURCE_COUNT) {
        return false;
    }
    clockSource_ = source;
    ++revision_;
    return true;
}

void UiController::adjustField(int8_t delta) {
    adjustFieldValue(field(), delta);
}

UiController::Field UiController::mainField() const {
    if (currentTab_ == TAB_CLOCK) {
        return clockModeOf(clockSource_) == CLOCK_MODE_INT ? FIELD_TEMPO : FIELD_NONE;
    }
    const int8_t channel = selectedChannel();
    if (channel < 0) {
        return FIELD_NONE;
    }
    switch (engine_.getChannelMode(static_cast<uint8_t>(channel))) {
        case MODE_CLOCK:  return FIELD_SUBDIV;
        case MODE_RANDOM: return FIELD_SKIP_CHANCE;
        default:          return FIELD_PATTERN;
    }
}

void UiController::adjustFieldValue(Field target, int8_t raw) {
    const int8_t delta = oneStep(raw);

    if (target == FIELD_TEMPO) {
        tempo_ = static_cast<uint16_t>(clampRange(
            static_cast<int16_t>(static_cast<int16_t>(tempo_) + delta),
            static_cast<int16_t>(MIN_TEMPO),
            static_cast<int16_t>(MAX_TEMPO)
        ));
        return;
    }
    if (target == FIELD_CLOCK_MODE) {
        const ClockMode current = clockModeOf(clockSource_);
        const ClockMode next = static_cast<ClockMode>(clampIndex(
            static_cast<uint8_t>(current), delta, CLOCK_MODE_COUNT));
        if (next != current) {
            clockSource_ = clockSourceOf(next, 0);
            cursor_ = next == CLOCK_MODE_INT
                ? CLOCK_FIELD_INDEX_MODE_INT
                : CLOCK_FIELD_INDEX_MODE_EXTERNAL;
        }
        return;
    }
    if (target == FIELD_FACTORY_RESET) {
        if (fieldOpen_ && delta != 0) {
            confirmYes_ = delta > 0;
        }
        return;
    }
    if (target == FIELD_PPQN) {
        clockSource_ = clockSourceOf(CLOCK_MODE_EXT, clampIndex(
            ppqnIndexOf(clockSource_), delta, PPQN_CHOICE_COUNT));
        return;
    }

    const int8_t selected = selectedChannel();
    if (selected < 0) {
        return;
    }
    const uint8_t ch = static_cast<uint8_t>(selected);

    switch (target) {
        case FIELD_LENGTH:
            engine_.setBaseLength(ch, static_cast<uint8_t>(clampRange(
                static_cast<int16_t>(engine_.getBaseLength(ch) + delta),
                static_cast<int16_t>(SequencerEngine::MIN_LENGTH),
                static_cast<int16_t>(SequencerEngine::MAX_LENGTH))));
            break;
        case FIELD_SUBDIV: {
            int8_t index = subdivIndexOf(engine_.getSubdiv(ch));
            if (index < 0) {
                index = static_cast<int8_t>(DEFAULT_SUBDIV_INDEX);
            }
            engine_.setSubdiv(ch, subdivAtIndex(clampIndex(
                static_cast<uint8_t>(index), static_cast<int16_t>(-delta),
                SUBDIV_CHOICE_COUNT)));
            break;
        }
        case FIELD_MODE: {
            const uint8_t next = clampIndex(
                static_cast<uint8_t>(engine_.getChannelMode(ch)), delta,
                CHANNEL_MODE_COUNT);
            engine_.setChannelMode(ch, static_cast<ChannelMode>(next));
            // ⚠️ LE RECALAGE REDEVIENT NECESSAIRE sous PRD 5.0 amendement
            // 1quater : la position 0 porte MODE hors SEQ et la GRANDE VALEUR
            // en SEQ. Sans lui le curseur resterait immobile pendant que le
            // champ sous lui changerait, et un appui court ouvrirait le champ du
            // pattern au lieu de MODE. C est le seul endroit du firmware ou un
            // geste deplace ce que le curseur designe.
            //
            // ⚠️ Il etait un no-op sous 1ter, ou les trois modes portaient MODE
            // en position 0, et la sonde de mutation l avait etabli.
            cursor_ = isLegacyModeTab() ? 0 : SEQ_FIELD_INDEX_MODE;
            break;
        }
        case FIELD_MOD: {
            if (isLegacyModeTab()) {
                break;
            }
            int8_t index = modIndexOf(engine_.getCvDestination(ch, CV_SOURCE_1),
                                      engine_.getCvDestination(ch, CV_SOURCE_2));
            if (index < 0) {
                index = 0;
            }
            CvDestination first = CV_DEST_NONE;
            CvDestination second = CV_DEST_NONE;
            modChoiceAt(clampIndex(static_cast<uint8_t>(index), delta,
                                   MOD_CHOICE_COUNT),
                        &first, &second);
            engine_.setCvDestination(ch, CV_SOURCE_1, first);
            engine_.setCvDestination(ch, CV_SOURCE_2, second);
            break;
        }
        case FIELD_OFFSET: {
            const int16_t candidate = static_cast<int16_t>(
                static_cast<int16_t>(engine_.getOffset(ch)) + delta);
            engine_.setOffset(ch, static_cast<uint16_t>(candidate < 0 ? 0 : candidate));
            break;
        }
        case FIELD_SWING:
            engine_.setSwing(ch, clampIndex(engine_.getSwing(ch), delta,
                static_cast<uint8_t>(SequencerEngine::MAX_SWING + 1)));
            break;
        case FIELD_SKIP_CHANCE:
            engine_.setSkipChance(ch, clampIndex(
                engine_.getSkipChance(ch), delta,
                static_cast<uint8_t>(MAX_SKIP_CHANCE_SETTING + 1)));
            break;
        case FIELD_BAR_LENGTH: {
            const int8_t current = engine_.getBarLength(ch);
            if (current < 0) {
                break;
            }
            int8_t index = indexOfChoice(
                barLengthAtIndex, BAR_LENGTH_CHOICE_COUNT,
                static_cast<uint8_t>(current));
            if (index < 0) {
                index = 0;
            }
            engine_.setBarLength(ch, barLengthAtIndex(clampIndex(
                static_cast<uint8_t>(index), delta, BAR_LENGTH_CHOICE_COUNT)));
            break;
        }
        default:
            break;
    }
}

void UiController::adjustRatchet(int8_t delta) {
    Pattern* pattern = currentPattern();
    if (pattern == nullptr || editIsReadOnly()) {
        return;
    }
    bool active = false;
    if (!pattern->readStep(stepCursor_, active) || !active) {
        return;
    }
    // Un ratchet doit tenir dans le pas : il faut une cadence, donc un canal.
    const int8_t channel = selectedChannel();
    if (channel < 0) {
        return;
    }
    const int8_t step = oneStep(delta);
    if (step == 0) {
        return;
    }
    const uint16_t ticks = engine_.getTicksPerStep(static_cast<uint8_t>(channel));

    int8_t index = indexOfChoice(
        ratchetChoiceAt, RATCHET_CHOICE_COUNT, pattern->getRatchet(stepCursor_)
    );
    if (index < 0) {
        index = 0;
    }

    uint8_t cursor = static_cast<uint8_t>(index);
    for (uint8_t tried = 0; tried < RATCHET_CHOICE_COUNT; ++tried) {
        const uint8_t candidate = clampIndex(cursor, step, RATCHET_CHOICE_COUNT);
        if (candidate == cursor) {
            return;
        }
        cursor = candidate;
        if (ratchetFitsStep(ratchetChoiceAt(cursor), ticks)) {
            pattern->setRatchet(stepCursor_, ratchetChoiceAt(cursor));
            engine_.refreshTiming(static_cast<uint8_t>(channel));
            return;
        }
    }
}

void UiController::togglePlay() {
    if (clockSource_ != CLOCK_SOURCE_INTERNAL) {
        return;
    }
    if (engine_.isRunning()) {
        transport_.stop();
    } else {
        transport_.start();
    }
}

void UiController::toggleStep() {
    Pattern* pattern = currentPattern();
    if (pattern == nullptr || editIsReadOnly()) {
        return;
    }
    bool active = false;
    if (!pattern->readStep(stepCursor_, active)) {
        return;
    }
    pattern->writeStep(stepCursor_, !active);
}

void UiController::clearPattern() {
    Pattern* pattern = currentPattern();
    if (pattern == nullptr || editIsReadOnly()) {
        return;
    }
    pattern->clear();
    engine_.refreshTiming();
}

}  // namespace flexseq

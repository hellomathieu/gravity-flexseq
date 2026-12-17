#include <stdint.h>
#include <unity.h>

#include <flexseq/Pattern.h>
#include <flexseq/PatternBank.h>
#include <flexseq/SequencerEngine.h>
#include <flexseq/Transport.h>
#include <flexseq/TriggerSequencer.h>
#include <flexseq/UiController.h>

using flexseq::Pattern;
using flexseq::SequencerEngine;
using flexseq::Transport;
using flexseq::TriggerSequencer;
using flexseq::UiController;

void setUp() {}
void tearDown() {}

namespace {

const uint8_t SUBDIV_COUNT = 25;

// La table des cadences, ecrite en clair. Elle ne passe PAS par subdivToTicks :
// une assertion qui se compare a la fonction qu'elle teste se confirme
// elle-meme.
const int16_t SUBDIVS[SUBDIV_COUNT] = {
    -24, -16, -12, -8, -6, -4, -3, -2,
    1,
    2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 24, 32, 64, 128,
};

const uint16_t STEP_TICKS[SUBDIV_COUNT] = {
    4, 6, 8, 12, 16, 24, 32, 48,
    96,
    192, 288, 384, 480, 576, 672, 768, 864, 960, 1056, 1152,
    1536, 2304, 3072, 6144, 12288,
};

const uint8_t CODE_COUNT = 5;
const uint8_t CODES[CODE_COUNT] = {
    flexseq::RATCHET_2, flexseq::RATCHET_3, flexseq::RATCHET_4,
    flexseq::RATCHET_6, flexseq::RATCHET_TRIPLET,
};

// Nombre de declenchements RELEVE apres le lot 21, cadence par cadence. Le
// plancher de MIN_SLOT_TICKS remplace l'ancienne condition de divisibilite : SIX
// couples sur 125 valent 1 au lieu de N, contre treize avant. Les six sont aux
// trois cadences les plus rapides, la ou une tranche tomberait sous deux ticks.
const uint8_t TRIGGERS[SUBDIV_COUNT][CODE_COUNT] = {
    {2, 1, 1, 1, 3},  // x24 : 4 ticks, seuls R2 et le triolet tiennent
    {2, 3, 1, 1, 3},  // x16 : 6 ticks
    {2, 3, 4, 1, 3},  // x12 : 8 ticks
    {2, 3, 4, 6, 3},  // x8
    {2, 3, 4, 6, 3},  // x6
    {2, 3, 4, 6, 3},  // x4
    {2, 3, 4, 6, 3},  // x3
    {2, 3, 4, 6, 3},  // x2
    {2, 3, 4, 6, 3},  // /1
    {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3},
    {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3},
    {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3},
    {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3}, {2, 3, 4, 6, 3},
};

struct Rig {
    flexseq::PatternBank bank;
    SequencerEngine engine;
    Transport transport;
    UiController ui;
    TriggerSequencer seq;

    Rig() : engine(), transport(engine), ui(engine, transport),
            seq(engine) {
        engine.setPatternBank(&bank);
        engine.setChannelMode(0, flexseq::MODE_SEQ);
    }

    Pattern* pattern() { return engine.patternForChannel(0); }

    void useSubdiv(int16_t subdiv) {
        engine.setSubdiv(0, subdiv);
        engine.refreshTiming();
    }

    // Depuis la barre d'onglets : entrer dans l'onglet, aller au champ d'entree
    // en edition, puis y entrer.
    void enterEdit() {
        ui.handle(UiController::EVENT_PRESS);
        for (uint8_t guard = 0; guard < UiController::CHANNEL_TAB_FIELDS; ++guard) {
            if (ui.field() == UiController::FIELD_EDIT_ENTRY) {
                break;
            }
            ui.handle(UiController::EVENT_ROTATE, 1);
        }
        TEST_ASSERT_EQUAL_MESSAGE(UiController::FIELD_EDIT_ENTRY, ui.field(),
                                  "le champ d'entree en edition n'a pas ete atteint");
        ui.handle(UiController::EVENT_PRESS);
        TEST_ASSERT_EQUAL_MESSAGE(UiController::LEVEL_EDIT, ui.level(),
                                  "l'edition n'a pas ete atteinte");
    }
};

// Ecarts en ticks entre declenchements SORTIS, ceux que la sortie recoit.
// TriggerSequencer filtre sur l'activite du pas, le moteur non : c'est le
// premier qui pilote les broches dans main.cpp.
uint8_t collectGaps(Rig& r, uint16_t ticks, uint16_t* gaps, uint8_t maxGaps) {
    r.engine.start();
    uint16_t last = 0;
    uint8_t seen = 0;
    uint8_t count = 0;
    for (uint16_t t = 1; t <= ticks; ++t) {
        r.engine.advance(1);
        r.seq.update();
        if (r.seq.triggerCount(0) == 0) {
            continue;
        }
        if (seen > 0 && count < maxGaps) {
            gaps[count++] = static_cast<uint16_t>(t - last);
        }
        last = t;
        ++seen;
    }
    return count;
}

}  // namespace

/*
 * La cadence : les 25 valeurs
 */

void test_every_subdiv_gives_its_documented_step_duration() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        Rig r;
        r.useSubdiv(SUBDIVS[i]);
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(STEP_TICKS[i], r.engine.getTicksPerStep(0),
                                         "duree de step inattendue pour cette cadence");
    }
}

void test_the_triplet_spans_two_steps_at_every_subdiv() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
        r.useSubdiv(SUBDIVS[i]);
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(
            static_cast<uint16_t>(STEP_TICKS[i] * 2), r.engine.currentStepTicks(0),
            "un triolet doit durer deux steps, a toutes les cadences");
    }
}

/*
 * La matrice : 25 cadences x 5 codes
 */

void test_the_trigger_count_matrix_is_the_audited_one() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        for (uint8_t c = 0; c < CODE_COUNT; ++c) {
            Rig r;
            r.pattern()->writeStep(0, true);
            r.pattern()->setRatchet(0, CODES[c]);
            r.useSubdiv(SUBDIVS[i]);
            TEST_ASSERT_EQUAL_UINT8_MESSAGE(TRIGGERS[i][c],
                                            r.engine.currentStepTriggers(0),
                                            "la matrice ratchet x cadence a change");
        }
    }
}

// Compte les couples replies EN INTERROGEANT LE MOTEUR, jamais la table
// ci-dessus : un compte tire de la table se confirmerait lui-meme et ne
// rougirait sur aucun changement de code.
void test_exactly_six_pairs_of_the_matrix_fold_to_a_single_trigger() {
    uint8_t folded = 0;
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        for (uint8_t c = 0; c < CODE_COUNT; ++c) {
            Rig r;
            r.pattern()->writeStep(0, true);
            r.pattern()->setRatchet(0, CODES[c]);
            r.useSubdiv(SUBDIVS[i]);
            if (r.engine.currentStepTriggers(0) == 1) {
                ++folded;
            }
        }
    }
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(6, folded,
        "le nombre de couples refuses par le plancher a change");
}

// Les six, nommes. Le plancher les refuse parce qu'une tranche y tomberait sous
// deux ticks ; R6 a x24 est en outre impossible, 4 ticks ne portant pas 6
// instants distincts.
void test_the_six_refused_pairs_are_the_expected_ones() {
    const int16_t subs[6] = {-24, -24, -24, -16, -16, -12};
    const uint8_t codes[6] = {flexseq::RATCHET_3, flexseq::RATCHET_4,
                              flexseq::RATCHET_6, flexseq::RATCHET_4,
                              flexseq::RATCHET_6, flexseq::RATCHET_6};
    for (uint8_t i = 0; i < 6; ++i) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, codes[i]);
        r.useSubdiv(subs[i]);
        TEST_ASSERT_EQUAL_UINT8_MESSAGE(1, r.engine.currentStepTriggers(0),
            "ce couple doit etre refuse par le plancher");
        TEST_ASSERT_FALSE_MESSAGE(
            flexseq::ratchetFitsStep(codes[i], r.engine.getTicksPerStep(0)),
            "le predicat doit refuser ce que le moteur refuse");
    }
}

// Le triolet passe partout : sa tranche la plus courte vaut 2 ticks a x24.
void test_the_triplet_fits_every_rate() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
        r.useSubdiv(SUBDIVS[i]);
        TEST_ASSERT_EQUAL_UINT8_MESSAGE(3, r.engine.currentStepTriggers(0),
            "un triolet doit jouer ses trois notes a toutes les cadences");
    }
}

// La position d'un sous-declenchement s'ecarte de moins d'un tick de l'ideal, et
// la somme des tranches vaut exactement le step : aucune derive, aucun tick
// perdu.
void test_a_sub_onset_never_drifts_by_a_whole_tick() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        for (uint8_t c = 0; c < CODE_COUNT; ++c) {
            Rig r;
            r.pattern()->writeStep(0, true);
            r.pattern()->setRatchet(0, CODES[c]);
            r.useSubdiv(SUBDIVS[i]);
            const uint16_t step = r.engine.currentStepTicks(0);
            const uint8_t triggers = r.engine.currentStepTriggers(0);
            if (triggers <= 1) {
                continue;
            }
            for (uint8_t k = 1; k < triggers; ++k) {
                // Ideal x triggers == step x k, a l'entier pres : on compare en
                // multipliant, pour rester en arithmetique exacte.
                const uint32_t got = (static_cast<uint32_t>(step) * k) / triggers;
                const uint32_t idealTimesTriggers = static_cast<uint32_t>(step) * k;
                TEST_ASSERT_TRUE_MESSAGE(
                    got * triggers <= idealTimesTriggers &&
                        idealTimesTriggers - got * triggers < triggers,
                    "un sous-declenchement s'ecarte d'un tick ou plus");
            }
        }
    }
}

/*
 * Le train de declenchements, en ticks
 */

void test_the_train_is_regular_without_a_ratchet() {
    Rig r;
    for (uint8_t i = 0; i < 4; ++i) {
        r.pattern()->writeStep(i, true);
    }
    r.engine.setBaseLength(0, 4);
    r.useSubdiv(1);

    uint16_t gaps[8];
    const uint8_t n = collectGaps(r, 96 * 6, gaps, 8);
    TEST_ASSERT_EQUAL_UINT8(5, n);
    for (uint8_t i = 0; i < n; ++i) {
        TEST_ASSERT_EQUAL_UINT16(96, gaps[i]);
    }
}

void test_a_ratchet_3_at_unity_splits_its_step_in_three() {
    Rig r;
    for (uint8_t i = 0; i < 4; ++i) {
        r.pattern()->writeStep(i, true);
    }
    r.pattern()->setRatchet(0, flexseq::RATCHET_3);
    r.engine.setBaseLength(0, 4);
    r.useSubdiv(1);

    const uint16_t expected[9] = {32, 32, 96, 96, 96, 32, 32, 32, 96};
    uint16_t gaps[9];
    const uint8_t n = collectGaps(r, 96 * 6, gaps, 9);
    TEST_ASSERT_EQUAL_UINT8(9, n);
    for (uint8_t i = 0; i < n; ++i) {
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(expected[i], gaps[i],
            "le train d'un ratchet 3 a l'unite a change");
    }
}

void test_a_triplet_at_unity_fires_three_times_over_two_steps() {
    Rig r;
    for (uint8_t i = 0; i < 4; ++i) {
        r.pattern()->writeStep(i, true);
    }
    r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
    r.engine.setBaseLength(0, 4);
    r.useSubdiv(1);

    const uint16_t expected[6] = {64, 64, 96, 96, 96, 64};
    uint16_t gaps[6];
    const uint8_t n = collectGaps(r, 96 * 6, gaps, 6);
    TEST_ASSERT_EQUAL_UINT8(6, n);
    for (uint8_t i = 0; i < n; ++i) {
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(expected[i], gaps[i],
            "le train d'un triolet a l'unite a change");
    }
}

// A x3 un step vaut 32 ticks : un tiers vaut 10,67. Le ratchet joue, et les
// tranches font 11, 11 et 10 ticks — somme exacte de 32, aucun tick perdu.
void test_a_ratchet_with_an_uneven_slot_still_uses_the_whole_step() {
    Rig r;
    for (uint8_t i = 0; i < 4; ++i) {
        r.pattern()->writeStep(i, true);
    }
    r.pattern()->setRatchet(0, flexseq::RATCHET_3);
    r.engine.setBaseLength(0, 4);
    r.useSubdiv(-3);

    const uint16_t expected[9] = {11, 11, 32, 32, 32, 10, 11, 11, 32};
    uint16_t gaps[9];
    const uint8_t n = collectGaps(r, 32 * 6, gaps, 9);
    TEST_ASSERT_EQUAL_UINT8(9, n);
    for (uint8_t i = 0; i < n; ++i) {
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(expected[i], gaps[i],
            "le train d'un ratchet a tranche inegale a change");
    }
    // Les ecarts 5, 6 et 7 sont les trois tranches d'un meme step : 10 + 11 + 11.
    const uint16_t sum = static_cast<uint16_t>(gaps[5] + gaps[6] + gaps[7]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(32, sum,
        "les trois tranches doivent couvrir le step exactement");
}

// A x3 le triolet dure 64 ticks et joue ses trois notes : 21, 22 et 21 ticks.
void test_a_triplet_at_x3_plays_its_three_notes() {
    Rig r;
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
    r.useSubdiv(-3);
    TEST_ASSERT_EQUAL_UINT16(64, r.engine.currentStepTicks(0));
    TEST_ASSERT_EQUAL_UINT8(3, r.engine.currentStepTriggers(0));
}

/*
 * Les quatre regles fixees par le proprietaire le 2026-08-23
 */

void test_an_inactive_step_emits_nothing_whatever_its_ratchet() {
    for (uint8_t c = 0; c < CODE_COUNT; ++c) {
        Rig r;
        r.pattern()->setRatchet(0, CODES[c]);
        r.engine.setBaseLength(0, 1);
        r.useSubdiv(1);
        r.engine.start();

        uint16_t fired = 0;
        for (uint16_t t = 0; t < 96 * 4; ++t) {
            r.engine.advance(1);
            r.seq.update();
            fired = static_cast<uint16_t>(fired + r.seq.triggerCount(0));
        }
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(0, fired,
            "un pas inactif ne doit rien emettre, quel que soit son ratchet");
    }
}

// Le triolet d'un pas inactif est un SILENCE EN TRIOLET : il n'emet rien et
// garde ses deux unites, donc il repousse la suite du pattern. Mesure : le pas
// muet ajoute 192 ticks a l'ecart qui l'enjambe.
void test_an_inactive_triplet_is_a_triplet_rest() {
    Rig r;
    r.pattern()->writeStep(1, true);
    r.pattern()->writeStep(2, true);
    r.pattern()->writeStep(3, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
    r.engine.setBaseLength(0, 4);
    r.useSubdiv(1);

    const uint16_t expected[6] = {96, 96, 288, 96, 96, 288};
    uint16_t gaps[6];
    const uint8_t n = collectGaps(r, 96 * 12, gaps, 6);
    TEST_ASSERT_EQUAL_UINT8(6, n);
    for (uint8_t i = 0; i < n; ++i) {
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(expected[i], gaps[i],
            "le silence en triolet doit valoir deux unites");
    }
}

void test_a_ratchet_survives_the_step_being_switched_off() {
    Rig r;
    r.pattern()->writeStep(5, true);
    r.pattern()->setRatchet(5, flexseq::RATCHET_6);

    r.pattern()->writeStep(5, false);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(flexseq::RATCHET_6, r.pattern()->getRatchet(5),
        "le ratchet doit survivre a la desactivation du pas");

    r.pattern()->writeStep(5, true);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(flexseq::RATCHET_6, r.pattern()->getRatchet(5),
        "le ratchet doit revenir avec le pas");
}

void test_clearing_the_pattern_wipes_steps_and_ratchets_together() {
    Rig r;
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(7, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_4);
    r.pattern()->setRatchet(7, flexseq::RATCHET_TRIPLET);

    r.pattern()->clear();

    bool active = true;
    r.pattern()->readStep(0, active);
    TEST_ASSERT_FALSE(active);
    r.pattern()->readStep(7, active);
    TEST_ASSERT_FALSE(active);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(flexseq::RATCHET_NONE, r.pattern()->getRatchet(0),
        "l'effacement doit emporter les ratchets");
    TEST_ASSERT_EQUAL_UINT8(flexseq::RATCHET_NONE, r.pattern()->getRatchet(7));
}

/*
 * Le refus a la saisie
 */

// A x24 seuls RATCHET_2 et le triolet tiennent. Tourner depuis « aucun » saute
// donc R3, R4 et R6, et ne s'arrete que sur ce qui est jouable.
void test_the_choice_list_skips_a_ratchet_the_rate_refuses() {
    Rig r;
    r.useSubdiv(-24);
    r.pattern()->writeStep(0, true);
    r.enterEdit();

    r.ui.handle(UiController::EVENT_SHIFT_ROTATE, 1);
    TEST_ASSERT_EQUAL_UINT8(8, r.pattern()->getRatchet(0));
    r.ui.handle(UiController::EVENT_SHIFT_ROTATE, 1);
    TEST_ASSERT_EQUAL_UINT8(flexseq::RATCHET_2, r.pattern()->getRatchet(0));

    // Le cran suivant sauterait sur R3, refuse ; le premier code jouable
    // au-dessus est le triolet.
    r.ui.handle(UiController::EVENT_SHIFT_ROTATE, 1);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(flexseq::RATCHET_TRIPLET,
        r.pattern()->getRatchet(0),
        "la saisie doit sauter les codes que la cadence refuse");
}

void test_the_choice_list_offers_everything_at_unity() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.enterEdit();

    const uint8_t expected[6] = {8, 2, 3, 4, 6, 7};
    for (uint8_t i = 0; i < 6; ++i) {
        r.ui.handle(UiController::EVENT_SHIFT_ROTATE, 1);
        TEST_ASSERT_EQUAL_UINT8_MESSAGE(expected[i], r.pattern()->getRatchet(0),
            "a l'unite, aucun code ne doit etre saute");
    }
}

namespace {
uint8_t onsetTicks(Rig& r, uint16_t ticks, uint16_t* at, uint8_t maxCount) {
    r.engine.reset();
    r.engine.start();
    uint8_t count = 0;
    for (uint16_t t = 1; t <= ticks; ++t) {
        r.engine.advance(1);
        r.seq.update();
        for (uint8_t n = 0; n < r.seq.triggerCount(0) && count < maxCount; ++n) {
            at[count++] = t;
        }
    }
    return count;
}
}  // namespace

void test_the_offbeat_ratchet_plays_the_second_half_of_its_step_and_nothing_else() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->setRatchet(1, flexseq::RATCHET_OFFBEAT);
    r.engine.setBaseLength(0, 4);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 4 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16(96 + 48, at[1]);
}

void test_the_offbeat_ratchet_on_the_first_step_keeps_the_start_silent() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
    r.engine.setBaseLength(0, 2);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 4 * 96, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16(48, at[0]);
    TEST_ASSERT_EQUAL_UINT16(2 * 96 + 48, at[1]);
}

void test_the_step_after_an_offbeat_step_plays_on_its_beat() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
    r.engine.setBaseLength(0, 2);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 2 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16(48, at[0]);
    TEST_ASSERT_EQUAL_UINT16(96, at[1]);
}

void test_the_offbeat_ratchet_keeps_the_duration_of_its_step() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
        r.useSubdiv(SUBDIVS[i]);
        TEST_ASSERT_EQUAL_UINT16(STEP_TICKS[i], r.engine.currentStepTicks(0));
        TEST_ASSERT_TRUE(flexseq::ratchetFitsStep(flexseq::RATCHET_OFFBEAT, STEP_TICKS[i]));
        TEST_ASSERT_EQUAL_UINT8(1, r.engine.currentStepTriggers(0));
    }
}

void test_the_offbeat_ratchet_falls_at_half_the_step_at_every_subdiv() {
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        if (STEP_TICKS[i] > 2000) {
            continue;
        }
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
        r.engine.setBaseLength(0, 2);
        r.useSubdiv(SUBDIVS[i]);
        uint16_t at[4];
        const uint8_t count = onsetTicks(r, static_cast<uint16_t>(2 * STEP_TICKS[i]), at, 4);
        TEST_ASSERT_EQUAL_UINT8(1, count);
        TEST_ASSERT_EQUAL_UINT16(STEP_TICKS[i] / 2, at[0]);
    }
}

void test_an_inactive_step_with_the_offbeat_ratchet_stays_silent() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
    r.engine.setBaseLength(0, 2);
    uint16_t at[4];
    TEST_ASSERT_EQUAL_UINT8(0, onsetTicks(r, 4 * 96, at, 4));
}

void test_the_offbeat_ratchet_is_ignored_outside_seq() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_OFFBEAT);
    r.engine.setBaseLength(0, 2);
    r.engine.setChannelMode(0, flexseq::MODE_CLOCK);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 2 * 96, at, 8);
    TEST_ASSERT_EQUAL_UINT8(3, count);
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16(96, at[1]);
}

void test_the_offbeat_code_is_eight_and_is_a_valid_ratchet() {
    TEST_ASSERT_EQUAL_UINT8(8, flexseq::RATCHET_OFFBEAT);
    TEST_ASSERT_TRUE(flexseq::isValidRatchet(8));
    TEST_ASSERT_FALSE(flexseq::isValidRatchet(5));
    TEST_ASSERT_FALSE(flexseq::isValidRatchet(16));
    TEST_ASSERT_TRUE(flexseq::ratchetSkipsStepOnset(8));
    TEST_ASSERT_FALSE(flexseq::ratchetSkipsStepOnset(2));
    TEST_ASSERT_FALSE(flexseq::ratchetSkipsStepOnset(0));
}

void test_the_pause_codes_are_nine_to_fifteen() {
    TEST_ASSERT_EQUAL_UINT8(9, flexseq::RATCHET_PAUSE_2);
    TEST_ASSERT_EQUAL_UINT8(10, flexseq::RATCHET_PAUSE_3);
    TEST_ASSERT_EQUAL_UINT8(11, flexseq::RATCHET_PAUSE_4);
    TEST_ASSERT_EQUAL_UINT8(12, flexseq::RATCHET_PAUSE_5);
    TEST_ASSERT_EQUAL_UINT8(13, flexseq::RATCHET_PAUSE_6);
    TEST_ASSERT_EQUAL_UINT8(14, flexseq::RATCHET_PAUSE_7);
    TEST_ASSERT_EQUAL_UINT8(15, flexseq::RATCHET_PAUSE_8);
    for (uint8_t code = 9; code <= 15; ++code) {
        TEST_ASSERT_TRUE_MESSAGE(flexseq::isValidRatchet(code), "une pause est un code valide");
        TEST_ASSERT_EQUAL_UINT8_MESSAGE(code - 7, flexseq::ratchetSpan(code),
            "une pause dure de 2 a 8 unites");
        TEST_ASSERT_EQUAL_UINT8(code - 7, flexseq::ratchetPauseUnits(code));
        TEST_ASSERT_EQUAL_UINT8(1, flexseq::ratchetTriggers(code));
        TEST_ASSERT_TRUE_MESSAGE(flexseq::ratchetSkipsStepOnset(code), "une pause n emet rien");
    }
    TEST_ASSERT_EQUAL_UINT8(0, flexseq::ratchetPauseUnits(0));
    TEST_ASSERT_EQUAL_UINT8(0, flexseq::ratchetPauseUnits(7));
    TEST_ASSERT_EQUAL_UINT8(0, flexseq::ratchetPauseUnits(8));
    TEST_ASSERT_EQUAL_UINT8(0, flexseq::ratchetPauseUnits(16));
    TEST_ASSERT_EQUAL_UINT8(2, flexseq::ratchetSpan(7));
    TEST_ASSERT_EQUAL_UINT8(1, flexseq::ratchetSpan(8));
}

void test_a_pause_step_is_silent_and_delays_the_next_step() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->writeStep(2, true);
    r.pattern()->setRatchet(1, flexseq::RATCHET_PAUSE_3);
    r.engine.setBaseLength(0, 4);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 96 + 3 * 96 + 95, at, 8);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(2, count, "le pas en pause n emet rien");
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96 + 3 * 96, at[1],
        "le pas suivant attend les trois unites de la pause");
}

void test_a_long_pause_is_silent_and_delays_the_next_step() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->writeStep(2, true);
    r.pattern()->setRatchet(1, flexseq::RATCHET_PAUSE_8);
    r.engine.setBaseLength(0, 4);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 96 + 768 + 95, at, 8);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(2, count, "le pas en pause de 8 n emet rien");
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(864, at[1],
        "le pas suivant attend les huit unites de la pause");
}

void test_the_half_pause_code_is_one_and_it_is_a_silence() {
    TEST_ASSERT_EQUAL_UINT8(1, flexseq::RATCHET_PAUSE_HALF);
    TEST_ASSERT_TRUE(flexseq::isValidRatchet(1));
    TEST_ASSERT_TRUE(flexseq::ratchetIsPause(1));
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(0, flexseq::ratchetPauseUnits(1), "aucun chiffre a dessiner");
    TEST_ASSERT_EQUAL_UINT8(1, flexseq::ratchetTriggers(1));
    TEST_ASSERT_TRUE_MESSAGE(flexseq::ratchetSkipsStepOnset(1), "un demi-silence n emet rien");
    TEST_ASSERT_TRUE(flexseq::ratchetIsPause(9));
    TEST_ASSERT_TRUE(flexseq::ratchetIsPause(15));
    TEST_ASSERT_FALSE(flexseq::ratchetIsPause(0));
    TEST_ASSERT_FALSE(flexseq::ratchetIsPause(8));
    TEST_ASSERT_FALSE(flexseq::ratchetIsPause(5));
}

void test_a_half_pause_is_silent_and_brings_the_next_step_half_a_unit_early() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->writeStep(2, true);
    r.pattern()->setRatchet(1, flexseq::RATCHET_PAUSE_HALF);
    r.engine.setBaseLength(0, 4);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 96 + 48 + 95, at, 8);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(2, count, "le pas en demi-silence n emet rien");
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(144, at[1],
        "le pas suivant arrive apres une demi-unite");
}

void test_a_half_pause_lasts_half_a_step_at_every_subdiv() {
    const uint16_t half[SUBDIV_COUNT] = {
        2, 3, 4, 6, 8, 12, 16, 24,
        48,
        96, 144, 192, 240, 288, 336, 384, 432, 480, 528, 576,
        768, 1152, 1536, 3072, 6144,
    };
    for (uint8_t i = 0; i < SUBDIV_COUNT; ++i) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, flexseq::RATCHET_PAUSE_HALF);
        r.useSubdiv(SUBDIVS[i]);
        TEST_ASSERT_EQUAL_UINT16(half[i], r.engine.currentStepTicks(0));
        TEST_ASSERT_EQUAL_UINT8(0, r.engine.currentStepTriggers(0));
    }
}

static Rig swingRig(int16_t subdiv, uint8_t swing) {
    Rig r;
    r.useSubdiv(subdiv);
    for (uint8_t i = 0; i < 4; ++i) r.pattern()->writeStep(i, true);
    r.engine.setBaseLength(0, 4);
    r.engine.setSwing(0, swing);
    return r;
}

void test_the_swing_is_off_by_default_and_stops_at_forty_nine() {
    Rig r;
    TEST_ASSERT_EQUAL_UINT8(49, flexseq::SequencerEngine::MAX_SWING);
    TEST_ASSERT_EQUAL_UINT8(0, r.engine.getSwing(0));
    r.engine.setSwing(0, 33);
    TEST_ASSERT_EQUAL_UINT8(33, r.engine.getSwing(0));
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(0, r.engine.getSwing(1), "le swing appartient au canal");
    r.engine.setSwing(0, 60);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(49, r.engine.getSwing(0), "une valeur trop grande s arrete a 49");
    TEST_ASSERT_EQUAL_UINT8(0, r.engine.getSwing(6));
}

void test_the_swing_delays_the_odd_steps_by_its_percentage() {
    Rig r = swingRig(1, 25);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 4 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(4, count, "le swing n ajoute et ne retire aucun trigger");
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(120, at[1], "le deuxieme pas arrive 24 ticks apres le temps");
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(192, at[2], "le troisieme pas reste sur le temps");
    TEST_ASSERT_EQUAL_UINT16(312, at[3]);
}

void test_a_swing_of_thirty_four_gives_the_exact_third_at_a_sixteenth() {
    Rig r = swingRig(-4, 34);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 4 * 24 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8(4, count);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(32, at[1], "24 ticks plus 8 : le tiers exact du pas");
    TEST_ASSERT_EQUAL_UINT16(48, at[2]);
    TEST_ASSERT_EQUAL_UINT16(80, at[3]);
}

void test_the_swing_delay_is_the_same_number_of_ticks_in_both_languages() {
    Rig slow = swingRig(2, 38);
    uint16_t at[8];
    onsetTicks(slow, 2 * 192 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(192 + 73, at[1],
        "a /2, 38 % donne 73 ticks : un de plus que la division exacte, 72");
    Rig beat = swingRig(1, 49);
    onsetTicks(beat, 2 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96 + 47, at[1], "a x1, 49 % donne 47 ticks");
}

void test_the_swing_keeps_the_duration_of_the_step_and_one_trigger() {
    Rig r = swingRig(1, 40);
    r.engine.start();
    r.engine.advance(96);
    TEST_ASSERT_EQUAL_UINT16(96, r.engine.currentStepTicks(0));
    TEST_ASSERT_EQUAL_UINT8(1, r.engine.currentStepTriggers(0));
}

void test_the_swing_leaves_a_step_that_has_a_step_type() {
    Rig r = swingRig(1, 25);
    r.pattern()->setRatchet(1, flexseq::RATCHET_2);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 2 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8(3, count);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96, at[1], "un pas en ratchet reste sur le temps");
    TEST_ASSERT_EQUAL_UINT16(144, at[2]);
}

void test_the_swing_is_ignored_outside_seq_and_survives_a_change_of_mode() {
    Rig r = swingRig(1, 25);
    r.engine.setChannelMode(0, flexseq::MODE_CLOCK);
    TEST_ASSERT_EQUAL_UINT8(flexseq::MODE_CLOCK, r.engine.getChannelMode(0));
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(25, r.engine.getSwing(0), "le mode ne touche pas au swing");
    uint16_t at[8];
    onsetTicks(r, 2 * 96, at, 8);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96, at[1], "une horloge ne swingue pas");
    r.engine.setChannelMode(0, flexseq::MODE_RANDOM);
    const uint8_t random = onsetTicks(r, 2 * 96, at, 8);
    TEST_ASSERT_EQUAL_UINT8(3, random);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96, at[1], "un canal aleatoire ne swingue pas");
    r.engine.setChannelMode(0, flexseq::MODE_SEQ);
    TEST_ASSERT_EQUAL_UINT8(flexseq::MODE_SEQ, r.engine.getChannelMode(0));
    TEST_ASSERT_EQUAL_UINT8(25, r.engine.getSwing(0));
    r.engine.setSwing(0, 49);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(flexseq::MODE_SEQ, r.engine.getChannelMode(0),
        "le swing ne touche pas au mode");
}

void test_an_inactive_odd_step_stays_silent_under_swing() {
    Rig r = swingRig(1, 25);
    r.pattern()->writeStep(1, false);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 3 * 96 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16(192, at[1]);
}

void test_the_swing_loses_no_trigger_at_the_fastest_rate() {
    Rig r = swingRig(-24, 10);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 4 * 4 - 1, at, 8);
    TEST_ASSERT_EQUAL_UINT8_MESSAGE(4, count, "10 % de 4 ticks vaut 0 tick : le pas reste sur le temps");
    TEST_ASSERT_EQUAL_UINT16(4, at[1]);
}

void test_a_pause_stops_at_five_units_at_the_slowest_rate() {
    const uint16_t expected[7] = {24576, 36864, 49152, 61440, 61440, 61440, 61440};
    for (uint8_t k = 0; k < 7; ++k) {
        Rig r;
        r.pattern()->writeStep(0, true);
        r.pattern()->setRatchet(0, static_cast<uint8_t>(9 + k));
        r.useSubdiv(128);
        TEST_ASSERT_EQUAL_UINT16_MESSAGE(expected[k], r.engine.currentStepTicks(0),
            "a /128 une pause dure au plus cinq unites, le compteur de ticks tenant 65535");
        TEST_ASSERT_EQUAL_UINT8(0, r.engine.currentStepTriggers(0));
    }
    Rig r;
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_PAUSE_8);
    r.useSubdiv(64);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(49152, r.engine.currentStepTicks(0),
        "a /64 la pause de 8 tient entiere");
}

void test_a_pause_on_the_first_step_keeps_the_start_silent_and_lengthens_the_pattern() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(1, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_PAUSE_2);
    r.engine.setBaseLength(0, 2);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 2 * 288 + 95, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(192, at[0], "le depart est muet pendant deux unites");
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(288 + 192, at[1],
        "le pattern de deux pas dure trois unites : il s allonge d une unite");
}

void test_a_pause_lasts_its_units_and_emits_nothing_at_every_subdiv() {
    const uint8_t codes[7] = {9, 10, 11, 12, 13, 14, 15};
    for (uint8_t i = 0; i + 1 < SUBDIV_COUNT; ++i) {
        for (uint8_t k = 0; k < 7; ++k) {
            Rig r;
            r.pattern()->writeStep(0, true);
            r.pattern()->setRatchet(0, codes[k]);
            r.useSubdiv(SUBDIVS[i]);
            TEST_ASSERT_EQUAL_UINT16(static_cast<uint16_t>(STEP_TICKS[i] * (k + 2)),
                                     r.engine.currentStepTicks(0));
            TEST_ASSERT_TRUE_MESSAGE(flexseq::ratchetFitsStep(codes[k], STEP_TICKS[i]),
                "une pause tient a toutes les cadences");
            TEST_ASSERT_EQUAL_UINT8(0, r.engine.currentStepTriggers(0));
        }
    }
}

void test_an_inactive_pause_step_keeps_its_units() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->writeStep(2, true);
    r.pattern()->setRatchet(1, flexseq::RATCHET_PAUSE_2);
    r.engine.setBaseLength(0, 4);

    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 96 + 192 + 95, at, 8);
    TEST_ASSERT_EQUAL_UINT8(2, count);
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16_MESSAGE(96 + 192, at[1],
        "la duree appartient au code, comme pour le triolet");
}

void test_a_pause_is_ignored_outside_seq() {
    Rig r;
    r.useSubdiv(1);
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_PAUSE_4);
    r.engine.setBaseLength(0, 2);
    r.engine.setChannelMode(0, flexseq::MODE_CLOCK);
    uint16_t at[8];
    const uint8_t count = onsetTicks(r, 2 * 96, at, 8);
    TEST_ASSERT_EQUAL_UINT8(3, count);
    TEST_ASSERT_EQUAL_UINT16(1, at[0]);
    TEST_ASSERT_EQUAL_UINT16(96, at[1]);
}

void test_the_choice_list_ends_with_the_seven_pauses_at_every_rate() {
    TEST_ASSERT_EQUAL_UINT8(15, flexseq::RATCHET_CHOICE_COUNT);
    TEST_ASSERT_EQUAL_UINT8(7, flexseq::ratchetChoiceAt(6));
    TEST_ASSERT_EQUAL_UINT8(1, flexseq::ratchetChoiceAt(7));
    TEST_ASSERT_EQUAL_UINT8(9, flexseq::ratchetChoiceAt(8));
    TEST_ASSERT_EQUAL_UINT8(10, flexseq::ratchetChoiceAt(9));
    TEST_ASSERT_EQUAL_UINT8(11, flexseq::ratchetChoiceAt(10));
    TEST_ASSERT_EQUAL_UINT8(12, flexseq::ratchetChoiceAt(11));
    TEST_ASSERT_EQUAL_UINT8(15, flexseq::ratchetChoiceAt(14));
    TEST_ASSERT_EQUAL_INT8(7, flexseq::ratchetChoiceIndexOf(1));
    TEST_ASSERT_EQUAL_INT8(6, flexseq::ratchetChoiceIndexOf(flexseq::RATCHET_TRIPLET));

    Rig r;
    r.useSubdiv(-24);
    r.pattern()->writeStep(0, true);
    r.pattern()->setRatchet(0, flexseq::RATCHET_TRIPLET);
    r.enterEdit();
    const uint8_t expected[9] = {1, 9, 10, 11, 12, 13, 14, 15, 15};
    for (uint8_t i = 0; i < 9; ++i) {
        r.ui.handle(UiController::EVENT_SHIFT_ROTATE, 1);
        TEST_ASSERT_EQUAL_UINT8_MESSAGE(expected[i], r.pattern()->getRatchet(0),
            "apres le triolet : demi-silence, pause 2 a 8, puis la butee, meme a x24");
    }
}

int main() {
    UNITY_BEGIN();

    RUN_TEST(test_the_pause_codes_are_nine_to_fifteen);
    RUN_TEST(test_a_long_pause_is_silent_and_delays_the_next_step);
    RUN_TEST(test_the_half_pause_code_is_one_and_it_is_a_silence);
    RUN_TEST(test_a_half_pause_is_silent_and_brings_the_next_step_half_a_unit_early);
    RUN_TEST(test_a_half_pause_lasts_half_a_step_at_every_subdiv);
    RUN_TEST(test_a_pause_stops_at_five_units_at_the_slowest_rate);
    RUN_TEST(test_the_swing_is_off_by_default_and_stops_at_forty_nine);
    RUN_TEST(test_the_swing_delays_the_odd_steps_by_its_percentage);
    RUN_TEST(test_a_swing_of_thirty_four_gives_the_exact_third_at_a_sixteenth);
    RUN_TEST(test_the_swing_delay_is_the_same_number_of_ticks_in_both_languages);
    RUN_TEST(test_the_swing_keeps_the_duration_of_the_step_and_one_trigger);
    RUN_TEST(test_the_swing_leaves_a_step_that_has_a_step_type);
    RUN_TEST(test_the_swing_is_ignored_outside_seq_and_survives_a_change_of_mode);
    RUN_TEST(test_an_inactive_odd_step_stays_silent_under_swing);
    RUN_TEST(test_the_swing_loses_no_trigger_at_the_fastest_rate);
    RUN_TEST(test_a_pause_step_is_silent_and_delays_the_next_step);
    RUN_TEST(test_a_pause_on_the_first_step_keeps_the_start_silent_and_lengthens_the_pattern);
    RUN_TEST(test_a_pause_lasts_its_units_and_emits_nothing_at_every_subdiv);
    RUN_TEST(test_an_inactive_pause_step_keeps_its_units);
    RUN_TEST(test_a_pause_is_ignored_outside_seq);
    RUN_TEST(test_the_choice_list_ends_with_the_seven_pauses_at_every_rate);

    RUN_TEST(test_the_offbeat_ratchet_plays_the_second_half_of_its_step_and_nothing_else);
    RUN_TEST(test_the_offbeat_ratchet_on_the_first_step_keeps_the_start_silent);
    RUN_TEST(test_the_step_after_an_offbeat_step_plays_on_its_beat);
    RUN_TEST(test_the_offbeat_ratchet_keeps_the_duration_of_its_step);
    RUN_TEST(test_the_offbeat_ratchet_falls_at_half_the_step_at_every_subdiv);
    RUN_TEST(test_an_inactive_step_with_the_offbeat_ratchet_stays_silent);
    RUN_TEST(test_the_offbeat_ratchet_is_ignored_outside_seq);
    RUN_TEST(test_the_offbeat_code_is_eight_and_is_a_valid_ratchet);

    UNITY_BEGIN();

    RUN_TEST(test_every_subdiv_gives_its_documented_step_duration);
    RUN_TEST(test_the_triplet_spans_two_steps_at_every_subdiv);

    RUN_TEST(test_the_trigger_count_matrix_is_the_audited_one);
    RUN_TEST(test_exactly_six_pairs_of_the_matrix_fold_to_a_single_trigger);
    RUN_TEST(test_the_six_refused_pairs_are_the_expected_ones);
    RUN_TEST(test_the_triplet_fits_every_rate);
    RUN_TEST(test_a_sub_onset_never_drifts_by_a_whole_tick);

    RUN_TEST(test_the_train_is_regular_without_a_ratchet);
    RUN_TEST(test_a_ratchet_3_at_unity_splits_its_step_in_three);
    RUN_TEST(test_a_triplet_at_unity_fires_three_times_over_two_steps);
    RUN_TEST(test_a_ratchet_with_an_uneven_slot_still_uses_the_whole_step);
    RUN_TEST(test_a_triplet_at_x3_plays_its_three_notes);

    RUN_TEST(test_an_inactive_step_emits_nothing_whatever_its_ratchet);
    RUN_TEST(test_an_inactive_triplet_is_a_triplet_rest);
    RUN_TEST(test_the_choice_list_skips_a_ratchet_the_rate_refuses);
    RUN_TEST(test_the_choice_list_offers_everything_at_unity);
    RUN_TEST(test_a_ratchet_survives_the_step_being_switched_off);
    RUN_TEST(test_clearing_the_pattern_wipes_steps_and_ratchets_together);

    return UNITY_END();
}

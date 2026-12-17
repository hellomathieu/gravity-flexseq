<!--
THE NORMATIVE SOURCE OF THE PRD. IT LIVES IN THIS REPOSITORY SINCE 2026-08-30.

Decision of the owner, 2026-08-30: the PRD lives in the repository. This file
replaces the Notion page as the normative source of the product requirements and
the product decisions.

Imported from Notion on 2026-08-30T09:29:24Z, page
https://app.notion.com/p/3bed2c2576ce80459448cc525a929d9d
The Notion page becomes a HISTORICAL source. Do not edit it. Do not consult it to
settle a question. On a divergence, this file is the authority.

Routing: .claude/rules/knowledge-persistence.md
Source hierarchy: CLAUDE.md, section "Source hierarchy"

LANGUAGE — DECIDED on 2026-08-31, decision D4 of the owner. This file moves to
English. Rule 3 of .claude/rules/github-conventions.md requires English for every
document that the project pushes to GitHub. That rule exempted the PRD because
the PRD was not pushed. The premise disappeared on 2026-08-30. The owner chose to
translate, and not to record an exception.

The translation runs section by section, one commit per section, and the owner
validates each section before the next one starts. The section numbers stay
frozen: 86 references of the form "PRD §N" live in the pushed documents. A
translation commit carries NO content change: a stale fact gets its own commit,
before or after. The method and the glossary live in
.claude/rules/prd-translation.md, and that file is not pushed.

The French text stays recoverable through the Git history only. The project keeps
no parallel French copy: that copy is what
.claude/rules/knowledge-persistence.md forbids.
-->

**An alternative firmware for the Sitka Instruments Gravity Eurorack module.** **Its Trigger Sequencer holds patterns of 36 steps, and the interface adjusts the length from 1 to 36 since lot SF3, 2026-08-30.**
> **Status:** the normative version. It carries the decisions the TypeScript POC and the C++ firmware alignment validated: the native tests green, the simavr verification, and the RAM measured on the ATmega328P.
> **Software base:** `libGravity` (Adam Wonak), resolved from the **fork of the project** `github.com/hellomathieu/libGravity`, frozen at the commit `c2ec8ab09c8cd768323437a24b29cc763bf4b399`. `platformio.ini` is the authority, and the charter of what the fork may repair is **ADR 0008**. The old pin `9be88be1f4` is obsolete.
> **Hardware:** the Gravity, strictly unchanged.
---
## 1. Vision
Gravity FlexSeq is an alternative firmware for the Gravity. The project develops it **without a change to the hardware**, and it builds technically on `libGravity`. It extends the original **Trigger Sequencer**, which holds 16 fixed steps. The patterns of the new sequencer hold a **capacity of 36 steps**. The interface adjusts the length from **1 to `MAX_LENGTH`**, which is **36 since lot SF3, 2026-08-30**. The temporal design is more general, and the module keeps its historical features.
⚠️ **This paragraph and the subtitle announced `MAX_LENGTH` as 24 until 2026-08-31, and they credited the cap of 36 to lot F.** Both facts were stale. Lot **SF3** raised `MAX_LENGTH` from 24 to 36 on 2026-08-30. Lot **F** extended the EDIT grid to 36 positions on the same day. The full account lives in §5.2 and in §12.1, and this paragraph does not copy it.
The project also aims at a **fast development cycle**. Each feature requires development, testing and a visual check **before** any flash on the physical module.
⚠️ **NORMATIVE RULE, given again by the owner on 2026-08-23 after a trial on the module.** The project **keeps** all the **features** and all the **pages** of the original firmware. Only the **SEQ mode** changes. The rest changes only as an effect of that change. This rule has priority over every screen design. If a page of FlexSeq holds less than the matching page of the original, FlexSeq is wrong.
**Three omissions were found, and all three belong to the same family.** The three channel modes were absent from the domain (§4.2, 2026-08-22). The BPM tab held one field out of four (§12.1, 2026-08-23). The tab bar lacked the Play/Stop indicator (§12.1, 2026-08-23). Each time, the page was rebuilt from a **design** and not from the **drawing code of the original**. The design was not wrong. It was incomplete, and nothing compared it to the source.
**Operational consequence:** a **conformity audit**, screen by screen and field by field, comes **before** the rest of the interface work. **Done on 2026-08-23: `docs/original-conformity.md`.** Each line there carries the line of the original firmware, so a reader can verify it. The audit produced **six open decisions** (§16) and seven findings that nothing had raised.
⚠️ **SECOND RULE, same day and same owner: the project keeps the visual DESIGN of the original pages**, with **the glyphs and the fonts that are already there**. If a font is too heavy for the Flash, **the project redraws it itself** to save space. Do not change the visual design to avoid a cost.
This rule **settles a question that was open**: the single font of FlexSeq (`setFont(u8g2_font_5x7_tr)`, called once and never changed) is not an acceptable simplification. The ten in-house glyphs, designed and not implemented, are therefore **work** and no longer a trade-off: ~500 bytes estimated against 2646 for `logisoso26`.
⚠️ **THIRD RULE, same day: the project keeps the GESTURES of the original**, and it adds the gestures of FlexSeq to them. See §12.1.
---
## 2. Hardware constraints
- MCU: **ATmega328P**, 16 MHz.
- RAM: **2048 B**, and it is the critical resource.
- Application Flash: **30720 B**.
- The Gravity hardware, the MIDI Expander and the Expansion Header: **unchanged**.
- No replacement of the MCU.
- Toolchain: PlatformIO / Arduino AVR. The project resolves `libGravity` from its own fork, frozen at commit `c2ec8ab09c8c…` (ADR 0008). The old pin `9be88be1f4` is obsolete.
>
> **The flash path — verified on the sources on 2026-08-21, then MEASURED on the module the same day. This path holds no way to brick the module.** The KiCad schematic of `GravityHW` puts an **Arduino Nano v2.x** on the board, and the upload goes through the **USB bootloader** of the Nano. It **writes no fuse**, and it does not use the ISP. The fuses are the only way to make an AVR unreachable. The original firmware is itself an Arduino project (`.ino`), and the manufacturer uploads it the same way: to flash FlexSeq is the operation the manufacturer performs. The successful read of the Flash confirms the argument, instead of only reasoning it.
>
> ⚠️ **The speed is 115200, and not the 57600 of the manifest — corrected on 2026-08-21 from a measurement.** The `nanoatmega328` manifest of PlatformIO gives `protocol: arduino` and 57600 baud. That is true of the manifest and **false of this module**, which carries an **optiboot** bootloader. The first backup attempt died on `stk500_getsync(): not in sync: resp=0x00`, ten times. At 115200 the board answers immediately: `Device signature = 0x1e950f`. `platformio.ini` therefore overrides `upload_speed = 115200` on the **four** environments that upload — `nanoatmega328`, `encoderprobe`, `bringup` and `eepromdump` — and on those only. ⚠️ **This sentence named three environments until 2026-08-31**, because `encoderprobe` did not exist when it was written. `simavr` and `wokwi` never leave the simulation. The two board manifests differ **only** by that speed: `maximum_size` is 30720 on both sides, so no figure of §15 changes.
>
> **The port is named `/dev/cu.usbserial-*` on macOS**, and it exists only while the module is connected. Look for it with `ls /dev/cu.*`. Under zsh, a glob pattern that matches nothing aborts the whole line, before the execution.
>
> **The pin directions are identical to the original, all ten of them.** The active configuration of `GravityFW/src/Gravity/Gravity.ino` is **Rev 2+**, because the Rev 1 block is a comment. It matches `peripherials.h` of libGravity pin for pin: encoder 17/4, switch 14, PLAY 5, SHIFT 12, EXT 2, CV1 A7, CV2 A6, outputs 7/8/10/6/9/11, PULSE 3. The original firmware sets only the six outputs and the clock to `OUTPUT`. FlexSeq sets no other pin, and it **holds no `pinMode` of its own**: everything goes through libGravity (`DigitalOutput` to OUTPUT, `AnalogInput` to INPUT, `Button` to INPUT_PULLUP). No conflict of direction is therefore possible, and such a conflict is the only mechanism that could damage the silicon.
>
> ⚠️ **Precondition: the module must be Rev 2+.** The **Rev 1** carries another pinout: CV on A2/A1, the clock on 13, and the outputs in another order. libGravity does not target it. You recognise it **by eye**: Rev 1 defines `SHIFT_BTN_PIN 100`, which means it **has no SHIFT button**. A panel that carries a SHIFT button is Rev 2+.
>
> ✅ **PRECONDITION SATISFIED, confirmed by the owner on 2026-08-21**: their panel carries a SHIFT button, so the module is **Rev 2+** and the pinout of libGravity is the correct one. Nobody has to do this verification again.
>
> **The user state lives entirely in the EEPROM.** The original firmware stores the bpm, the master clock mode, the channels, the **16 sequences A1–B8**, the CV calibration and the rotation preference. ⚠️ **FlexSeq WRITES to the EEPROM since 2026-08-28, commit `815546b`.** The version 3 image is active: `main.cpp` builds a `PersistentImageV3` and calls `bootstrap()`, and the firmware writes **588 bytes at address 384** (§11.1). FlexSeq never writes below address 384, so it never reaches the settings of the original firmware. `tools/run-eeprom-boundary-probe.sh` measured that on 2026-08-28: 588/588 bytes written inside the window, and zero byte changed outside it. An upload through the bootloader does not touch the EEPROM. ⚠️ **This paragraph said that FlexSeq writes no byte of EEPROM, and that was true until 2026-08-28.** Make the backup before the first flash anyway: "it should survive" and "it did survive" are not the same statement.
>
> ✅ **Backup of the Flash: DONE and VERIFIED on 2026-08-21.** 32768 bytes, an authentic interrupt vector table at the head, 14.8 % of `0xFF`. The project keeps it **outside the repository**: it is the GPLv3 firmware of the manufacturer plus the settings of the owner, and to version it would publish it. The restoration covers the **application region**. The bootloader itself cannot rewrite the bootloader region, and that region is never at risk, because none of our operations reaches it. ✅ **TESTED on the module on 2026-08-22.** `tools/run-original-restore.sh` ran end to end, and its four blocking criteria were green. The decisive one is the readback: 27648 bytes identical to the backup over `0x0000`–`0x6BFF`, and the 512 bytes of the bootloader untouched. The owner then confirmed by eye what no tool covers: the original boots, the eight patterns are there, and the tempo reads 120. `docs/open-risks.md` line 23 closed on that run. ⚠️ **This paragraph said "not tested" until 2026-08-31.**
>
> **The bootloader is measured now, and no longer deduced (2026-08-22).** A read of the backup gives this: the last 512 bytes (`0x7E00`–`0x7FFF`) carry **506 written bytes**, and the regions `0x7800`–`0x7DFF` are **completely empty**. It is therefore **optiboot, 512 bytes, at `0x7E00`**, which agrees with the 115200 baud. The original application stops at `0x6BFF`, 27648 B.
>
> ⚠️ **The restoration must be TRIMMED to `0x0000`–`0x6BFF`.** The bootloader is intact, and the bootloader is the writer: to send it its own pages would fail the verification. The backup HEX covers `0x0000`–`0x7FFF`, so nobody can restore it as it is.
>
> ⚠️ **A possible Flash lever, NOT VERIFIED.** If the bootloader occupies only 512 bytes, the application space is **32256** bytes, and not the **30720** that the PlatformIO manifest declares (32768 − 2048). That is **1536 bytes more**, and it would count, given the tension of the budget at §12.1. But the measurement covers the *content*, and not the reserved space. The reserved space depends on the `BOOTSZ` fuse, and the bootloader cannot read the fuses: they come out at `0x0`. To read `BOOTSZ` would require an ISP programmer. **The 30720 therefore stay the safe assumption, and they do not change.**
>
> ⚠️ **The bootloader cannot read the EEPROM, and it does not say so.** optiboot compiles that support out of the binary. `avrdude -U eeprom:r:` then returns **Flash content**, and it reports no error. The dump looked credible: 1024 bytes, and 1.2 % of `0xFF`. It then proved **identical byte for byte to the first 1024 bytes of the Flash (1024/1024)**. The criterion of a backup is therefore neither its size nor its entropy. The criterion is that the bytes are the bytes we asked for.
>
> **`env:eepromdump` — the firmware reads its own EEPROM.** `src/eeprom_dump_main.cpp` reads the 1024 bytes and sends them as **Intel HEX** on the serial port at **9600 baud**. That speed lets `cat` work without a configuration of the port under macOS. No dependency: no libGravity, and no `NeoHWSerial`, which would replace the ISR of the serial port. Read only, and no write of EEPROM. The output of avrdude itself validates the checksum algorithm: **1025/1025 identical records**. The dump goes out **three times**. Measured cost: **RAM 216 B, Flash 1844 B**.
>
> ✅ **Backup of the EEPROM: DONE and VERIFIED on 2026-08-21**, by `tools/run-eeprom-dump.sh`. It uploads, captures, verifies, **and then** writes, in that order. **Three blocking criteria, and a criterion that nobody can evaluate counts as a failure**, instead of passing in silence: all checksums valid and 1024 bytes covered · the capture **different** from the first 1024 bytes of the Flash · two consecutive dumps identical. The script writes nothing if one of them fails, and it never overwrites an existing backup without `FORCE=1`. Measured: 3 dumps, 64 records, **0 invalid checksum**, **40/1024** identical to the Flash, 68.1 % of cells never written. Replayed from zero, the script reproduces the backup **byte for byte**. Red paths exercised: a window too short, an absent Flash reference, and a backup already present.
>
> **The content is identified, and not only plausible.** `saveState()` of the original firmware (`GravityFW/src/Gravity/Gravity.ino`) writes the **bpm at address 0**, and we read **120** there. Then come `bpmModulationChannel`, `bpmModulationRange`, `masterClockMode`, `channels`, and then the 16 sequences `seqA1`…`seqB8`. This layout is what will make the **real CV calibration** recoverable for §10.
>
> ⚠️ **Three traps of the tooling, all found in use, and all the same fault: the tool depended on a state that it did not control.** (1) The dump went out only once, so the capture read the lag of the port buffer and started in the middle of a record. Hence the three copies, which the stability criterion needs anyway. (2) `stty` **does not survive** the close of the descriptor that it configures: the first capture was clean, and the next ones were scrambled at a speed nobody had set. `termios` now configures the port explicitly. (3) An upload **cannot synchronise while the board transmits**: avrdude reads the stale bytes as an answer, and it reports `not in sync`. To flush the buffer **is not enough**, because bytes arrive *between* the flush and the synchronisation. The script therefore **waits for the silence**: 2 s of inactivity, with a ceiling of 45 s. Remember this beyond the tool: to open a `/dev/cu.*` **resets the board**, so every measurement on the serial port starts with a restart.
>
> **The project sets the ISP paths aside, and here is the reason.** A USBasp, 5 to 10 €, or an Arduino in "Arduino as ISP" would read the EEPROM. But the ISP bus occupies D11/D12/D13, and the Rev 2+ pinout puts a **trigger output on D11** and the **SHIFT button on D12**. The programming bus would therefore carry an output driver and a pull-up resistor. That works often, it fails sometimes, and it is hard to diagnose. The firmware path does not have this problem.
>
> ⚠️ **Consequence for §10, and the distinction is exact: the calibration data is RECOVERABLE, and the calibration is NOT APPLIED.** The backup of 2026-08-21 holds the calibration of this module, and `docs/open-risks.md` line 17 closed on it. The data is therefore out of the EEPROM and readable. What does not exist is the path that applies it. `main.cpp` configures `CvSampler` from `gravity.cv1.GetCalibrationLow()` and `gravity.cv2.GetCalibrationLow()`, so from the defaults of libGravity, `CALIBRATED_LOW = -566` and `CALIBRATED_HIGH = 512`. The codec persists `Preferences::cvCalibration`, and **no other code reads that field**: `src/domain/Persistence.cpp` lines 76 and 91 are its only readers. libGravity holds **no** notion of EEPROM, and that is verified on the source of the pinned commit. ⚠️ **This paragraph said the calibration was out of reach, and it pointed at line 17 as an open item.** Line 17 closed on 2026-08-21. Do not read this paragraph as a working calibration: nothing applies the stored value. ✅ **This changed on 2026-11-10 with lot 14.** `main.cpp` now configures `CvSampler` with `Preferences::cvCalibration` at each start, and `CALIBRATE CV INS` on the settings page writes that value (§12.1). The low and high points still come from the defaults of libGravity.
---
## 3. Software base and architecture
The project develops the firmware **from `libGravity`**, and it does not restart from the original Sitka firmware. That firmware stays a behavioural reference.
```javascript
libGravity (hardware + clock)
   ↓
Hardware Integration / Adapters
   ↓
FlexSeq Domain
   ├── Pattern            (content: 36 steps and 1 ratchet per step)
   ├── PatternBank        (16 shared patterns)
   ├── SequencerEngine    (masterPhase, state per channel)
   ├── Transport          (clock/MIDI → the engine)
   ├── TriggerSequencer   (onset and active step → trigger)
   ├── Musical Grid        (SUBDIV; graphical measure separation)
   ├── CV Mapping / Reset
   ├── UI Logic
   └── Persistence API
```
The domain is **testable without hardware**: the native tests and the simulator exercise it. The conversion from the clock to the logical progression belongs to **Transport**, and not to the Sequencer Engine.
---
## 4. Features kept
6 Multi-Mode Channels · Clock Mode · Random Skip Mode · 2 CV Inputs · External Clock · internal BPM · MIDI through the MIDI Expander · Expansion/Connectivity · Settings · CV Calibration. The project does not modify the MIDI Expander and the Expansion Header.
### 4.2 The channel modes — OMISSION CORRECTED on 2026-08-22, RAISED TO FOUR on 2026-08-23
⚠️ **This section describes three modes, and it is exact.** It counted four from 2026-08-23 to 2026-09-07: `GATE` came from `1.2-dev`, and `SWING` became a parameter of `SEQ` and not a mode. **The amendment of 2026-09-07 in §5.0 sets both aside for the Flash budget, and it reserves their room in the record of a channel.** Read that amendment before you bring either one back.
⚠️ **FlexSeq implemented no mode at all.** The owner found it **on the module**: the screen showed only `SEQ`. This was not a layout difference. The three modes did not exist in the domain, and `UiController` assumed in silence that the six channels are sequencers. §4 listed them all the same. **An omission, and not a decision.**
Constraint set by the owner: **keep every original feature, and extend `SEQ` only.**
**Facts read in the original firmware** (`GravityFW/src/Gravity/`, source #4):
- `byte mode; // 0 CLK, 1 RND, 2 SEQ`, and the **factory default is `CLOCK`** for the six channels, with `subDiv` at one;
- **`OFFSET`**: it fires when `channelPulseCount == offset`. This is a phase shift **in pulses** inside the cycle of the channel, and the screen shows it as `offset/pulsesPerStep`;
- **`SKIP CHANCE`**: `random(10)+1 > randAmount`. ⚠ **Two distinct bounds, found on 2026-08-23**: the original interface clamps the **stored** value to **9** (`Interactions.ino:157-161`), so 0 % to 90 %. The **generation** clamps `random + randMod` to **10** (`Gravity.ino:479-483`), so only the CV modulation reaches 100 %. FlexSeq let the user set 10 directly until 2026-09-06. **The owner settled on the cap of 9** (§16), and the decision is **applied since 2026-09-06**: `MAX_SKIP_CHANCE_SETTING` is 9 and bounds the interface, `MAX_SKIP_CHANCE` stays 10 and bounds the engine, so the effective value keeps 10 through the CV;
- **`SEQ` plays hardcoded 1/16 steps**, and the original SEQ screen exposes **no** SUBDIV. To expose it is a deliberate FlexSeq divergence (§6.1).
**Decided by the owner on 2026-08-22**: the three modes receive **a field AND a behaviour** at once, and not an inert field. `CLOCK` gives one trigger per step at the position `offset` · `RANDOM` gives one trigger at the position 0, skipped with the probability `skipChance/10` · `SEQ` keeps the current behaviour. The pseudo-random generator takes a **fixed seed**: the original does not seed, so its behaviour repeats from one start to the next.
State: **implemented on 2026-08-23**, in C++ and in TypeScript (lot 9). What is missing is the access. No `MODE` field exists in the interface before lot 11, so a module flashed today plays **six clocks and no pattern**. The domain is correct, and the interface does not reach it yet.
Three facts established at the implementation, and they belong to the behaviour of the module:
- **Only `SEQ` reads the bank.** `CLOCK` and `RANDOM` ignore the content of the pattern **and its ratchets**. In the original, the path of the sequencer is a branch separate from the path of the clock. A ratchet set on a channel in `CLOCK` is therefore inert, and it becomes active again when the channel returns to `SEQ`.
- **At `offset = 0`, the trigger IS the step boundary.** The position 0 and the boundary are the same instant, and to treat them separately would emit two triggers per step. The boundary emits it in that case, and the crossing of the offset emits it in every other case. This also lets a grouped `advance()` count every crossing that it steps over.
- **The offset is clamped to `ticksPerStep - 1`**, and that holds when the rate changes, as it does in the original. An offset **exactly equal** to the duration of the step would never be reached, and the channel would stay silent.
The draw of `RANDOM` is spent **once per onset**, in `TriggerSequencer::update()`, which runs right after `advance()`. The generator is a 16-bit xorshift with a fixed seed. A **golden vector of five values** is asserted on both sides, so C++ and TypeScript cannot diverge in silence.
Measured AVR cost: RAM +32 B, Flash +310 B. `WORKPLAN.md` holds the breakdown of the rest, lots 10 to 14.
### 4.1 Persisted preferences of the original — to take over (found on 2026-08-22)
The settings screen of the original firmware (`Interactions.ino`, `displayScreen == 2`) exposes **three** preferences, and `saveState()` stores all three in the EEPROM. FlexSeq must take them over instead of freezing them. Without that, a module whose owner changed one of them behaves differently under FlexSeq:
- **`rotateScreen`** — the logic is inverted: `false` gives `U8G2_R2`, and `true` gives `U8G2_R0`. FlexSeq writes `U8G2_R2` **hardcoded**. This is compatible while the preference is `false`. A module that switched it would show FlexSeq upside down. **To expose in the UI (§12).**
- **`reverseEnc`** — the direction of rotation of the encoder. **This is not a defect of libGravity**: the direction depends on the wiring of the two pins. Each library exposes the setting (`Encoder::SetReverseDirection(bool)` on the libGravity side, `false` by default and never called). Their defaults are **opposite**: found on the module, FlexSeq decrements on a turn to the right where the original increments. FlexSeq must therefore call `SetReverseDirection(true)` **to behave like the original by default**, and it must expose the setting. Tracked: `docs/open-risks.md` line 21.
- **`calibrateCVs()`** — the "CV Calibration" above. It is necessary although the converter is digital. The input analogue stage puts 0 V at the jack away from the middle of the scale. The divider, the offset and the tolerances of the resistors cause that. Measured on the module on 2026-08-22: FlexSeq reads **-27 / -28** at rest with nothing connected, so about 0.27 V of systematic error, and it agrees between the two inputs. The original stores one `uint16` per input. libGravity models it another way (`low` / `high` / `offset`), so the two formats do not transpose directly.
**EEPROM layout of the original, established on 2026-08-22** by a read of `saveState()` and verified on a real dump: `bpm` (1 B, address 0) · `bpmModulationChannel` (1) · `bpmModulationRange` (1) · `masterClockMode` (1) · `channels[6]` (a struct of 9 bytes, so 54, address 4) · `seqA1`…`seqB8` (16 × `bool[16]` = 256, address 58) · `CV1Calibration` and `CV2Calibration` (a `uint16` each, addresses 314 and 316) · `rotateScreen` (318) · `extClockPPQN` (319) · `reverseEnc` (320). **The address 1023 carries `memCode`**, which `loadState()` compares to `'D'` before it accepts the content. That byte is the version guard of the original, and it serves as a **proof of decoding**: a layout rebuilt wrongly does not make it come out right. This layout makes the 16 patterns of the original **importable** if §11 decides so. That would be a product decision, and nobody has taken it.
---
## 5. Trigger Sequencer — the main evolution
### 5.0 REVIEW OF THE REFERENCE VERSION — DECIDED on 2026-08-23
> **This section supersedes five earlier decisions.** They stay written where they were, and they are marked, so that the reasoning stays readable.
**The behavioural reference is `main` @ `40d4aac`** (2026-03-10, "clean up and going public"), the public firmware. The branch **`1.2-dev` @ `f7b2150acf`** (2025-03-11) is **older and never merged**. It serves as a **catalogue of candidate features**, with no normative value. `docs/original-1.2-dev-features.md` holds the inventory, verified line by line.
⚠️ **POINT 1 IS SUPERSEDED on 2026-09-15**, by the amendment of that day below: the patterns are **shared** again, in one bank in RAM. The text below is the state from 2026-08-23 to 2026-09-15.
**1. Patterns: a template / instance model.** The 16 patterns are **templates stored in the EEPROM**. A channel in `SEQ` loads a template, and it then works on a **local copy in RAM**. To edit that copy affects neither the template nor the other channels. To load the template again overwrites the copy.
- **A1–A8 are frozen**: factory content, and the rule `index < 8` refuses an edit, with no extra byte.
- **B1–B8 are free**: empty at the start, and editable.
- **The factory content is the content of the original, and it is in place since 2026-08-24.** The eight patterns come from `Gravity.ino:83-90`: content on the steps 0 to 15, and silence above. They live in a PROGMEM table of eight 16-bit masks. The firmware seeds them when the persistence finds no valid image, which means a first start or an unknown format. Lot B will seed the EEPROM templates from the same table. **Without that content, the rule `index < 8` froze eight empty slots**: it removed half of the bank and it gave nothing. Measured cost: RAM +0 B, because the table is in PROGMEM and the bank stays in `.bss`, and Flash +78 B. Three independent derivations verify it: literal step lists in the assertions, masks computed by hand, and then a decoding of the table compared to the `.ino`. 8/8 identical, and B1–B8 confirmed empty. `setLowStepMask()` writes the masks, in one block over the first 16 steps: 16 calls to `writeStep` per pattern cost 104 bytes of Flash more. Measured on 2026-08-24. The TypeScript mirror carries the same surface, so that the two languages keep the same contract.
- **Memory consequence, with the figures of 2026-08-26.** The resident bank of 16 patterns leaves the RAM. It weighs **368 bytes** (16 × 23), and six instances weigh **138** (6 × 23), so the arithmetic gives **230 bytes of theoretical difference**. ⚠️ **230 is the theoretical net of the coexistence, and not the measured gain of the removal lot.** Measured on 2026-08-30: B4b.7 returns **370 B** against the firmware that entered it, at 1708 B. The 138 B of instances were already paid since B4b.3, and the pointer field `bank_` adds 2 B. ⚠️ **The figure of 230 is not a measurement of freed RAM.** The criterion stays the **AVR measurement**, and that measurement was not possible yet: the version 3 codec was declared and not called until 2026-08-28, so the linker removed it entirely from the binary. The RAM and Flash drift measured **0 / 0** on 2026-08-26. **The real figure was read at the activation, on 2026-08-28: Flash +2 bytes.** The linker dropped the version 2 image in exchange: `avr-nm` finds `PersistentImageV3` and no `PersistentImage::` symbol any more. The firmware therefore carries **one** image implementation, which explains a net cost close to zero. On the EEPROM side the figures are exact and computable: **384 bytes of templates** and **138 bytes of instances**, so 522 bytes for the patterns inside an image of 588. See §11.1. ⚠️ **The values "~144 bytes returned" and "256 bytes consumed", written here until 2026-08-26, came from the 32-step version.** They also came from a model with no stored length.
**2. Pattern: 36 steps, and one nibble per ratchet.** 5 bytes of steps, 18 bytes of ratchets, `sizeof(Pattern) == 23`.
⚠️ **A distinction not to confuse, decided on 2026-08-23, with the figures updated on 2026-08-26.** The length is **not** in the `Pattern` structure in RAM, because the channel already carries its `effectiveLength`. It is in the **EEPROM record of the template**, which therefore holds **24 bytes**: 23 of content plus 1 of length. `sizeof(Pattern)` stays at **23**.
⚠️ **The values 21 and 20, written here until 2026-08-26, came from the 32-step version.** The distinction itself does not change: the length is a fact of **storage**, and not of content. That is also why the **instance record** does not carry it: 23 bytes, the content alone. The channel that plays the instance already carries its effective length.
The project preferred the nibble to a 3-bit field **after** the template model took the bank out of the RAM. Only 6 resident instances stay, instead of 16 patterns, so the 4 extra bytes per pattern cost 24 bytes of RAM out of 321 available. The compact field would have cost 50 to 150 bytes of Flash out of 534. **The Flash is the constraint, and not the RAM.** ADR 0007.
**3. LENGTH: per channel, and the template stores it.** To load a template gives the channel **the length recorded in the template**. The channel can then edit it, and that length belongs to the channel.
The **deduction** — the last non-empty step plus one — now serves **one case only**: an empty slot that receives content for the first time.
**Why the template stores it now.** The template did not store it, to save RAM, while the bank was resident. The templates live in the EEPROM, so a length costs **0 bytes of RAM** and 16 bytes of EEPROM. And without it, the recording feature of §5.0 point 10 **would lose the length at every round trip**: a channel of length 20 whose active steps stop at the 5th would come back at 5.
Three states of a step, and one stored bit:
<table header-row="true">
<tr>
<td>Render</td>
<td>State</td>
<td>Counts in LENGTH</td>
<td>Storage</td>
</tr>
<tr>
<td>a filled square</td>
<td>active</td>
<td>yes</td>
<td>bit at 1</td>
</tr>
<tr>
<td>a hollow square</td>
<td>inactive, a **rest**</td>
<td>yes</td>
<td>bit at 0</td>
</tr>
<tr>
<td>`  • `</td>
<td>absent from the pattern</td>
<td>**no**</td>
<td>nothing: it is `index >= length`</td>
</tr>
</table>
A `•` is always a **tail**, and never a hole in the middle.
**4. Channel modes: four, and not three.** `CLOCK`, `RAND`, `SEQ`, and **`GATE`** taken from `1.2-dev`. GATE holds the output high over a **percentage of the step**, instead of sending a fixed pulse. It is the only mode whose output is not a trigger of constant width.
**SWING is not a mode.** It is a **parameter of `SEQ`**: a delay of the steps of **odd** index, from **0 to 49 %** of the duration of the step. It is **capped by the real resolution** of the current step. `ratchetFitsStep()` already refuses the ratchets that cannot be played, in the same way. ⚠️ **A deliberate divergence**: the SWING mode of `1.2-dev` disappears, and its effect stays. FlexSeq applies that effect to the pattern and to the rate of the channel, and not to fixed sixteenth notes.
**Set aside: the 7th channel** of `1.2-dev`, which turns the clock output into a channel. FlexSeq keeps that output for the expander.
**5. Gestures.** `SHIFT` + `PLAY` **mutes the channel**, a feature of `1.2-dev`. **RECORDING moves to `SHIFT` + a short press**, which was free. This choice sets aside a long press on `PLAY`, whose handler runs **on the release**: a `PLAY` held for 750 ms would have armed RECORDING instead of starting the transport.
**6. Tab bar: nine tabs and one indicator — IMPLEMENTED on 2026-09-09, lot 16E steps 1 to 3.** ⚠️ **THE BAR HOLDS EIGHT TABS SINCE 2026-09-14**, the third amendment of the day having removed the `PATTERNS` tab. Eight slots make 96 px, and the indicator keeps its place at `x = 121`. Read the rest of this point as the state of 2026-09-09. `clock · 1 2 3 4 5 6 · PATTERNS · CONF`, and then the **transport indicator flush right**. The slots are **12 px**, the value of the original firmware (`xWidth = 12`, `UI.ino:238`). Nine slots make 108 px, and the indicator sits at `x = 121`, so the geometry of the original holds as it is. ⚠️ **This line said 12.9 px until 2026-09-06**, a value derived by a division and never read from the original. The owner settled on 12 px on 2026-09-06.
- the indicator is **fixed**: ▶ when running, ■ when stopped. No blinking, so that the main screen holds no element that varies with time. That is what lets it redraw almost never;
- ⚠️ the redraw trigger must watch the **run state**, and not only the revision counter. A **MIDI Start** goes through no gesture, and the indicator would lie;
- ⚠️ **THE GLYPH OF `CONF` IS NOT A COGWHEEL, and this line said a 7×7 cogwheel until 2026-09-09.** §12.1 decision 4 superseded that shape on 2026-09-04, and this line kept the old one. The glyph is **two sliders**. The owner chose the size on 2026-09-09: **7 px wide and 5 px high**. Two bars run the full width of the glyph. Each bar carries one knob, above the first bar and below the second. The filled square of before reads as a stop indicator, which the owner verified on the module. To leave it two slots away from a real indicator would bring the ambiguity back, side by side;
- the glyph of **PATTERNS is a small grid of steps**, two rows of three dots in 7×5 px. ⚠️ **THIS GLYPH IS REMOVED since 2026-09-14**, with the tab it named. The bullet stays because the next one derives the size of the `CONF` glyph from it. ⚠️ **A DOT IS ONE PIXEL, and it was two pixels high until 2026-09-09.** Six dots of 1×2 make three broken vertical bars. They do not read as a grid. The owner read that on the render of the pixel mirror. The two rows of dots sit on the rows 58 and 62. ⚠️ **This line said 58 and 61 for one commit**, before the render was read: on 58 and 61 the glyph floats 1 px above the bottom row. On 58 and 62 it shares the bottom row with the digits, and it fills the 7×5 box this line declares;
- **every glyph of the bar lives in the band of the digits, the rows 58 to 62.** No glyph of the bar is 7 rows high. ⚠️ **An alignment on the bottom row is NOT needed, and a measurement says why.** The firmware embeds the `velvetscreen` font of the original, 436 bytes, identical byte for byte. The clock of the original is the character `w` of that font, and it is 5 px by 5 px. Play is `r`, 3 px by 5 px. Stop is `t`, 5 px by 5 px. The original draws the three of them on one baseline (`UI.ino:238`, `:263` and `:266`).
- ✅ **What the three steps cost, measured on `tools/memory-baseline`**: the nine slots and the band of the glyphs RETURN **88 bytes** of Flash, the three glyphs RETURN **32** more, and the indicator with its redraw trigger costs **72**. Flash goes from 28092 to **28044**, and RAM from 1501 to **1503** — one byte for the run state in the screen model, one for the state of the trigger. The stack peak does not move: **201 bytes**, with 6 of 6 watched vectors entered.
**7. Tempo aligned on the original, and the pulse kept.** `MIN_TEMPO` moves from 30 to **20**, and `MAX_TEMPO` from 300 to **200**. The pulse **stays at 5 ms**.
The original has 20–200 **and** 12 ms. The project takes its range, and not its width, and the arithmetic justifies that. At 200 BPM in `x24`, a step lasts 12.5 ms, so a pulse of 12 ms would fill **96 %** of it. That is a square signal, and not a trigger. With a triplet at that rate, the sub-onsets are 2.8 ms apart, and 12 ms would cover all of them. The original can afford it: it runs at 24 PPQN and it has no ratchets.
A side gain, since the acceleration of the encoder disappeared: **180 detents** to cross the range instead of 270.
**8. A grid of 36 steps on the screen — IMPLEMENTED on 2026-08-30, lot F.** 3 rows of 12, all full, so 36 slots and no dead one. The column pitch and **the size of the glyphs do not change**, because legibility comes first. **The footer disappears from the EDIT screen**, as it does in the original. Row centres: **18, 36 and 54**, a spacing of 18 px unchanged, and the last pixel of the grid at **63**.
⚠️ **THE ROW CENTRES ARE 20, 37 AND 54 SINCE 2026-09-09, and the spacing is 17 px.** The first row goes down by 2 px. The gap under the rule of the header then goes from one empty line to three. The 2 px come back from the spacing, 18 px to 17 px. **The reason is measured**: the bottom of the grid sat exactly on the last row of the screen. A block move of the three rows would push the ratchet digit of the third row off the screen. The last centre does not move, so the last pixel of the grid stays at 63.
⚠️ **Two vertical levers had been identified to free the space**: to raise the title line, and to reduce the space between the glyph and its ratchet digit. **The chosen geometry needed neither of them**: the removal of the footer is enough. The title keeps its baseline at 7, so it keeps its single band, and `DIGIT_DY` stays at 5. The two levers stay available for a future need, and they do not describe the implementation.
**9. The PATTERNS tab.** The edit of the templates lives in its own tab, with an audition through **CHAN 1**. It **reuses `LEVEL_EDIT`**, so there is no fourth interface level, with another pattern source and another title. ⚠️ **AMENDED on 2026-09-13, see the amendment below.**
**10. The copy goes both ways.** From the PATTERNS tab, an **occupied** slot **loads** into a channel, and an **empty** slot receives the pattern of a channel. It is the same screen and the same selection, so there is **no new gesture**. The budget of nine gestures is full. ⚠️ **AMENDED on 2026-09-13, see the amendment below.**
- an **occupied** slot can be overwritten, after a confirmation on the screen (**decided on 2026-08-26**). "Empty" is computed: the 36 inactive cells;
- **A1–A8 refuse** the write, as they do everywhere else;
- the write holds 24 bytes, so about 82 ms spread by the persistence scheduler.
**AMENDMENT OF 2026-09-07 — two features are set aside, one is deferred, and the room of the three is reserved.**

**A decision of the owner.** It supersedes point 4 above. It sets nothing aside for good, and the paragraph on the reserved room says at what price each one comes back.

⚠️ **SUPERSEDED IN PART on 2026-11-21: SWING returns, see §6.3.2. `GATE` stays set aside.** **What is SET ASIDE, and leaves the specification:** **SWING** · the **GATE** mode. To bring either one back is a **new product decision**, and it comes to this section.

**What is DEFERRED, and stays a requirement:** the **mute** per channel. ⚠️ **The difference is not one of wording.** The mute stays in the specification and point 5 above stays exact: `SHIFT` + `PLAY` mutes the channel. Only its delivery waits, and it waits for a lot and not for a decision. Its cost stays owed in the budget: **to defer saves nothing, it only moves the moment of the spend.**

**Why: the Flash budget.** Measured on 2026-09-07: **2013 bytes** stay before the 98 % guard, against **1990 to 4030 bytes** estimated for the work that remains, the margin at the bottom of that range being 23 bytes. **After this amendment the work that remains is 1740 to 3480 bytes**, the mute included, so the margin at the bottom becomes **273 bytes** and the worst case still lacks 1467. Every saving the firmware could give has been taken, and lot S3 measured that there is nothing more to take without giving something up.

**Why these three, and not others.** They are the only three that do not come from the published original. `main` @ `40d4aac` is the behavioural reference of this project, and it holds none of them: they come from `1.2-dev`, a branch that is older, that was never merged, and that the module most likely never ran. **To set SWING and GATE aside moves FlexSeq towards its reference, and not away from it.** ⚠️ **That argument does not carry the mute, and that is why the mute is only deferred.** The mute changes no musical behaviour and it costs one bit: it is a convenience of use, not a divergence from the reference. The owner kept it as a requirement on 2026-09-07.

**The estimated saving is 250 to 550 bytes** — SWING 150 to 300, GATE 100 to 250. ⚠️ **The mute is not in that sum**, because a deferred requirement is still owed: its 20 to 80 bytes stay inside the work that remains. ⚠️ **It is an estimate and not a measurement**, and the three lots delivered so far each cost more than their own estimate, from 2.7 to 12 times. `WORKPLAN.md`, section `RM.16`, holds the table and that measurement.

**What stays true in spite of this amendment:**

- FlexSeq holds **three** modes, `CLOCK`, `RAND` and `SEQ`, as the original does. §4.2 describes three modes, and it is exact again;
- **`SHIFT` + `PLAY` stays assigned to the mute**, and it does not become free. Point 5 above is untouched. RECORDING stays on `SHIFT` plus a short press, and the reason holds on its own: the handler of a long press runs **on the release**, so a `PLAY` held for 750 ms would arm RECORDING instead of starting the transport;
- the trigger keeps a **constant width**. GATE was the only mode whose output was not a trigger.

**THE ROOM IS RESERVED, and this half of the amendment costs zero bytes.**

The record of a channel holds nine bytes (§11.1). The ranges of the stored values leave bits free. Read on `src/domain/Persistence.cpp` on 2026-09-07:

```text
byte 3   separation      0, 2, 3, 4, 6      5 bits free
byte 4   mode            0 to 2             6 bits free
byte 6   skip chance     0 to 9             4 bits free
```

⚠️ **No lot may take these bits for another purpose without amending this paragraph.** They are a shared and finite resource, and nothing else reserves them. A lot that consumes them in passing makes the three features below cost a change of format.

- ⚠️ **AMENDED on 2026-11-21 by §6.3.2: the swing takes the six free bits of byte 4, and the bit of the mute moves to bit 7 of byte 3.** **The mute takes ONE bit of byte 4**, and that bit is **reserved for it**. Its delivery costs no growth of the record, no change of version, and no return to the defaults. It costs what it would cost today. Being deferred and not set aside, it needs **no decision** to be built: a lot suffices;
- **SWING and GATE do not both fit at full resolution.** SWING asks for a value from 0 to 49 %, so six bits, and GATE asks for a length of gate. The mode value of GATE is free — two bits already hold 0 to 3. ⚠️ **The packing is NOT decided**, and this amendment does not decide it. Two routes exist, and the lot that brings them back chooses: **lower the resolution** so that the values fit the free bits · or **grow the record by one byte per channel**, which takes the image from 588 to 594 bytes and **changes the version**.

⚠️ **A change of version returns the user state to the defaults, as long as no migration exists.** The project has written none: the move from version 2 to version 3 refuses a valid old image and takes the defaults (§11.1). For someone who uses the module, that means the patterns and the settings written inside FlexSeq are lost at the update. To write a migration is possible, and it is a lot of its own.

**To re-read before you build the mute, or bring SWING or GATE back:** this amendment, points 4 and 5 above, §11.1 for the format, and `WORKPLAN.md` section `RM.16` for the budget of the day.

**What this amendment does NOT claim:** it does not claim the cut is enough — it returns 250 to 550 bytes of the 2017 that the worst case lacked, and 1467 are still missing · it does not abandon SWING and GATE, it states the price of each return · it does not defer the mute for ever, and it removes nothing from point 5 · it does not decide the packing of SWING and GATE · and it changes no behaviour of the firmware today, because none of the three was ever written.

**AMENDMENT OF 2026-09-13 — the PATTERNS tab edits the eight writable slots, and the load of a template into a channel moves to the channel tab.**

**Decisions of the owner, taken during lot 16E step 4.** They supersede points 9 and 10 above on three lines, and they leave the rest of both points exact.

**1. The PATTERNS tab shows `B1` to `B8`, and those eight only.** It is the workshop of the writable templates. `A1` to `A8` never appear there, so the tab never has to explain a slot that refuses every edit.

**2. A channel in `SEQ` selects among the sixteen, `A1` to `A8` and `B1` to `B8`, and the load of a template into a channel happens there.** The load asks for a **deliberate action**: a rotation alone never loads. ⚠️ **The exact gesture is NOT decided, and it belongs to step 5 of the lot.** Two constraints bear on it: the budget of nine gestures is full, and `SHIFT` plus a short press is reserved for RECORDING by point 5 above.

⚠️ **Without that move the eight factory patterns would become unreachable, and three facts of the code establish it.** The `PATTERN` field of a channel changes the displayed number and loads nothing (`src/domain/UiController.cpp:354`). The only load the specification gave started from the `PATTERNS` tab. And a valid image is restored at boot, the sixteen templates being seeded only when the format is unknown (§11.1). A tab that showed the writable slots alone would therefore write `A2` to `A8` into the EEPROM once, and leave them out of reach for ever.

⚠️ **And a load destroys what the channel had edited**, which point 1 above already states: to load a template again overwrites the local copy. The deliberate action is what keeps that destruction out of reach of one detent.

**3. The editor is the `EDIT` screen, with two changes in its header.** The title reads `TEMPLATE B3`. The header field is **`LENGTH`** instead of `SEP`: the measure separation belongs to the channel and no template record carries it, while the template record **stores a length** on its 24th byte and nothing else in the module can set it. ⚠️ **`LENGTH` takes its own position in the header, and the position of `SEP` does not move.** A `SEP` value holds one digit and a `LENGTH` value holds two, so the geometry of `SEP`, which a `static_assert` bounds against the right edge of the screen, cannot carry it.

**4. The audition takes channel 1 into `SEQ`, and gives it back what it had.** Entering the editor saves the mode and the base length of channel 1, then sets `SEQ` and the length of the template. Leaving restores both. A channel in `CLOCK` or in `RANDOM` reads no pattern, so without this the audition would produce nothing that resembles the template, and the factory default of a channel is `CLOCK`. ⚠️ **Accepted consequence: a power cut during an edit leaves channel 1 in `SEQ`**, the periodic scan of the persistence writing the mode. The repair is one gesture. `docs/open-risks.md` tracks it.

**5. Leaving the editor writes the template, and only when something changed.** The editor holds one bit that says so. It spares the EEPROM the 24 bytes of a record that nobody touched.

**6. The tab holds two fields**: the slot, which carries `FREE` or `USED`, and the entry into the editor. The shape is the one the `CLOCK` tab already has, so the screen gains no new layout.

**What stays exact in points 9 and 10:** the editor **reuses `LEVEL_EDIT`**, so there is no fourth interface level · the audition goes through **channel 1** · "empty" is **computed**, the 36 inactive cells, the ratchets ignored · **`A1` to `A8` refuse the write** · the write holds **24 bytes**, about 82 ms spread by the persistence scheduler · and **no new gesture** is invented for the tab itself.

**What this amendment does NOT decide:** the gesture that loads a template into a channel · the destination selector, the confirmation window and the `SAVE` button of §12.9, which stay with step 5 · and the change flag of §12.9 point 5, which serves that button and not the editor.

**AMENDMENT OF 2026-09-13 — the shape of the two screens, after the owner read them on the module.** It supersedes points 6 and 3 of the amendment above, and it leaves the rest exact.

**6bis. The `PATTERNS` tab takes the three lines of the original, as a channel in `SEQ` does.** The name of the slot is the **big value**, its label is `PATTERN`, and `EDIT` is the single line on the right. ⚠️ **`EDIT` is the only selectable line**, so the slot changes through `SHIFT` plus a rotation from the tab bar — the gesture that already changes the pattern of a channel. The two framed fields of the first shape are gone.

**6ter. The state of a slot is a square of 5 px beside `PATTERN`, and its meaning follows the grid.** It is **hollow** when the slot is free and **filled** when it holds something, which is what those two shapes already mean on every step of the editor (point 3 above). ⚠️ **The owner first proposed the opposite mapping and changed it** when the contradiction with the grid was named. The words `FREE` and `USED` are gone: the square sits under the big value, where no cursor stops, so the state stopped being a line one can select.

**3bis. The value of an open header field renders inverted, white on black.** It held a thin frame, which left 2 px around a glyph of 5 in a band of 8. The owner read it illegible on the module, on `SEP` first and then on `LEN`, both on 2026-09-13. ⚠️ **The two headers follow the same rule, by a decision of the owner**: a length holds two digits where a measure separation holds one, so the frame was tighter on `LEN`, and the owner chose homogeneity over two rules.

**AMENDMENT OF 2026-09-13 (second one of the day) — the gesture that loads a template, and the silence of the editor.** It adds to point 1 and it adds point 11. It supersedes nothing.

**1bis. `LOAD` and `SAVE` are two values of ONE field, and that field is the big value of a channel tab.** ⚠️ **THIS REPLACES A FIRST WORDING OF THE SAME DAY**, which made `SHIFT` plus a rotation load on every detent. That wording contradicted point 2 above — "a rotation alone never loads", and "the deliberate action is what keeps that destruction out of reach of one detent" — and it is withdrawn.

The gesture that names a template does not change: `SHIFT` plus a rotation moves the number from `A1` to `B8`, and it loads nothing. What changes is that the **cursor can now stop on the big value**, which carries that number and the label `PATTERN`. A short press **opens** the field, a rotation moves between `LOAD` and `SAVE`, and a short press **runs** the action. No gesture is invented: to open a field, to turn inside it and to validate is what every other field already does.

**The field exists on a channel in `SEQ` only.** The other two modes read no pattern, and `EDIT` is already reachable from `SEQ` alone, by the decision of 2026-09-05.

**The big value is the FIRST position of the cursor**, by a decision of the owner of 2026-09-14: it is the first value to choose before a pattern is edited. The three published indices — `MODE`, `EDIT` and `CONFIG` — move from 0-1-2 to 1-2-3. The gesture probe reads them by name from the domain, so it follows on its own.

⚠️ **A change of mode puts the cursor back on `MODE`.** A channel in `CLOCK` carries `MODE` at position 0, and that position becomes the big value when the channel turns to `SEQ`: the cursor would stay where it is while the field under it changed, and a short press would then open `LOAD` instead of `MODE`. This is the only place in the firmware where a gesture moves what the cursor names, so the controller puts it back.

**A destructive action asks through the FIELD, and not through a window.** A short press on an action that destroys something replaces the label by `SURE`. A second short press runs it. A rotation or a long press cancels. ⚠️ **No screen is drawn and no level of navigation is added**: the field already opens, already turns and already validates, so the confirmation costs a label, a bit and two branches instead of a modal. §12.9 point 3 asks for a confirmation on the screen, and this is one. ⚠️ **The inverted label was weighed and REFUSED**: inversion already means "this field is open", and a second meaning would make the screen ambiguous — the very defect the owner read on the module on 2026-09-13. ⚠️ **THE WORD LOST ITS QUESTION MARK ON 2026-09-14, and the font is why.** This section said `SURE?` until then. `velvetscreen`, the label font of the original, carries NO question mark: the panel of `env:mainscreen` drew `SURE` followed by a blank, and the highlight box was one glyph too wide. The owner chose to keep the word and to leave the font alone, rather than to add a glyph the original never had.

**`SAVE` appears only when the copy has changed**, which is §12.9 point 5 unchanged. On a clean copy there is nothing to publish, so the field carries `LOAD` alone.

**A load that would destroy an edited copy asks first.** Every channel carries a change flag, one bit per channel. **The length of a channel counts as a change**, by a decision of the owner of 2026-09-14: the template record stores a length on its 24th byte, so a channel whose length was edited no longer matches the template it loaded. ⚠️ **The flag rises on the INTERFACE path only.** `setBaseLength()` has seven callers and six of them are not a gesture — the defaults at boot, the entry and the exit of the template editor, and the restoration from the image. A flag raised inside the engine would rise on every one of them. A clean copy loads with no question. A changed copy raises the confirmation window of §12.9 point 3. A successful load clears the flag, the copy being the template again. ⚠️ **The change flag of §12.9 point 5 gains a SECOND role.** It served the `SAVE` button, and it now also guards the load. The amendment above says it serves that button and not the editor, and that stays exact: the template editor carries its own flag, for the template it writes.

⚠️ **THE DESTINATION SELECTOR OF §12.9 DISAPPEARS, and that is a saving.** The destination of a `SAVE` **is** the big value, chosen by the gesture that already chooses it. There is no second screen to draw. ⚠️ **And point 7 of §12.9 becomes true by construction**: the choice of the destination never destroys the edited copy, because turning only changes a name.

**11. The template editor silences the five other channels.** A channel in `CLOCK` emits on every step, so the six of them fire while the transport runs and the audition cannot be heard. While the editor is open, the five other channels send no trigger to their output. ⚠️ **Their mode is NOT forced and no state is saved.** A power cut during an edit therefore changes nothing for them, which forcing the mode would not give. Their pending trigger is consumed and dropped, so nothing fires at once when the editor closes. ⚠️ **This point answers the question the amendment above left open**, and that question is therefore closed.

**Architecture:** ADR 0013 records where the template under edit lives.

**AMENDMENT OF 2026-09-14 — a rotation loads the pattern, and the action field leaves the channel tab.** It supersedes four statements of `1bis` above: the field that opens on a short press, the rotation that moves between `LOAD` and `SAVE`, the big value as the first cursor position, and the destination selector of §12.9 that disappeared with it. The load itself and the change flag stay exact.

⚠️ **THE OWNER READ THE FIELD ON THE MODULE AND FOUND IT TOO COMPLICATED.** To choose a pattern took four gestures: a short press to enter the tab, a rotation to reach the big value, a short press to open it, then `SHIFT` plus a rotation to name the template. ⚠️ **The cause is the model, and not the screen.** The original shares its sixteen patterns, so to select one is to play it. FlexSeq gives each channel a copy (ADR 0006), and a copy must be loaded.

**1ter. `SHIFT` plus a rotation names the template AND loads it.** The gesture keeps its place on the tab bar. On a channel in `SEQ`:

- a **clean** copy: the number moves by one slot, and the template loads at once;
- a **changed** copy: the first detent moves nothing and loads nothing. The label `PATTERN` becomes `SURE`. The next `SHIFT` plus a rotation moves the number in its own direction, and loads it;
- a successful load clears the change flag. The detents that follow therefore load with no question.

⚠️ **The number never moves while the question stands**, by a decision of the owner. The screen therefore always names the template that the channel plays.

**Anything that is not `SHIFT` plus a rotation cancels the question.** A short press, a long press and a change of tab restore the label `PATTERN`. Only the gesture that raised the question can answer it.

**The big value no longer takes the cursor, and `LOAD` and `SAVE` leave the screen.** A channel tab in `SEQ` returns to three cursor positions: `MODE` 0, `EDIT` 1 and `CONFIG` 2. ⚠️ **The decision of 2026-09-14 that gave the big value the first position is withdrawn.**

⚠️ **The rule that put the cursor back on `MODE` DISAPPEARS, and the mutation probe is what established it.** The rule was written for position 0, which the big value took. It is now a no-op, and the proof is an enumeration: the mode changes through `adjustFieldValue(FIELD_MODE, …)`, which is reached only through the field under the cursor. `mainField()` never names `MODE`. So the cursor already sits on `MODE`, which is position 0 in the three modes, and the assignment writes the value it reads. ⚠️ **A first wording of this amendment said the rule stays**, on the ground that position 1 carries `OFFSET` in `CLOCK` and `EDIT` in `SEQ`. That case cannot arise: to change the mode, the cursor must already be on `MODE`. Two mutations of that line went undetected, and they are equivalent mutants.

**Point 2 above is preserved, and that is why this wording stands where the first one fell.** The wording withdrawn on 2026-09-13 loaded on every detent. It put the destruction of an edited copy within reach of one detent. Here a changed copy always asks first. A clean copy holds nothing that the user wrote, so to replace it destroys nothing.

**The six copies count as changed at each boot**, by a decision of the owner of 2026-09-14. The change flag lives in RAM, and no record of §11.1 carries it. A power cut leaves the module unable to tell an edited copy from a clean one. The first detent on a channel therefore asks once per power-up. ⚠️ **This is not a precaution: it is the truth.** The module does not know. Two other routes were weighed and refused — to accept the loss, and to compare the copy to its template at the detent. The second needs the service that reads the EEPROM, and its price is not measured.

**`SAVE` leaves the channel tab, and the divergence it carried closes.** The field offered a value that a short press did not run, `SAVE` being out of lot 16E. ⚠️ **No interface writes a channel copy into a template**, which was already true.

⚠️ **The destination selector of §12.9 is an OPEN question again.** `1bis` closed it by making the destination the big value of a channel tab. That field is gone, so the detailed design of `SAVE` returns to lot E, where §12.9 already places it.

⚠️ **One fact of point 2 above is OVERTAKEN.** Point 2 says that the `PATTERN` field of a channel changes the displayed number and loads nothing. That was true, and `1ter` makes it false. The decision of point 2 is not re-opened here: the `PATTERNS` tab keeps its sixteen slots.

**AMENDMENT OF 2026-09-14 (second one of the day) — the pattern is chosen in its own field, and a destructive load asks `YES` or `NO`.** It supersedes `1ter` above **in full**. The load itself, the change flag and point 2 stay exact.

⚠️ **THE OWNER REFUSED `1ter` AFTER READING IT ON THE MODULE.** A rotation that loads leaves no moment to look at what is about to be played, and the question it raised offered no visible answer. The field comes back, and it carries the NAME of the template instead of an action.

**1quater. The big value opens on the template name, and a short press loads it.** On a channel in `SEQ`:

- the cursor stops on the big value, which is the FIRST position. `MODE`, `EDIT` and `CONFIG` follow at 1, 2 and 3;
- a short press OPENS the field, and the name of the template is framed;
- a rotation moves through the sixteen templates, `A1` to `B8`, and it stops at both ends. It changes what the screen SHOWS and nothing else: the channel keeps playing what it had;
- a short press LOADS the displayed template into the channel, and closes the field;
- a long press closes the field and restores the name of the template that the channel plays.

⚠️ **THE QUESTION `SURE` IS REMOVED since 2026-09-15**, by the amendment of that day: a load destroys nothing when nothing is copied. The four paragraphs below describe the state of 2026-09-14.
**A load that would destroy an edited copy asks first, and the answer is a choice.** The label of the big value becomes `SURE: NO`, and the big value keeps showing the template that would be loaded, so the question names what it is about. A rotation switches the word to `SURE: YES`, and a short press runs the word that is shown. **`NO` comes first**, by a decision of the owner: one short press too many must destroy nothing. A short press on `SURE: YES` loads. A short press on `SURE: NO` closes the field and restores the name of the template that the channel plays.

⚠️ **ONE WORD AT A TIME, AND THAT IS A MEASUREMENT.** A first wording of this amendment showed both words, `SURE: YES / NO`, with the selected one inverted. It needed a drawing in four pieces, and it measured **372 bytes of Flash against 64**. The image reached 99.8 %, with 76 bytes before the linker refuses, which is not shippable. The owner chose the single word on 2026-09-14, with the two figures in view. **The gesture does not change**: turn to change the answer, press to run it, and `NO` comes first.

⚠️ **THE ALERT SITS UNDER THE NAME OF THE PATTERN, and the large font never writes it** — a decision of the owner of 2026-09-14. The name keeps its place and its size, so the question always names the template it is about, and the alert takes the line of the label, one row below.

⚠️ **AND THE FONT COULD NOT WRITE IT ANYWAY.** `stkL`, the large font of the original, carries twenty-one glyphs: `x`, `%`, `/`, the ten digits, and `A B D E I M T X`. It can draw neither `YES` nor `NO`. `velvetscreen` carries the twenty-six capitals, so the question goes where the label goes.

⚠️ **THE STRING CARRIES NO QUESTION MARK**, for the reason already recorded on 2026-09-14: `velvetscreen` has none. `SURE: YES / NO` is the exact string.

⚠️ **WITHOUT SUBJECT since 2026-09-15**: there is no copy and no change flag any more. **The six copies count as CLEAN at each boot**, by a decision of the owner of 2026-09-14. The change flag lives in RAM, and no record of §11.1 carries it. ⚠️ **The accepted consequence is named**: after a power cut, the first load of a channel destroys an edited copy without asking. The owner weighed the other route — to count the six copies as changed at each boot, so one question per channel per power-up — and refused it.

**`selectedPattern` never names a template that the channel does not play.** The candidate lives in the controller while the field is open, and it reaches `selectedPattern` only on a confirmed load. This is what lets `NO` restore the name, and it keeps the base of the `PATTERN` modulation stable while the user looks around.

**`SAVE` has no interface, and that is unchanged.** §12.9 places its design in lot E.

**AMENDMENT OF 2026-09-14 (third one of the day) — the `PATTERNS` tab and its template editor are REMOVED, and the remaining scope is named.** It supersedes the amendments of 2026-09-13 that created the tab and its editor, and it leaves `1quater` exact.

⚠️ **THE REASON IS THE FLASH BUDGET, AND IT IS MEASURED.** A counter-build of 2026-09-14 removed the tab, its glyph, its fields, its cursor and every editor path of the controller: **896 bytes of Flash**, RAM unchanged. The image goes from 30336 to 29440, so **1280 bytes** become available before the physical limit.

**What the removal buys, and it is the whole point.** The owner keeps four lots: **22** the render of a step (136 bytes MEASURED), **K** the tempo range, **17a** the first half of the `BPM` tab, and **14** the settings page. Their estimate is **586 to 906 bytes**, so **374 to 694 bytes** of margin stay. ⚠️ **Three of the four are lots of displayed FIELDS**, the category that overran its estimate by 2.7 to 12 times: the bottom of that range is the optimistic case, never the neutral one.

✅ **Lot K is done — decided by the owner on 2026-11-10.** This paragraph said "the tempo from 20 to 200" until that date. That wording contradicted §16 decision 8, which sets the range to `[20, 300]`. Decision 8 governs. The code holds `[20, 300]` since 2026-09-03, so lot K needs no code. The lots that remain are **17a** and **14**.

**What leaves the scope with this amendment:** lot **R**, the RECORDING function, and lot **H**, the gesture that would arm it — a gesture that triggers nothing has no purpose. Lot **17b**, the second half of the `BPM` tab. And the **mute** per channel, which the amendment of 2026-09-07 had deferred: the owner set it aside on 2026-09-14. ⚠️ **`SWING` and `GATE` were already out of the specification** since 2026-09-07, so this amendment adds nothing there.

⚠️ **SUPERSEDED on 2026-09-15**: the sixteen patterns are editable again, `A1` to `A8` included, see the amendment of that day below. ⚠️ **THE ACCEPTED CONSEQUENCE, AND IT IS NAMED: the sixteen slots become READ ONLY.** The editor was the only production writer of a template — `Persistence.h`, the deferred write of `serviceTemplateEditor`. After the removal, `A1` to `B8` keep the factory content that `bootstrap()` seeds, for ever. **A channel's copy stays editable and stays persisted**, so the user authors **six** patterns instead of sixteen. ⚠️ **The original authors sixteen**, its patterns being shared: on this point FlexSeq moves AWAY from its reference, and that is the price of the four lots.

**`SAVE` is NOT wired, and its price is measured.** A counter-build gave `saveTemplate` a production caller and the whole thing cost **158 bytes**, so the net gain would have been 738 instead of 896. The owner refused it on 2026-09-14. ⚠️ **The estimate of 200 to 250 bytes that this file carried was pessimistic**: calibration C measured three primitives at once, and `loadTemplate` already has a caller.

⚠️ **FOUR ITEMS OF THIS LIST MOVE on 2026-09-15**: ADR 0006, `loadTemplate`, the question `SURE`, and the format of §11.1. See the amendment of that day below.
**What STAYS, and none of it moves:** ADR 0006 and the template / instance model · `loadTemplate` and the gesture of `1quater` · the question `SURE: NO` / `SURE: YES` · the `EDIT` screen of a channel · the `PATTERN` modulation by CV and its buffer · the format of §11.1, its version and its 588 bytes. **The tab bar returns to eight slots**, which is the count of the original.

**AMENDMENT OF 2026-09-15 — the patterns are SHARED again, as in the original. DECIDED by the owner.** It supersedes point 1 above, the question `SURE` of amendment `1quater`, and the read-only consequence of the amendment of 2026-09-14. It restores §5.1 in a new form. **ADR 0014** records the architecture, and it supersedes ADR 0006. The question that this paragraph carried as open from 2026-09-14 is closed by this decision.

**The model.** The sixteen patterns `A1` to `B8` live in **one bank in RAM**, 16 × 23 = 368 bytes, and the EEPROM persists that bank. A channel in `SEQ` holds a **selector**, `selectedPattern`, from 0 to 15, and it plays the pattern the selector names. **To edit a pattern edits it for every channel that plays it.** There is no template, no instance and no copy. `A1` to `A8` carry the factory content, and **they are editable**: the rule `index < 8` disappears everywhere. This is the model of the original firmware, `seqA1..seqB8` plus `channel.seqPattern`.

**The length stays with the channel** — decided on 2026-09-15. ADR 0009 does not move: `baseLength` and `effectiveLength` belong to the channel, and a bank record carries the **content alone**, 23 bytes. Two channels can play one pattern on 16 steps and on 12. Point 3 above loses its template: no record stores a length any more, and the deduction of a length from the content disappears with it. The `LENGTH` field of a channel keeps its function.

**The `PATTERN` modulation becomes a change of index.** A channel routed to `PATTERN` plays `bank[clamp(selectedPattern + Σ zones, 0, 15)]`, the index derived at the step boundary, and it reads no EEPROM. The modulation buffer, its round-robin service, the deferred load request and ADR 0011 lose their subject. §10.2 carries the rule.

**The load gesture of `1quater` stays, and the question `SURE` disappears.** A short press in the open `PATTERN` field loads: `selectedPattern` takes the displayed index, the timing of the channel refreshes, and the field closes. Nothing is copied, so nothing is destroyed, and **no confirmation exists anywhere**. `SURE: NO`, `SURE: YES`, the change flag and the deferred load request leave the firmware. A rotation still changes only what the screen shows, a long press still closes and restores the name of the played pattern, and `SHIFT` plus a rotation keeps the gesture of the original.

**The `EDIT` screen shows the pattern the channel PLAYS, and it is read only under a `PATTERN` routing** — decided on 2026-09-15. When a CV source of the channel is routed to `PATTERN`:

- the title reads **`CV PATTERN B3`** instead of `EDIT PATTERN B3`, and the name is the name of the **played** pattern, the derived index;
- the **step cursor is not drawn**;
- the three gestures that change the content — a step, a ratchet, a clear — **do nothing**;
- `SEP` stays adjustable: it belongs to the channel, not to the pattern.

Without a `PATTERN` routing the screen shows and edits the selected pattern, which is the played one. The rule follows the **routing**, never the zone: a rule that depends on a voltage would appear and disappear in the middle of an edit. The owner weighed that variant on 2026-09-15 and refused it.

**No factory reset in this lot** — decided on 2026-09-15. The factory content is seeded when the image is invalid, and only then. An edited factory pattern stays edited. The settings page, lot 14, carries the factory reset in its estimate. The original offers no factory reset either.

**What it costs, and it is named.** The format moves to **version 4**, §11.1: the image holds **434 bytes** and the whole image is scanned. There is no migration, so **the patterns edited on the module are lost at the first boot of the new firmware**. The per-channel variant of a pattern, the whole point of ADR 0006, disappears. The user authors **sixteen** patterns, as the original does, instead of six.

**What it returns — MEASURED ON 2026-09-15 on a throwaway prototype**, before the read-only marker existed:

```text
Flash   28992 -> 27868   RETURNS 1124 bytes
RAM      1513 ->  1582   COSTS     69 bytes, against 151 of allowed growth
stack     200 ->   200   unchanged, 6/6 watched vectors
loop     p90 6.62 -> 6.63 ms   no measurable cost, budget 12 ms
image     588 ->   434 bytes, and the WHOLE image is scanned
```

⚠️ **The estimate of three terms that this paragraph carried before the measurement — +368, −138, −138, so +92 against 140 — was wrong on two counts.** The modulation buffer weighs **152 bytes** and not 138, read on the ELF with `avr-nm`; and the allowed growth is **151** and not 140, the removal of the `PATTERNS` tab having returned 11 bytes of RAM. The measured **+69** is the same arithmetic with the right terms, plus five bytes that the deferred load request and the deferred template write return.

**Where the Flash goes**: the six instances, the whole modulation buffer and its round-robin service, `loadTemplate`, `saveTemplate`, `isTemplateEmpty`, the deferred template write, the deferred load request, the question `SURE` and its two labels, and the 384-byte template zone. A load becomes a change of index, so it reads no EEPROM.

⚠️ **What the prototype did NOT establish, and the lot measures.** Its C++ tests were not green and it had no TypeScript mirror: it is representative in size, not proven correct. The read-only marker and its guard were not in it: **30 to 60 bytes** estimated, so the lot expects **1040 to 1090 bytes returned**, and the figure is a measurement only at the acceptance. `patternForChannel()` can return a null pointer when no bank is wired, a state the per-channel model could not reach; the two readers of the engine already guard it.

**What stays**: ADR 0009 and the two lengths of the channel · the `EDIT` screen and its grid of 36 · the `LENGTH`, `RESET` and `STEP` destinations of the CV · the `PATTERN` field and its gesture, without the question · the record of a channel, nine bytes, unchanged.

**§12.9 has no subject any more**: a channel edits no copy, so there is nothing to publish, and lot E is not owed.

---

### 5.1 Shared pattern bank — SUPERSEDED by §5.0
⚠️ **RESTORED IN A NEW FORM on 2026-09-15**, by the amendment of §5.0 of that day: the patterns are shared again, in one bank in RAM, and `A1` to `A8` are editable. The sharing model is stated in that amendment now, and the two facts below keep their value.
> **A validated decision.** A single bank holds **16 shared patterns** (A1–A8, B1–B8). Each channel holds a **selector**, `selectedPattern`, from 0 to 15. ⚠️ **SUPERSEDED on 2026-08-23, see §5.0.** The model becomes **template and instance**: the 16 patterns are **templates stored in the EEPROM**, and each channel works on a **local copy in RAM**. To edit the pattern of a channel therefore affects **no** other channel.
**This subsection keeps two facts that no other section carries.** Its current content moved to §5.0, and this block stays for its history and for those two facts.
**The original shares its patterns the same way.** The Sitka firmware holds 16 shared arrays, `seqA1..seqB8`, plus one selector per channel, `channel.seqPattern`. §2 and §4.1 give the EEPROM layout of those arrays; the sharing model itself is stated here alone.
**A private bank of 16 per channel is ABANDONED.** It diverged from the reference, and it cost about **560 B of RAM**. ADR 0006 cites this section three times, and it takes the provenance of that alternative from here.
### 5.2 LENGTH — per channel
> **Decision validated.** The **LENGTH is an execution state per channel**, and not a property of the Pattern. Two channels that play the same pattern can hold different lengths, which gives a polyrhythm out of common content.
- `1 ≤ effectiveLength ≤ MAX_LENGTH` per channel — **`MAX_LENGTH` is 36 since lot SF3, 2026-08-30**, matching the current capacity of the `Pattern`. ⚠️ **The storage capacity and the interface cap stay two distinct quantities, and they now hold the same value.** The two bounds converged at 36. They do not read each other, and the two entry points stay separate — see the amendment of ADR 0009. The length is **deduced from the template at the load**, from the last non-empty step. ⚠️ **That deduction now serves one case only: an EMPTY slot that receives content for the first time.** Everywhere else the length comes from the record of the template, which STORES it: 24 bytes, 23 of content plus 1 of length. See §5.0 point 3, which is the authority. The channel can then edit it.
- A CV modulation can produce a temporary `effectiveLength` **in both directions**, to shorten **or** to lengthen. The clamp holds it to `[1, MAX_LENGTH]`, so to `[1, 36]` since lot SF3. **The project decided this on 2026-08-20. It tied the bound to the interface cap on 2026-08-28, and it raised the cap to 36 on 2026-08-30.** The value set on the screen and persisted is the **base**, and the CV never overwrites it. See §10.
- To reduce the length **does not destroy** the content of the pattern.
- To change the length **does not reset** `masterPhase`, and it **does not make** the playhead jump. See §7.
### 5.3 Pattern selection
Each channel selects one of the 16 patterns. The CV can target the pattern selection, through the chosen mapping.

**A PLAYLIST — SET ASIDE by the owner on 2026-11-11, on a measurement.** The owner asked for a list of patterns that play one after the other, each with a repeat count, for example `A1`, `A2`, `A1 x2`. The design was a fourth channel mode that one channel alone can take. The channel plays an entry until it returns to its first step the wanted number of times, and then it plays the next entry. The list was stored after the EEPROM image, so the format version did not move.

A prototype measured the cost on the firmware of that day, 29800 bytes of Flash:

| Variant | Flash | RAM | Firmware | Against the guard of 30412 |
| --- | --- | --- | --- | --- |
| A page of four lines that scrolls | +1314 B | +35 B | 31114 B | 702 B too many |
| One entry at a time on the tab of the channel | +918 B | +30 B | 30718 B | 306 B too many |

The engine costs 284 B and the storage 144 B in both variants. The rest is the screen and its gestures. ⚠️ **Both figures are lower bounds**: the prototype has no gesture that shortens the list, no explicit block of the CV inputs, and no mark of the entry that plays.

**The removal of the `RANDOM` mode was measured too, and it returns 256 B of Flash and 8 B of RAM.** With it, the smaller variant still passes the guard by 50 B. The owner kept `RANDOM`, which is a mode of the original firmware.

**The playlist becomes possible again on one condition**: the 1536 bytes of Flash that may exist beyond the assumed 30720 bytes. Only a hardware programmer can confirm them. `docs/open-risks.md` carries that subject.
### 5.4 Reset
The **global Reset** belongs to the external clock input, see Transport §8, and **not** to a CV destination. The CV can however target a **Reset per channel** (**decided 2026-08-20**): see §10.
### 5.5 RECORDING — to design
> **A planned function, and not a priority — written on 2026-08-20.** The original Sitka firmware holds a RECORDING mode with a record in time, and FlexSeq will take it over. The detailed design, the controls and the screen, is still to do. The points below are **already settled**, and nobody has to debate them again.
**The reference, taken from `GravityFW`** (`src/Gravity/Interactions.ino`, `Gravity.ino`): the entry into the mode **forces the play** (`isPlaying = true`, because nobody records while stopped). SHIFT then holds a **double role**, an immediate live trigger of the output of the displayed channel *and* a write into the pattern. The quantisation moves the hit to the next step, through `recordToNextStep`.
**Settled points of the design:**
- **The quantisation grid is the step of the recorded channel**, and not a global grid of 1/16 as in the original. A FlexSeq step is a unit of time, and its duration is the `ticksPerStep` of the channel. The threshold sits at **2/3 of `stepTicks`**, a value the engine already caches at every boundary. It generalises to a step stretched by a TRIPLET.
- **The 2/3 – 1/3 split is kept.** The original, at its resolution of `PPQN 24`, puts the threshold at 4 pulses out of 6. It tolerates the **delay** widely, and it anticipates only over the last third. That matches the way people really play: at 120 BPM on a step of 125 ms, about 83 ms of delay are tolerated, against about 62 for a symmetric split.
- **The firmware writes 1 bits only.** No record of a ratchet, and that is set aside on purpose: it is impractical at a fast BPM.
- **The erase behaves as in the original**: a long press empties the pattern, and there is no live erase.
- **The live trigger fires ON THE PRESS**, and not on the release. The constraint: the `Button` callbacks of libGravity fire on the **release**, which they need in order to separate a short press from a long one. The firmware must therefore read the **state** of the button, and not its callback. The original works around it the same way, with a direct `digitalRead`.
- **Deferred persistence** (§11).
- **LENGTH is FROZEN during a RECORDING, and the Length CV with it — decided on 2026-08-30, lot LCV.** The length that is active at the start of the record is the length that structures the recorded pattern. To change it in the middle would move the steps already written. The CV **stays sampled**, because the acquisition chain under interrupt (§10.6) holds no state to freeze. But its offset **is not applied** while the RECORDING lasts. On the exit, the modulation resumes **at the next step boundary**, through the general rule of §10.3. ⚠️ **The RECORDING mode does not exist in the code**: this decision bounds its design, and it does not anticipate it. The lot that implements it will add the guard **at the single point where the CV applies**, and it will not create a second path.
**Still to design: the assignment of the physical controls.** The inventory at the pinned commit holds `shift_button` and `play_button`, each with a short press and a long press at 750 ms. It also holds `encoder`, with a rotation, a press, and a rotation during a press. The encoder has **no** long press: the upstream commit `5c0c34f` adds it, and we do not have it. Note also the audited anomaly of `Button`, which loses a release that happens inside the debounce window.
---
## 6. Musical Grid — status
### 6.1 SUBDIV — validated (the official libGravity convention, 96 PPQN)
SUBDIV **divides or multiplies the global BPM**. It is the **only** parameter that sets the speed of a step. It never consults the measure separation, which is purely graphical (§6.2). It is the rhythmic reference of the step, **per channel**. It aligns on libGravity (`firmware/Gravity/channel.h` — `CLOCK_MOD` / `CLOCK_MOD_PULSES`): the unit `/1` is the **quarter note**, 96 ticks. The display follows the original Gravity: `/N` is a **division** and it is slower, `xN` is a **multiplication** and it is faster.
Mapping, validated, tested, and it reproduces `CLOCK_MOD_PULSES` exactly:
`ticksPerStep = subdiv > 0 ? 96 × subdiv : 96 / |subdiv|`
- `/1` → 96 ticks, the quarter note, and the **default per channel** since 2026-08-17. It aligns the original Sitka channel, whose default `subDiv` is the unit · `/2` → 192 · … · `/128` → 12288.
- `x2` → 48 · `x4` → 24, which is 1/16 and the historical step of the sequencer, and no longer the default · `x8` → 12 · … · `x24` → 4.
Each channel holds its own SUBDIV. The exposed list follows the list of libGravity, 25 values, `x24 … x2`, `/1`, `/2 … /128`, and it **replaces** the historical Sitka list of 20 values.
⚠️ **THE ORDER of this list is normative, stated on 2026-08-22**, because §11.1 persists the **index** and not the value. The chosen order is the one written above, **from the fastest to the slowest**. `x24` sits at index 0, and `/1` sits at **index 8**. It is the order of the TypeScript reference model (`sim/src/domain/subdiv.ts`), and the C++ was aligned on it (`include/flexseq/Subdiv.h`, `src/domain/Subdiv.cpp`). It is **not** the order of the raw libGravity table (`CLOCK_MOD`), which is the reverse: from the slowest to the fastest, with the unit at index 16. The **set** of the 25 values is identical in both cases. Only the order differs, and the order is what counts as soon as an index goes into the EEPROM. The table is in `PROGMEM` on AVR: **0 B of RAM**.
✅ **THE ROTATION DIRECTION AND THE LABEL OF THE UNITY CHANGE — decided by the owner on 2026-11-10.**
- A turn of the encoder **to the right multiplies**: the channel plays faster, towards `x24`.
- A turn of the encoder **to the left divides**: the channel plays slower, towards `/128`.
- The unity is shown as **`x1`**. It was shown as `/1`.

The rule applies to every place that sets the SUBDIV: the main line of a channel in `CLOCK`, the second line of a channel in `RANDOM`, the `CONFIG PATTERN` page of a channel in `SEQ`, and `SHIFT` plus a rotation. The list stops at both ends, as before.

**Nothing moves below the screen and the gesture.** The value of the unity stays `1`, 96 ticks. The order of the list above stays normative, and the EEPROM format keeps the same index. An image written before this decision reads back unchanged. The controller reverses the sign of the rotation for this field only.

`x1` and `/1` name the same rate. The other sections of this document still write `/1`: read it as `x1` on the screen. ⚠️ The original firmware shows `/1`, so the label is one more named difference from the original. The rotation direction of the original for this field was **not compared**.

Measured cost: Flash **+6 B**, RAM **+0 B**.

✅ **The owner read the change on the module on 2026-11-10**, rack powered: the label `x1`, the turn to the right that multiplies up to `x24`, the turn to the left that divides down to `/128`, the two stops, and the same direction on a channel in `RANDOM` and on the `CONFIG PATTERN` page.
### 6.1.1 When a SUBDIV change applies — DECIDED on 2026-08-23
> **Decision validated.** A change of SUBDIV takes effect **on the next beat** while the transport plays. When the transport is stopped, or when the master phase already sits on a beat, it takes effect **immediately**. The **chosen** value is visible at once: the screen and the EEPROM carry the choice without a wait.
**The defect found on the module.** Two channels set to `/1` no longer fell together after one of them went through other rates and came back to `/1`. Measured on the reference model, after a return to `/1`: **0 ticks** through a division, **48 ticks** through `x2` or `x4`, and **64 ticks** through `x3`. At 120 BPM, 48 ticks make 250 ms and 64 ticks make 333 ms. The shift is audible and permanent.
**The cause.** A division lasts a multiple of 96 ticks, so its onsets stay on the grid of the quarter note. A multiplication lasts `96 / n` ticks and it puts its onsets between the beats. FlexSeq applied the rate at once, in the middle of a step, and it kept the accumulator. It folded that accumulator only when it went above the new duration. Nothing ever derived the phase from `masterPhase` again, so a phase off the grid survived without end.
**What the original firmware does**, found in two places that answer each other: `Interactions.ino:141` and `:275` apply the rate at once only while the transport is stopped (`if (!isPlaying) { calculateCycles(); }`). `Gravity.ino:454` puts it on the beat, under `if (pulseCount == 0)`. The comment of the author says it: *switching modes on the beat and resetting channel clock*. The original defines `PPQN 24` (`Gravity.ino:13`), so `pulseCount` counts 0 to **23** per quarter note, and that test **is** the beat. FlexSeq runs at 96 PPQN, so its own beat is `masterPhase % 96 == 0`.
**What FlexSeq does more, on purpose.** The alignment is **exact**: at the moment of the apply, the phase is derived from the beat again. The original puts its counter back on the pulse *after* the beat, and it keeps 1 tick of residual shift. That is 5.2 ms at 120 BPM. The re-derivation also makes the fix robust to draining: `advance()` can receive several ticks at once when the loop was blocked, so a beat can be crossed without being observed exactly.
**The consequence is accepted**: the rate takes effect up to one beat later, so 500 ms at 120 BPM. It is the behaviour of the original, and §1 keeps it.
**The alignment is on the beat, and not on the global origin.** Two channels set to the same division on different beats can still differ by a whole beat. The original does not realign a division either, so this is faithful. It is also much cheaper: an alignment on the origin needs `masterPhase % stepTicks`, a 32-bit modulo.
**Scope.** The same rule covers `setTicksPerStep()`. A global reset applies a pending rate instead of losing it. **Cost: 12 B of RAM**, 2 per channel, and **278 B of Flash**.
⚠️ **Five other paths were measured before they were asserted, and none of them shifts a channel**: an edit of LENGTH · the selection of another pattern · a change of mode · the edit of a ratchet on the current step · a round trip of `setTicksPerStep`. **The triplet does not shift one either**, against a first reading that suspected it: a triplet step lasts exactly twice `ticksPerStep` on the 25 rates, so it stays on the sub-grid of the channel, which divides 96.
The mechanism and the alternatives set aside live in **ADR 0004**. 14 assertions per language, and 10 mutants.
### 6.2 Measure separation — GRAPHICAL only
> **A complete revision (2026-08-17). It replaces METER / MEASURES entirely**, and those are **removed** from the domain. The rhythmic signature, the numerator and the denominator, `ticksPerMeasure`, the derived MEASURES and the compound beats: the whole module goes.
>
> **Principle: A STEP IS A UNIT OF TIME**, whatever "note value" a reader gives it. The BPM and the **SUBDIV** of the channel do the temporal work alone. The measure separation is therefore only a **reading aid**: it has **no** effect on the duration of the steps, and none on the subdivision.
>
> **Parameter:** one bar every **N steps**, `N ∈ {none, 2, 3, 4, 6}`, **per channel**, with the default `4`. Only these values are allowed, because they divide a row of 12 with no remainder. A bar therefore never falls across a line break. The labels appear in musical form (`2/4 · 3/4 · 4/4 · 6/4`).
>
> **Render:** a thin vertical line in the gutter between two columns, never at the edge of a row, and it **adds no position**.
### 6.3 RATCHETS — they replace the triplet groups
> **A complete revision (2026-08-17), implemented, tested and measured.** The model "a triplet group is 3 consecutive steps", with a start at 21 or below and no overlap, is **abandoned**. It made **3 grid positions** hold **1 unit of time**, which made the grid irregular in time.
>
> **A ratchet is a property of ONE step**, so it is content of the pattern, and therefore shared. The step keeps its position and its unit of time. The ratchet says **how many triggers** it emits:
>
> - `2 · 3 · 4 · 6` — N triggers evenly spaced **inside the duration of the step**. The duration does **not change**, and the step "plays faster". A **digit under the step** shows them.
> - `TRIPLET` (▲) — **3 triggers over TWO units**, because "a triplet of quarter notes is worth a half note". The step **lasts twice as long**, and it **shifts the rest of the pattern**. It is the only code that stretches the time. A **filled triangle** in place of the disc shows it.
⚠️ **THE MODEL IS RECONFIRMED ON 2026-08-23, on its own examples.** The owner gave the musical rule again — a triplet plays 3 notes in the time normally taken by 2 — and then illustrated it. A pattern of 6 steps whose 4th carries a triplet **is worth 7 steps**. Brought back to 4 steps, it **is worth 5 steps**. That is exactly what the code computes (`ratchetSpan(TRIOLET) = 2`, `ratchetTriggers(TRIOLET) = 3`, and the duration of the cycle is the sum of the `span`). The model above is therefore **not** revised, and **the drift of one unit per cycle is confirmed as accepted**.
✅ **A SEVENTH CODE, `OFF-BEAT`, IS ADDED — decided by the owner on 2026-11-10.** The codes above always play the start of the step. They cannot write "a silence, and then a hit". A phrase that holds one lone hit on an off-beat therefore needed a grid twice as fine, so twice as many steps. The owner measured that on a real phrase of claps: 24 steps of sixteenth notes, where 12 steps of eighth notes hold everything else.
- `OFF-BEAT` — **ONE trigger, at half the duration of the step.** The start of the step is silent. The duration does **not change**. The **right half of the disc** shows it, with no digit.
The code is `8` in the ratchet nibble. The nibble holds sixteen values, so the EEPROM format does not move and no version changes: an image written before this code reads back unchanged. The code fits **every** rate: at `x24` a step lasts 4 ticks, and the hit falls at tick 2, which is the floor of §6.3.1. On an inactive step the code has no effect, and the screen draws the plain ring. `CLOCK` and `RANDOM` ignore it, as they ignore every ratchet.
**The choice list becomes: none, `OFF-BEAT`, 2, 3, 4, 6, `TRIPLET`.** The owner placed `OFF-BEAT` first, because it is one hit moved and not a roll. The ratchet 2 therefore moves from one detent to two.
Measured cost: Flash **+286 B**, RAM **+1 B**, stack peak 205 to **213 B**.
✅ **The owner read the code on the module on 2026-11-10**, rack powered: the choice list, the half disc, the hit at half the step, the unchanged length of the pattern, and the phrase of claps on 12 steps.
✅ **THREE MORE CODES, `PAUSE 2`, `PAUSE 3` AND `PAUSE 4`, ARE ADDED — decided by the owner on 2026-11-10.** A phrase sometimes needs a silence longer than one step. Without these codes, the user spends one inactive step for each unit of silence.
- `PAUSE N` — **the step lasts N units and emits nothing.** N is 2, 3 or 4, and one unit is the duration of a step of the channel. The step is a silence.

The codes are `9`, `10` and `11` in the ratchet nibble, so the EEPROM format does not move and no version changes. They fit **every** rate, because they emit nothing. `CLOCK` and `RANDOM` ignore them, as they ignore every ratchet.

**Only the channel waits, and the pattern grows longer**, as with the triplet. A pattern of 12 steps that holds one `PAUSE 4` lasts 15 units. The channel falls behind the others at every turn, and only a global reset realigns the channels. This is the wanted behaviour.

**The duration belongs to the code, as for the triplet.** A `PAUSE N` on an inactive step keeps its N units and emits nothing, so the active state of the step changes nothing that the user hears. The gesture stays the gesture of a ratchet: `SHIFT` plus a turn on a step that is selected and active.

**The screen draws an empty ring with the digit N under it**, on an active and on an inactive step. No other step draws that pair: a ratchet draws a filled disc with a digit, and an inactive step draws a ring with no digit.

**The choice list becomes: none, `OFF-BEAT`, 2, 3, 4, 6, `TRIPLET`, `PAUSE 2`, `PAUSE 3`, `PAUSE 4`.** The three codes sit at the end, so no existing detent count moves.

Measured cost: Flash **+126 B**, RAM **+0 B**, stack peak **214 B**.

**`PAUSE 1` — SET ASIDE by the owner on 2026-11-10.** A silence of one unit already exists: it is an inactive step. A code `PAUSE 1` would do what a short press on an active step does. It would cost one of the four free codes and one more digit to draw.

✅ **The owner read the pauses on the module on 2026-11-10**, rack powered: the three choices after the triplet, the stop of the list, the ring with its digit, the silent step, the next step that waits, the channel that falls behind another channel, and the removal of the pause.

✅ **FIVE MORE CODES ARE ADDED: `PAUSE 5`, `PAUSE 6`, `PAUSE 7`, `PAUSE 8` AND `PAUSE 1/2` — decided by the owner on 2026-11-11.** The owner asked for longer silences, and for a silence shorter than one step.

- `PAUSE N`, with N from 5 to 8 — the step lasts N units and emits nothing. The rules of `PAUSE 2` to `PAUSE 4` apply unchanged.
- `PAUSE 1/2` — **the step lasts half a unit and emits nothing.** The channel gets ahead of the other channels by half a unit at each turn. A long pause does the opposite.

**A pause step never emits a trigger**, active or inactive, at every rate. The owner restated this rule on 2026-11-11.

The codes `12` to `15` hold `PAUSE 5` to `PAUSE 8`, and the code `1` holds `PAUSE 1/2`. The EEPROM format does not move and no version changes. An image written before these codes never holds them, so it reads back unchanged. **One code stays free: `5`.**

**`PAUSE 1/2` is exact at every rate.** Every step duration is an even number of ticks, and the shortest is 4 ticks at `x24`.

⚠️ **AT `/128`, A PAUSE LASTS FIVE UNITS AT MOST.** The engine counts the duration of a step in a 16-bit number, so 65535 ticks is the limit. A step of `/128` lasts 12288 ticks, and six units need 73728. At `/128` only, `PAUSE 6`, `PAUSE 7` and `PAUSE 8` therefore last five units, which is 61440 ticks. Every other rate holds the eight units. The owner accepted this limit on 2026-11-11. A larger counter costs about 24 bytes of RAM, and it was set aside.

**The screen:**

- `PAUSE 5` to `PAUSE 8` draw the empty ring with their digit, as the shorter pauses do. The digits 5, 7 and 8 are new in the 3 x 5 digit set.
- `PAUSE 1/2` draws **the top half of the ring**: the top row and two rows of the sides, with no digit. The owner drew this glyph on 2026-11-11. The drawing is the same on an active and on an inactive step.
- An active `OFF-BEAT` step still shows no digit, although its code is `8`.

**The choice list becomes: none, `OFF-BEAT`, 2, 3, 4, 6, `TRIPLET`, `PAUSE 1/2`, `PAUSE 2`, `PAUSE 3`, `PAUSE 4`, `PAUSE 5`, `PAUSE 6`, `PAUSE 7`, `PAUSE 8`.** The pauses stay together, from the shortest to the longest. `PAUSE 2` to `PAUSE 4` therefore move by one detent. The EEPROM stores the code and not the position, so a stored pattern does not change.

Measured cost of the five codes together: Flash **+184 B** (29800 to 29984), RAM **+0 B**, stack peak **214 B** unchanged, loop pass p90 **6.50 ms** against 12.

Proofs: the panel of `env:wokwi`, whose demo holds a `PAUSE 1/2`, a `PAUSE 5`, a `PAUSE 7` and a `PAUSE 8`, reads **848** pixels, equal to the mirror row by row. On the pins, with the pause on the first step at 120 BPM and `/1`: the first edge comes 1250 ms after the start for `PAUSE 1/2`, and 5000 ms after the start for `PAUSE 8`. Both figures equal the expected values.

✅ **The owner read the five codes on the module on 2026-11-11**, rack powered: the choice list in its order with its stop, the top half of the ring for `PAUSE 1/2`, the ring with its digit for `PAUSE 5` to `PAUSE 8`, no trigger on a pause step, and the next step that comes half a unit early after a `PAUSE 1/2`. The owner also read that a long press on the encoder leaves the `EDIT` screen after twelve or more detents under `SHIFT`, and that the pattern stays intact.
**A triplet on an INACTIVE step keeps its two units and emits nothing**: it is a **triplet rest**. A ratchet `2/3/4/6` on an inactive step has no effect at all, because its duration is one unit. In both cases the pattern **keeps** the code, and it becomes active again with the step.
### 6.3.1 Placement of the sub-onsets — DECIDED on 2026-08-23
A ratchet N cuts **one** step into N slots, and the triplet cuts **two** steps into 3. At 96 PPQN a step is worth `ticksPerStep` (§6.1): **4 ticks at `x24`**, 96 at `/1`, and 12288 at `/128`. The slots therefore do not always fall on a whole tick.
**Three decisions, taken on figures.**
1. **The position of a sub-onset comes from `(stepTicks x k) / triggers`**, and not from `slotTicks x k` with a `slotTicks` already truncated. The first form keeps the error **under one tick** at every rank. The second form **multiplies** it by the rank. A measured example: R6 at `x6`, a step of 16 ticks. The truncated form puts the six notes at 0-2-4-6-8-10, and it **leaves the ticks 11 to 15 empty**. The correct form gives 0-2-5-8-10-13.
2. **A slot must be worth at least TWO ticks.** That is the floor the owner chose. At 120 BPM, two ticks are worth 10.4 ms against a pulse of 5 ms, so two notes stay clearly distinct up to 240 BPM. The floor is expressed **in ticks and not in milliseconds**: the tick follows the tempo and the pulse does not, and a ratchet must not disappear because the tempo goes up.
3. **A ratchet that the rate of the channel makes impossible cannot be selected**: the list of choices drops it. To signal it on the screen was **set aside** as too expensive.
**Six combinations are refused by the floor**, and all of them sit at the three fastest rates: `x24` with R3, R4 and R6 · `x16` with R4 and R6 · `x12` with R6. From `x6` upward everything passes, because the smallest slot there is worth 2.67 ticks. **The triplet passes everywhere**, because its shortest slot is 2.67 ticks at `x24`.
**One combination alone is impossible by arithmetic, and not by the floor: R6 at `x24`.** Four ticks cannot carry six distinct instants, and no formula creates ticks.
⚠️ **THE DORMANT RATCHET — a consequence of the shared bank, settled on 2026-08-23.** The ratchet is **content**, so it is shared, and the rate is an **execution state per channel**. The same pattern seen from a channel in `/1` and from a channel in `x24` therefore does not hold the same legality. To refuse at the input does not make the state unreachable. When the rate of a channel makes an already placed ratchet impossible:
- the pattern **keeps** it;
- the screen **does not show** it on that channel;
- the engine emits **one** trigger;
- a return to a slower rate **makes it visible and playable** again.
It is the same rule as the ratchet of an inactive step: **dormant, and never lost**.
> ⚠️ **The pattern grows longer — THIS IS THE WANTED BEHAVIOUR, and not a side effect.** A `▲` **extends the total duration of the pattern by one unit** on purpose. The grid of 36 positions is therefore no longer strictly regular in time. A channel that carries a `▲` falls behind the others at every turn. That is exactly the tool that lets a user "slow the rhythm down artificially". **Do not "correct" this shift**: it is an explicit decision of the owner of the PRD (2026-08-19), confirmed after somebody reported the consequence. Only a global reset realigns the channels.
> **No constraint** on the position and none on the overlap: any step can carry a ratchet.
> **Ratchet 5 — SET ASIDE (decided 2026-08-20).** A measured fact: at 96 PPQN (= 2⁵ × 3) no factor 5 exists. A fifth is exact on **2 of the 25** SUBDIV values (`/5`, `/10`), and everywhere else it would drift. The ratchets 2/3/4/6 are exact on 21 to 25 of the 25 values. The owner of the PRD settled it on that basis: **the ratchet 5 is not exposed**, so the current implementation conforms.
> **A documented fallback:** if a sub-slot does not fall on a whole tick, the firmware **ignores** the ratchet for that combination. That happens at the very fast SUBDIV values `x24`, `x16`, `x12`, `x6` and `x3`. Never a fractional tick, and never a drift.
> **Engine:** the `SequencerEngine` plays, for each channel, its own instance or its modulation buffer (§5.0). At every step boundary it caches the duration (`stepTicks`) and the trigger count of the step, read at `readStep` (§10.3). The read-coordinate calculation therefore does not run on every tick. A previous attempt taught that lesson: a 16-bit division per tick had shifted the simavr signal from 40 to 43 ms. `onsetCount(ch)` exposes the number of triggers of the last `advance()`. `masterPhase` stays unchanged.
> **An edit while the transport plays — KEPT (confirmed 2026-08-20).** `refreshTiming()` reads the ratchet of the current step again after a change of the content. Without it the edit would take effect only on the next pass. The project questioned the ability to edit while the transport plays, and then **kept** it: the original Sitka firmware implements it in **two** ways, a toggle of the step under the cursor, and the RECORDING mode (§5.5). To remove it would therefore be a regression against the reference. `refreshTiming()` also applies an edit made while stopped, before a restart.
> **Verified on a real playback** (the simulator, 240 BPM, SUBDIV `/1`): normal steps **250 ms** · a **▲ triplet step: 511 ms**, which is exactly 2 units.
---
### 6.3.2 SWING — a parameter of the channel, DECIDED on 2026-11-21

✅ **SWING RETURNS TO THE SPECIFICATION — decided by the owner on 2026-11-21.** The amendment of 2026-09-07 in §5.0 set it aside for the Flash budget, and it said that its return is a new product decision. This section is that decision. `GATE` stays set aside.

**The rule.** `SWING` delays the steps of **odd index** of a channel in `SEQ`: the second, the fourth, the sixth step, and so on. The value is a percentage of the duration of one step, from **0 % to 49 %**, in steps of 1 %. At 0 % the channel plays as before.

- **The parameter belongs to the channel**, as `LENGTH` and `SUBDIV` do. Two channels that play the same pattern can have two different values.
- **The duration of the step does not change.** The trigger moves inside its step, and the pattern keeps its length. The channel therefore stays aligned with the other channels.
- **The swing adds no trigger and removes none.**
- **Only a step with no step type is delayed.** A step that holds an off-beat, a ratchet, a triplet or a pause plays as §6.3 says.
- **The index is the index of the step in the pattern**, so the phase of the channel. A `STEP` routing of the CV (§10.2) changes the step that the channel reads, and it does not change which steps are delayed.
- **`CLOCK` and `RAND` ignore the swing.** The value survives a change of mode.
- **A new value applies at the next step boundary.**

**The resolution is the resolution of the step.** The delay is `floor(ticksPerStep × swing × 656 / 65536)` ticks. From `x24` to `x1` that equals `floor(ticksPerStep × swing / 100)` for every value from 0 to 49. On the slower rates the delay is longer by one tick at most up to `/16`, and by six ticks at most at `/128`: the difference never exceeds 0.53 % of the step. All the 1250 pairs of a rate and a value were computed on 2026-11-21. A step of `x4` lasts 24 ticks, so the delay moves in steps of about 4 %: 30 % and 32 % give the same 7 ticks. At `x24` a step lasts 4 ticks, so a value below 25 % gives no delay, and the step stays on the beat. The screen shows the value that is set, and not the delay that is played.

**The triplet swing is exact.** At `x4`, 34 % gives 8 ticks, so one third of the step. At `x1`, 34 % gives 32 ticks, so one third of the step again.

⚠️ **The multiplication replaces a division, and that is a measurement.** A division by 100 brought the cost of the lot to about 600 bytes, above the Flash guard. The multiplication by 656 and the shift by 16 bits cost no division.

**The interface.** The `CONFIG` page of a channel in `SEQ` takes a fourth line, `SWING:`, under `MOD:`, at the baseline 41. The value shows as a percentage, `0%` to `49%`. The field stops at both ends. `SHIFT` plus a turn changes it and does not open it.

**The storage.** The swing takes the **six free bits of byte 4** of the channel record, above the two bits of the mode: `byte 4 = mode + 4 × swing`. The format does not move and no version changes. An image written before this lot holds zero in those bits, so it reads back with a swing of 0 %. A stored byte whose mode exceeds 2 or whose swing exceeds 49 is refused whole, and the channel keeps its defaults. A factory reset returns the swing to 0 %.

⚠️ **THIS AMENDS THE RESERVATION OF §5.0.** The amendment of 2026-09-07 reserved one bit of byte 4 for the mute, and it forbade any lot to take those bits without an amendment. The swing takes the six bits. **The bit of the mute moves to bit 7 of byte 3**, the measure separation, which keeps five free bits. The mute is set aside since 2026-09-14, so nothing reads that bit today.

Measured cost: Flash **+392 B** (29984 to 30376), RAM **+2 B** (1568 to 1570). The estimate of 2026-09-07 was 150 to 300 bytes. ⚠️ **36 bytes stay before the guard at 99 %**, and 344 before the physical limit. **The diagnostic firmware `env:encoderprobe` no longer links**, and the owner accepted that on 2026-11-21.

Proofs: the panel of `env:mainscreen` built with `-DFLEXSEQ_DEMO_MOD=1`, whose demo holds a swing of 33 %, reads **1069** pixels, equal to the mirror row by row.

✅ **The owner read the swing on the module on 2026-12-17**, rack powered: the four lines of the `CONFIG` page, the field from `0%` to `49%` with its two stops, the straight pattern at `0%`, the triplet swing at `34%`, a step with a ratchet that is not delayed, a second channel on the same pattern that stays straight, and the value kept after a power cut. The triplet swing was read against a channel in `CLOCK` at `x3`: at `34%` and `x2`, every hit of the swung channel falls on a hit of the clock.

## 7. Temporal model — `masterPhase`
> **Validated decisions**, and they were "to validate":
- **Unit:** a monotonic counter of **ticks at 96 PPQN**, the internal resolution of libGravity, and the historical SUBDIV values are exact there. The 1/16 is **not** frozen: each channel divides by its own `ticksPerStep`.
- **Representation: `uint32`.** It overflows after about 221 days at 140 BPM, so no normalisation is necessary. The limit is documented.
- **Independence:** `masterPhase` is independent of the LENGTH, of the pattern and of the local phase. `stop()` keeps the phase. The global reset puts it back to 0 and it realigns every channel.
- **Projection to `effectiveStep`, the smoothed local phase:** each channel holds a local position, `localStep` plus an accumulator of ticks. A change of LENGTH **does not make** the playhead jump: `localStep` is kept, and it is folded (`% newLength`) only when it falls outside the new length. That is the role of the `local phase` and of `phaseOffset`. An accepted consequence: `effectiveStep` depends on the history of the LENGTH changes, and a global reset realigns it to 0.
- ⚠️ **ONE POSITION PER CHANNEL: this is an accepted divergence, written on 2026-08-25.** The original firmware holds **one** current step only, `currentStep`, global and shared by the six channels, and it wraps at 15 (`Gravity.ino:99` and `446-450`). Its six channels in `SEQ` are therefore **locked together**, and they cannot drift apart. FlexSeq gives each channel its own `localStep`, which the LENGTH and the SUBDIV per channel **require**: two channels of different lengths cannot share one position. The musical consequence is real and wanted. Patterns of different lengths go out of phase and cross again, and the original cannot do that. The **global reset** stays the point where everything realigns.
**Engine API, tested:** `start()`, `stop()`, `reset()`, `advance(ticks=1)`, `refreshTiming()`. Per channel: `selectedPattern`, `effectiveLength`, `subdiv` and `ticksPerStep`, `barLength`, `effectiveStep` (the playhead), `currentReadStep` (the read coordinate, §10.2), `hasStepped`, **`onsetCount`** (the triggers of the last `advance()`, ratchets included), `currentStepTicks`, `currentStepTriggers`.
---
## 8. Transport
The conversion from a *clock event* to a *progression* belongs to **Transport**. The source is unified: the **96 PPQN output** callback of libGravity, where the internal and the external clock both surface, gives 1 tick.
<table header-row="true">
<tr>
<td>Event</td>
<td>Transport</td>
<td>Effect on the engine</td>
</tr>
<tr>
<td>MIDI Start</td>
<td>`start()`</td>
<td>a global reset, and then run</td>
</tr>
<tr>
<td>MIDI Continue</td>
<td>`resume()`</td>
<td>run with no reset</td>
</tr>
<tr>
<td>MIDI Stop</td>
<td>`stop()`</td>
<td>stop with no reset, and the phase is kept</td>
</tr>
<tr>
<td>External Reset</td>
<td>`reset()`</td>
<td>a global reset, the phase goes to 0</td>
</tr>
<tr>
<td>MIDI / Ext Clock</td>
<td>`tick(n)`</td>
<td>`advance(n)`</td>
</tr>
</table>
**A global reset ARMS the entry onset of step 0 — decision D79, 2026-09-02.** `start()` and `reset()` put every channel on its local step 0 and arm it. The first tick after the reset emits the entry onset of that local step. Its content and its ratchet are those of `readStep` (§10.2). That step is step 0 when STEP is inactive or its zone is zero. Otherwise it is the step selected by the STEP offset. The trigger then follows the predicate of the mode at that moment (§4.2, §9). `resume()` arms nothing. This is the behaviour of the original: `resetClocks()` puts the cursor to 0, and the first `clock()` serves the current step before the increment. Before this decision the first onset belonged to step 1, and the armed mechanism of §10.3 carries the alignment.
**Implementation:** the ISR callback accumulates a `volatile` counter of ticks. The main loop drains it **atomically** into `Transport.tick(n)`, so only the main-loop context mutates the engine.
> **Deferred:** libGravity does not expose the separate hooks for MIDI Start, Continue and Stop, and none for External Reset, at the frozen commit. uClock handles start and stop internally. `resume`, `stop` and `reset` are implemented and tested, and nothing triggers them yet: only `start()` at the boot and `tick` are wired.
### 8.1 Wiring — VALIDATED on 2026-08-22
Four wirings, and one of them was never made:
<table header-row="true">
<tr>
<td>What we wire</td>
<td>How</td>
</tr>
<tr>
<td>The 96 PPQN output to the engine</td>
<td>`AttachIntHandler` — **already done**</td>
</tr>
<tr>
<td>The external clock input</td>
<td>`AttachExtHandler(onExtClock)`, and `onExtClock` calls `clock.Tick()`</td>
</tr>
<tr>
<td>Run and stop</td>
<td>a short press on PLAY (§12.1)</td>
</tr>
<tr>
<td>Tempo and source</td>
<td>the fields of the `◔` tab (§12.1)</td>
</tr>
</table>
⚠️ **`AttachExtHandler` attaches the interrupt on `EXT_PIN`, but the callback is OURS.** libGravity does not call `uClock.clockMe()` itself, which we read in `clock.h` on 2026-08-22. Without this wiring, **an external clock produces nothing**. It is the piece `main.cpp` never put in place, and neither the native tests nor the simulation show it.
**PLAY starts from zero — decided by the owner on 2026-08-22.** A press on PLAY after a stop calls `Transport::start()`, so a **global reset and then run**, and not `resume()`. Two reasons. That is what a sequencer of short patterns is expected to do. And it **gives a gesture to the realignment of the channels**, which would otherwise have none. A step in TRIPLET stretches the time, so the channels drift, and §6.3 says that only a global reset realigns them. `resume()` and `stop()` are not thrown away: they stay the entry point of MIDI Continue when the hooks are exposed.
**The clock source takes TWO FIELDS, `MODE` and `PPQN` — revised on 2026-08-23.** The previous text exposed the six values of libGravity in a single field `SRC`. The owner settled on the separation of the original: `MODE` carries **INT / EXT / MIDI**, and `PPQN` appears **only in EXT**.
**`PPQN` exposes the FOUR rates of libGravity** — 24, 4, 2 and 1 — where the original offered two. It is an **accepted addition**, and it removes nothing. A user of the original finds `24` and `4` where they expect them. The two others are capabilities the dependency already provides.
**`MODE` and `PPQN` are TWO VIEWS OF ONE BYTE**, the byte of the source. The grid of libGravity is exactly their product:
- `SOURCE_INTERNAL` → `MODE = INT`;
- `SOURCE_EXTERNAL_PPQN_24` → `MODE = EXT`, `PPQN = 24`;
- `SOURCE_EXTERNAL_PPQN_4` → `MODE = EXT`, `PPQN = 4`;
- `SOURCE_EXTERNAL_PPQN_2` → `MODE = EXT`, `PPQN = 2`;
- `SOURCE_EXTERNAL_PPQN_1` → `MODE = EXT`, `PPQN = 1`;
- `SOURCE_EXTERNAL_MIDI` → `MODE = MIDI`.
Two consequences, and they are consequences and not choices. **No EEPROM byte is added for `PPQN`**, because the source byte is enough. And **no incoherent state is representable**: to store the two separately would allow `MODE = INT` with `PPQN = 4`, which means nothing, while a derived view cannot lie.
⚠️ **`PPQN` NAMES THE INPUT, AND NEVER THE ENGINE.** The engine runs at **96 PPQN in every mode**, INT included: `clock.h:59` calls `setOutputPPQN(PPQN_96)` **once only**, and `SetSource()` never touches it. `SetSource()` calls `setInputPPQN` alone, and only for the external modes. The field therefore says how many pulses per quarter note the **received signal** carries, and uClock multiplies them up to 96:
- `PPQN = 24` → one received pulse is worth **4** internal ticks;
- `PPQN = 4` → **24** ticks;
- `PPQN = 2` → **48** ticks;
- `PPQN = 1` → **96** ticks.
In **INT** there is no signal to interpret: the field has no subject, so it is not "`PPQN = 96`". In **MIDI**, `clock.h:114` forces the input to 24, the standard of the MIDI clock, so the field has no subject either. That is exactly why the original shows `PPQN` in EXT only, and one field in MIDI.
⚠️ **Never pass `SOURCE_LAST` to `SetSource()`.** It is the sentinel that ends the enumeration, and the `switch` of libGravity does not handle it. This is an audited anomaly, §18. The field must therefore stop on the six valid values, and it must never wrap through the sentinel. `InputAdapter` absorbs it (ADR 0002).
**The tempo is bounded 30–300.** The API accepts 1 to 400. Below 30 the sequencer is no longer playable. Above 300 the fast SUBDIV values fall below one millisecond per step. The original stored the bpm on one byte, so these bounds stay compatible with its format (§4.1).
---
## 9. Trigger generation
> **Decision validated.** A channel emits a **trigger** when it crosses an onset and the step it reads is **active**: `triggered(ch) = onset(ch) ∧ P(ch).step(readStep(ch))`. `P(ch)` is the pattern played by the channel. It is the channel instance, or the modulation buffer when PATTERN CV modulation is active (§5.0, §10.2). `readStep(ch)` is the read coordinate of §10.2. It equals `localStep` when no CV is routed to STEP. The firmware turns that into a pulse on the output (`DigitalOutput.Trigger()`, 5 ms by default).
The chain is verified in **simavr**: `clock → Transport → SequencerEngine → TriggerSequencer → DigitalOutput → GPIO`, on VCD CH1, with a period that conforms to the test pattern.
---
## 10. CV
> **Settled and validated on 2026-08-20.** The contradiction found on 2026-08-17 is **resolved**: LENGTH, RESET and STEP are accepted as **FlexSeq extensions**. The Phase 2 design stays the reference for the *mechanism*: the recentring, the additive offset and then the clamp, the mutual exclusion of CV1 and CV2, and the global BPM modulation. It is **not** the reference for the list of destinations.
### 10.1 Mechanism — taken from Phase 2
The 2 inputs stay bipolar, ±5 V. `AnalogInput::Read()` returns a value **already recentred and calibrated** inside ±512 (`Voltage() = read / 512 × 5`): the domain **never** sees the raw value of the converter. The neutral point is calibrated (`SetCalibrationLow/High`, `SetOffset`, the "CV Calibration" of §4). The old wording "512 is the neutral" named the **raw** domain, where the measured zero is 538.
⚠️ **THE MUTUAL EXCLUSION IS LIFTED — decided by the owner on 2026-08-22.** A channel can route **CV1 AND CV2 at the same time**, each one to its own destination. Two modulations that target the **same** destination **add up and then clamp**, which is a direct generalisation of the "additive offset and then clamp" below. STEP wraps instead (§10.4).
**This is a FlexSeq ADDITION, and not a restitution, and the owner settled it knowing that.** The check was made in `Interactions.ino`: the original **imposes** the mutual exclusion. Its field `MOD` cycles over three states only, `OFF` · `CV1` · `CV2`. Its counter `channelCV` takes 0, 1 or 2 alone, and the default branch puts **both** targets back to zero. The two fields `CV1Target` and `CV2Target` of its structure are an implementation detail, and not two routings offered to the user. Accepted cost: +12 B of EEPROM, and +24 B of RAM.
⚠️ **NO modulation amount per channel exists in the original, against what its structure suggests.** `CV1Range` and `CV2Range` appear at the declaration only: never read, never written, and never displayed. The amplitude is hardcoded there (`map(randMod, 0, 1023, -5, +5)`). The format of §11.1 therefore needs **no** range byte, and §10.4 below loses nothing: its 31 zones cover the full scale. The amount does exist in the original, but **at the global level of the tempo** (`bpmModulationRange`, 1 to 5, displayed ×10). The project keeps it as it is.
— *the previous wording, replaced on 2026-08-22:* Each channel routes **at most one** source out of `none / CV1 / CV2`, a mutual exclusion, as in Phase 2. The modulation is an **additive offset and then a clamp**, applied to a **base** set on the screen and persisted: the CV never overwrites that base.
The **global BPM modulation** of Phase 2 is kept as it is: global, and not per channel. It composes with the SUBDIV of the channel, so there is **no priority to settle**. The mention "and the priorities" of the old wording was a false problem.
### 10.2 Destinations — per channel
Destinations: `none / PATTERN / LENGTH / RESET / STEP`. The choice is **explicit**. Phase 2 deduced it from the **mode** of the channel, and that is no longer enough since LENGTH became an execution state per channel (§5.2): a channel in sequencer mode now holds **two** modulatable parameters instead of one.

⚠️ **THE DESTINATIONS DEPEND ON THE MODE SINCE 2026-09-04, decided by the owner.** The paragraph above says the choice is explicit and never deduced from the mode. That now holds **for the SEQ mode alone**:

\| Mode \| What `MOD` modulates \|
\|---\|---\|
\| `CLOCK` \| the `SUBDIVISION`, **as in the original** \|
\| `RANDOM` \| the `SKIP CHANCE`, **as in the original** \|
\| `SEQ` \| one of `PATTERN`, `LENGTH`, `RESET` or `STEP`, the FlexSeq extension \|

**The reason the paragraph above gave still stands, and it is exactly why the rule splits.** A channel in SEQ mode holds two modulatable parameters, so there the choice must be explicit. A channel in CLOCK or in RANDOM holds **one**, which is its main parameter, so the mode names it without ambiguity — and that is what the original does (`UI.ino:134,166-172`).

**What this restores.** `docs/original-conformity.md` recorded `MOD` as an omission of FlexSeq. Routing a CV to the subdivision or to the skip chance was impossible, because neither was in the destination list. This decision puts the feature of the original back.

✅ **THE `MOD` FIELD OF A SEQ CHANNEL HOLDS TWENTY-ONE VALUES, decided by the owner on 2026-09-05.** One field carries the routing of **both** inputs. **The position names the input**: what stands before the slash goes to `CV1`, what stands after goes to `CV2`, and a dash means that input is not routed. The four destinations are written with their initial — `P` for `PATTERN`, `L` for `LENGTH`, `R` for `RESET`, `S` for `STEP`.

\| Group \| Values \| Count \|
\|---\|---\|---\|
\| not routed \| `OFF` \| 1 \|
\| `CV1` alone \| `P/-` `L/-` `R/-` `S/-` \| 4 \|
\| `CV2` alone \| `-/P` `-/L` `-/R` `-/S` \| 4 \|
\| both inputs \| `P/L` `P/R` `P/S` `L/P` `L/R` `L/S` `R/P` `R/L` `R/S` `S/P` `S/L` `S/R` \| 12 \|

**The symmetry is complete**, and that is the point of the shape: every destination is reachable from either input, alone or paired, so **no patch cable ever has to move**. The reverse of each pair is offered, which is why there are twelve ordered pairs and not six.

⚠️ **The field does NOT offer two inputs on the SAME destination**, so `P/P` is not in the cycle. ⚠️ **The engine keeps that capability, and nothing is removed**: §10.4 still adds the two zones and clamps once, the golden vectors `length_two_sources_*` and `pattern_two_sources_*` still hold, and the range of −30 to +30 that STEP absorbs by its modulo is unchanged. The owner weighed the removal on 2026-09-05 and refused it, because it would have reversed the decision of 2026-08-22 and emptied six normative vectors.

**The label of a routing is TOTAL, and the cycle is not.** The function that names a routing accepts the twenty-five combinations the format can hold, so a same-destination routing displays as `P/P` and the screen never lies. The rotation walks the twenty-one values above and can never produce the other four. **No marker of error is needed**, and no state is undisplayable.

⚠️ **The two destinations of the table above that do not exist — `SUBDIVISION` in `CLOCK` and `SKIP CHANCE` in `RANDOM` — are NOT in lot 13, by a decision of the owner on 2026-09-05.** Lot 13 wires the field on the four destinations that already exist and are measured on the pins. The two others need a quantisation rule that §10.4 does not carry: its grid is dimensioned from the sixteen patterns, while the subdivision is an index into a list of twenty-five and the skip chance runs from 0 to 10. A `CLOCK` or a `RANDOM` tab therefore offers nothing to choose, and its `MOD` field **refuses the rotation**. ⚠️ **It still NAMES the routing the channel carries**, because a routing survives a change of mode: a channel routed in `SEQ` and then put into `CLOCK` reads `P/-` and not `OFF`. Showing `OFF` there would be false.

✅ **LOT 13 IS DELIVERED, 2026-09-05: the field is wired and the routing reaches the pins.** The rotation writes both destinations of the channel through `setCvDestination`, and the label derives from them — there is no parallel field, so the screen and the controller cannot disagree. The routing lands in bytes 7 and 8 of the channel record, which lot 10 reserved, so **the format does not move and no version changes**.

**Measured on the pins**, by the `MOD` course of the gesture probe: a channel in `SEQ` plays 16 steps, `1536` ticks, while `CV1` is injected at 4150 mV and nothing is routed. **Two detents on `MOD`** put `CV1` on `LENGTH`, and the same channel plays `2496` ticks, so 26 steps — the base of 16 plus the zone of +10. Two counter-proofs turn it red: one detent routes `PATTERN` instead, and the CV at the module's measured zero leaves the period at 1536.

**Measured on the panel**: the `CONFIG PATTERN` page inks **1015 pixels** with `MOD: P/L`, and the `TypeScript` mirror renders the same number row by row. **Footprint: RAM +6 B, Flash +404 B**, stack unchanged at **216 B**.

⚠️ **The mechanism does NOT exist yet, and lot 11 does not build it.** Lot 11 draws the `MOD:` line, and it reads `OFF`, which is true: no channel can be in any other state until the modulation of the subdivision and of the skip chance is implemented. That belongs to the CV routing lot, 13. The storage question — which code carries "the main parameter of the mode" in bytes 7 and 8 of the channel record — is settled there and not here. `NONE` staying 0 means any earlier image still reads without migration.

⚠️ **The contradiction this closes** was line 88 of `docs/open-risks.md`, opened 2026-09-04: §12.1 gave a CLOCK tab a `MOD:` line while §10.2 offered no destination it could point at.
- **PATTERN** — the channel plays `template[clamp(selectedPattern + f(cv), 0, 15)]`, the derived index, at the step boundary. The selected pattern that the user sets and the persistence stores does not move. The channel plays a separate copy of the template at the derived index. Its own instance keeps its edits, and the edit always goes into the instance, so a modulation destroys nothing (§5.0). ⚠️ **SUPERSEDED on 2026-09-15**: there is no copy any more. The channel plays `bank[clamp(selectedPattern + f(cv), 0, 15)]`, the derived index, at the step boundary, from the **shared bank in RAM**. No EEPROM read, no buffer. The `EDIT` screen shows the **played** pattern, and it is **read only** while a source of the channel is routed to `PATTERN` — §5.0, amendment of 2026-09-15.
- **LENGTH** — `effectiveLength = clamp(base + f(cv), 1, MAX_LENGTH)`, at the step boundary. `MAX_LENGTH` is **36 since lot SF3**, 2026-08-30.
- **STEP** — a **read shift**: `readStep = positiveModulo(localStep + f(cv), effectiveLength)`. The clock keeps driving `localStep`, and **nothing is mutated**, so a return of the CV to zero puts the read exactly where it would be. §9 stays intact. ⚠️ **The result always holds `0 ≤ readStep < effectiveLength`**, for every valid input. §10.4 carries the range of `f(cv)`.
- **RESET** — per channel: `localStep = 0` and the accumulator of ticks to 0. It applies **at once** (§10.3).
⚠️ **THE RATCHET FOLLOWS `readStep`, and not `localStep` — decision E3.4-1, 2026-08-31.** The step plays the content of `readStep` and the ratchet of `readStep`. The ratchet is a property of the step (§6.3), so the two come from the same step. To read the content of one step and the ratchet of another produces a hybrid event.
**STEP stays a read shift all the same, and the wider reading is REFUSED.** The channel maps `localStep` to `readStep`, and no content changes. ⚠️ **A consequence to know:** a TRIPLET on `readStep` stretches the duration of the step (§6.3), so the CV STEP can change the progression of the channel in time.
**The absolute position is set aside** for STEP (`localStep = quantize(cv)`). The channel would stop advancing on its own, the CV would become its clock, and §9 (`triggered = onset ∧ active step`) would collapse for want of an onset. That would be a **new channel mode**, and not a CV destination.
**The routing survives a change of mode**: it is kept, it is ignored while the mode does not suit it, and it applies again on the return. Phase 2 erased it because it was only **implicit** there. A setting placed explicitly does not disappear in silence.
**The matrix of the destination by the mode — decided in F0, 2026-09-01.**
<table header-row="true">
<tr>
<td>Destination</td>
<td>SEQ</td>
<td>CLOCK</td>
<td>RANDOM</td>
</tr>
<tr>
<td>`PATTERN`</td>
<td>Y</td>
<td>N</td>
<td>N</td>
</tr>
<tr>
<td>`LENGTH`</td>
<td>Y</td>
<td>N</td>
<td>N</td>
</tr>
<tr>
<td>`STEP`</td>
<td>Y</td>
<td>N</td>
<td>N</td>
</tr>
<tr>
<td>`RESET`</td>
<td>Y</td>
<td>Y</td>
<td>N</td>
</tr>
</table>
`Y` means the destination acts. `N` means it does not act, and the routing stays.
**Outside `SEQ` the zone of a source routed to PATTERN, LENGTH or STEP holds 0.** A real change of mode puts that zone back to 0. So the derived value returns to its base at once, and the first step after a return to `SEQ` plays the base. ⚠️ **The invariant is this: outside `SEQ`, every zone holds 0.** RESET carries no zone, because it works on an edge (§10.5).
### 10.3 When it applies
**At the step boundary, except for RESET.** Nothing changes in the middle of a step, because the current step would otherwise change its content, ratchet included, on the way. This lock also bounds the dependency on the history that §7 accepts: **at most one** fold of the playhead per step, instead of several hundred per second under a continuous CV.
The boundary of a **step**, rather than the end of a **pattern**, is a deliberate choice. "The end of the pattern" is not a shared moment: each channel holds its LENGTH and its SUBDIV, and a TRIPLET ratchet **stretches its time** (§6.3), so the ends of the loops drift independently. To wait for the end of the pattern would mean to wait for an unpredictable delay. That delay reaches `MAX_LENGTH` steps, and `MAX_LENGTH` is **36 since lot SF3**, 2026-08-30.
**THE ORDER AT THE STEP BOUNDARY IS A CONTRACT — decision E3.4-4, 2026-08-31.** At each step boundary the channel gives this order:
1. `localStep` advances with the PREVIOUS effective length;
2. the active CV destinations apply;
3. the new `effectiveLength` holds;
4. `localStep` folds if that length requires it;
5. `readStep` comes from the NEW `effectiveLength`;
6. the content AND the ratchet come from `readStep`;
7. the duration and the trigger count of the step come from that ratchet.
⚠️ **The requirement is the OBSERVABLE order, and not a sequence of internal calls.** Any realisation that gives this order satisfies the contract.
**Points 6 and 7 read ONE pattern.** On the boundary where the derived PATTERN index changes (§10.2), the content and the ratchet of the step come from the same pattern. The step never plays the content of the new template with the ratchet of the previous one. The realisation is recorded in ADR 0011.
**Point 5 uses the length of AFTER the boundary — decision E3.4-2.** A CV that takes LENGTH from 12 to 8 gives a `readStep` inside `[0, 7]`. The previous length never serves.
**Point 4 folds at once — decision E3.4-3.** The state "length 6, `localStep` 10" must never exist. ⚠️ The fold happens **only** when `localStep` falls out of range: §7 forbids an arbitrary jump of the playhead.
**RESET is the exception: it is immediate.** A reset that waits is not a reset. It also puts the step clock of the channel back in phase, which is the hard synchronisation people expect. The channel returns to its local step 0 and is **armed**: its entry onset comes out on the **next tick**, and never in the instant. To fire at once would send a burst of triggers on a jittery input, and it would break §9. What that onset plays is the step the channel reads, `readStep` (§10.2). That step is step 0 when STEP is inactive or its zone is zero. Otherwise it is the step selected by the STEP offset, because a reset does not clear the CV zones.
**The armament is an acquired event, and a change of mode never clears it — decision D80, 2026-09-02.** The mode at the moment of the consumption interprets the onset. The semantics are the same for a CV reset and for a global reset (§8, decision D79).
### 10.4 Quantisation (PATTERN, LENGTH, STEP)
**The mechanism is common to the three destinations.** The firmware quantises the CV into zones, and a **hysteresis** holds the current zone. A value must cross a boundary clearly to change, and it must come back as far to change again. That is the idiom of the Eurorack quantisers. ⚠️ The implementation computes that condition from the **centre of the current zone**, and the two forms are equivalent. A check over the 31 zones and the 1025 CV values found **0 divergence**.
**The grid is dimensioned from PATTERN.** The bank holds 16 patterns, so the indices run 0 to 15. To reach any index from any base, the offset must run **−15 to +15**, which gives **31 zones**. LENGTH and STEP reuse that grid.
**The real geometry: 31 zones covering the range −512 to +512.** 29 zones are **33 ADC units** wide, so about 0.32 V. The two clamped extreme zones are **34** units wide. The coverage is exact: the range holds 1025 values, and every one falls in exactly one zone. ⚠️ **These are not uniform zones**, and the two wider ones are the effect of the clamp. They are what puts ±512 inside a zone.
**The hysteresis is bounded by the measured noise, and not by a figure this document fixes.** The noise at rest is **−26 ± 3** on both inputs (§10.5). The hysteresis must therefore stay well above ±3, and the current realisation is **about a quarter of a zone**. That is well above the noise of the converter. The value lives in `lengthcv::HYSTERESIS`, and the tests hold it.
⚠️ **The full-range alternative of 71 zones is SET ASIDE, and the reason must survive.** Its zones would be about 14 units wide, so its hysteresis would be about 3.6, which is the order of the noise itself. A later optimisation must not bring it back without meeting that objection.
Combined with the lock per step (§10.3), the jitter cannot produce more than one change per step.
**PATTERN: the 31 offsets cover the whole bank from any base.** A consequence of the "base + offset" model: at the base A1, which is 0, the negative half of the CV has **no** effect, because the clamp crushes it. The project therefore puts the base **in the middle of the bank**, to hold both directions.
**LENGTH: the same grid, and the reach is PARTIAL.** The lengths run 1 to 36, so 36 values against 31 offsets. The CV therefore **cannot reach every length from every base**:
<table header-row="true">
<tr>
<td>Base</td>
<td>Lengths the CV reaches</td>
</tr>
<tr>
<td>1</td>
<td>1 to 16</td>
</tr>
<tr>
<td>8</td>
<td>1 to 23</td>
</tr>
<tr>
<td>18</td>
<td>3 to 33</td>
</tr>
<tr>
<td>21</td>
<td>6 to 36</td>
</tr>
<tr>
<td>36</td>
<td>21 to 36</td>
</tr>
</table>
⚠️ **Do not read "±15" as a full sweep of the length range.** To reach every length from every base would need offsets −35 to +35, so 71 zones, and the paragraph above sets that option aside.
**STEP: the offset is ABSOLUTE, and it holds −15 to +15 per source — decision E3.3, 2026-08-31.** STEP reuses the grid of 31 zones. The two sources **add up before the transformation**, as §10.1 asks. ⚠️ **STEP wraps, and it does not clamp.** LENGTH and PATTERN add and then clamp; STEP adds and then takes the positive modulo of §10.2. Two sources therefore give a sum of −30 to +30, and the modulo absorbs it.
**`+N` always means N steps after `localStep`, whatever the length.** That property is the point of the decision.
⚠️ **The PROPORTIONAL offset is REFUSED, and the reason must survive.** It would cover the whole cycle at any length. But at a constant CV, a change of LENGTH would then move the read position too. LENGTH is itself modulable, and §10.3 applies both at the same step boundary.
**The reach depends on the number of routed sources.** With **one** source, the channel reaches **31** of the 36 positions from any `localStep`. The five it misses are `localStep + 16` to `localStep + 20`, modulo 36. ⚠️ **Those five move with `localStep`**, so they are not a fixed range. With **two** sources on STEP, the sum reaches all 36. The clock reaches every position in both cases.
### 10.5 RESET — edge detection
`AnalogInput::IsRisingEdge()` **must not be used**. `old_read_` is declared `uint16_t` there while `read_` is `int16_t`: a negative previous value becomes a large positive one. So "it was high" is true **every time it was in fact negative**, and a crossing from negative to positive produces **no** edge. That is the most natural case on a bipolar input. The anomaly is audited, `test_analog_input` reproduces it, and it is **not fixed upstream** — verified on 2026-08-20: `analog_input.h` is identical 3 commits after the pinned commit.
FlexSeq therefore implements its own detection:
- **a Schmitt threshold**: it arms above **+1 V** and it re-arms below **+0.5 V**, so **+102** and **+51** in `Read()` units. +1 V is the usual design point of the Eurorack trigger inputs: above the noise, and below the 5 to 10 V that the modules send. The gap of 0.5 V **is** the hysteresis, so no debounce is necessary. The `GATE_THRESHOLD = 0` of libGravity is unusable as it is: it puts the threshold in the middle of the scale, where a signal that wanders makes the detection chatter;
- **the previous state bit is initialised explicitly** to "low", which removes the false edge at the start. `read_` and `old_read_` are not initialised in libGravity;
- **an edge only, and never a level**: a gate held high produces **one** reset, and not a stream;
- **a latch**: the event is held as soon as it is seen, and the engine then consumes it. That latch is what makes a short pulse survive a long pass of the loop. The pulse must be **seen**, and not seen at the right moment.
#### VERIFIED ON THE MODULE — 2026-08-22
`CvGate` is validated on hardware, in **both** regimes, through `env:bringup`:
- **Edge.** An external clock into CV1: one edge per pulse, and the rhythm **follows the tempo** across a change of 4:1, at 30, 60 and 120 BPM. No internal artefact can scale with the tempo of an external source. That is what makes the check conclusive, although the count was made by eye.
- **Level.** An output of the Gravity looped back into its own CV1: the input rises to 512 and falls back to 153, once every 6.4 s, dozens of times, and it produces **zero** edge. An edge and not a level, demonstrated with a signal whose shape we produce ourselves.
- **A cold start.** The counter reads 0 and it stays there: **no false edge at the initialisation**. The explicit initialisation of the previous state bit, placed against the anomaly of libGravity, holds on the hardware.
**The noise at rest is measured: −26 ± 3**, identical on the two inputs, with nothing connected. The arm threshold at +102 therefore keeps **128 points of margin**, so more than forty times the amplitude of the noise. The choice of +1 V is no longer a design principle: it is a figure.
### 10.6 Cost and dependencies
**Cost:** 2 bytes of state, one comparison per routed channel and per pass of the loop, and **no extra read of the converter**. `Gravity::Process()` already calls `cv1.Process()` and `cv2.Process()` at every pass. No division, and no new interrupt.
**A useful property:** several channels can route the **same** source to RESET. One pulse resets them all, which gives a nearly global reset with no extra mechanism. RESET also composes cleanly with STEP, which is only a shift at the read.
**SETTLED AND IMPLEMENTED on 2026-08-20: the CV is sampled UNDER INTERRUPT, and the guarantee is 1 ms.**
The measurement drove the decision, in two steps. The CV was read once per pass of the loop, and the worst pass goes above 15 ms with the OLED render active (§14). A shorter pulse could therefore pass unnoticed, while a Eurorack trigger usually lasts 1 to 10 ms. The first path tried was to reduce the cost of the drawing (§12): a real gain on the median, but the **worst** case hardly moves. The owner of the PRD therefore settled it: **the project guarantees 1 ms**, and the converter goes under interrupt.
**What that implies.** FlexSeq takes **ownership of the ADC**. `Gravity::Process()` calls `cv1.Process()` and `cv2.Process()`, so a blocking `analogRead`, and that is incompatible with conversions driven by an ISR. `main.cpp` no longer calls that function, and it calls its pieces instead, the buttons and the encoder. The outputs were already driven explicitly, so FlexSeq no longer depends on `Gravity::Process()` at all, and not on its uninitialised loop index either (§18). The calibration stays read on the `AnalogInput` objects of libGravity, which hold it.
**Rate.** A prescaler of 128 gives 13 × 128 cycles, so **104 µs** per conversion, with the two inputs in alternation. That is one input every **~208 µs**, so 4 to 5 samples inside a pulse of 1 ms. The **ISR restarts the conversions**, and they are not left free-running: to change `ADMUX` while free-running races with the start of the next conversion, and the sample could go to the wrong input. No timer is used, because uClock owns Timer1.
**Cost.** An ISR of about 57 cycles every 104 µs, so **5.6 % of CPU** on hardware. That fraction is *measured*, §14. The figure of 4.9 % published before 2026-08-21 came from a badly measured ISR rate. RAM **+24 B**, Flash **+354 B**.
**Verified:** `tools/run-cv-capture-probe.sh` — pulses of 1 ms injected under a real load, with the OLED render active: **27/27 seen, 0 missed**. The edge detection itself, `CvGate`, is a pure component, tested natively with 13 assertions.
---
## 11. Persistence
> **Impact of the new model, to design.**
- **Content:** 16 shared patterns, **15 bytes** each, 3 for the steps plus 12 for the ratchets in nibbles. The firmware saves them **once only**, so **240 B**, and not 6×16.
- **Per channel:** `selectedPattern` plus the **base of LENGTH** plus `subdiv` plus `barLength` plus the **CV routing**, the source and the destination (§10). The firmware saves the length **per channel**, and no longer "with the pattern". And it persists the **base**, and never the value the CV modulates.
- No dynamic allocation, and inside the RAM and Flash budget. The EEPROM format is **frozen on 2026-08-22 and implemented on 2026-08-23** — see 11.1.
### 11.1 Format — FROZEN on 2026-08-22
⚠️ **To overwrite the EEPROM of the original would be IRREVERSIBLE with our tools.** The optiboot bootloader can neither read nor write the EEPROM (§2). If FlexSeq wrote over the data of the original firmware, nobody could put that data back. It would take an ISP programmer, or a restoration firmware still to write. And §17 and §19 set the **restoration of the original firmware** as a constraint of the project: we know how to restore the binary, because the Flash backup exists, and we do not know how to restore its settings.
**Hence the decision, and it costs nothing: FlexSeq writes from the address 384.** The original firmware occupies **0 to 320** plus the byte **1023**, a layout established at §4.1. 702 bytes stay free, and FlexSeq asks for 304. The consequence: we can flash the original firmware again and **find its patterns, its calibration and its settings intact**, with no extra hardware.
**THE FORMAT IS AT VERSION 2 — designed on 2026-08-22, implemented on 2026-08-23 (lot 10).** The arrival of the three modes (§4.2) and of the second CV routing (§10.1) takes the record per channel from **6 to 9 bytes**: the 4 that existed, the pattern, the LENGTH, the SUBDIV index and the separation, plus **mode**, **offset**, **skip chance**, **CV1 target** and **CV2 target**. No range byte — see §10.1. The image goes from **286 to 304 bytes**, and the version byte from **1 to 2**. At 384 + 304 = 688, we stay far from the byte 1023 of the original.
⚠️ **THE FORMAT MOVES TO VERSION 3 — decided on 2026-08-23.** The conformity audit produced two decisions that touch the global zone (§16): the separation of `MODE` and `PPQN` comes back, and `RANGE` comes back. `MODE` and `PPQN` are **two views of the source byte**, so they cost nothing (§8.1). Only `MOD` and `RANGE` add themselves. The global zone goes from **3 to 5 bytes** — the tempo (2), the source (1), `MOD` (1) and `RANGE` (1). **The version byte goes from 2 to 3.**
⚠️ **The total of 306 bytes announced here is SUPERSEDED.** It came from before the 36-step foundation, and from before the template / instance model. The global zone of 5 bytes is kept as it is. **The size of the v3 image is fixed further down, at 588 bytes**, and that table is the authority.
**The two decisions share the same change of version**, and that is why the project takes them together: one return to the defaults instead of two.
**What the return to the defaults takes away**: the FlexSeq state written on the module since the first production flash. What it does not take away: the settings of the original firmware, below the address 320, which no write of FlexSeq reaches.
**This had to happen BEFORE the first production flash, and it is done.** A change of format starts from the defaults again and it loses the patterns created **inside FlexSeq**. Those of the original firmware, below the address 384, are not at risk. The production firmware never ran on the module, so no v1 image exists anywhere: the move from 1 to 2 lost nothing.
**Three facts established at the implementation.**
- **The two CV target bytes are reserved, and not live.** They return 0, and a stored value is ignored. That is exactly the reason to reserve them now: the CV routing (§10.2) will fill them **without a change of format**, so without a return to the defaults.
- **A byte out of range is refused, and never applied**, and the rest of the record loads all the same. A mode at 3, a skip chance at 99: the previous value stays, and the neighbouring record reads normally.
- **`resetToDefaults()` puts the three new fields back to their default.** Without that, a refused version byte would leave the previous mode in place.
**The offset holds on ONE byte, and the project keeps that limit as it is.** A decision of the owner, 2026-08-23. The original firmware declares `uint8_t offset` (`Gravity.ino:69`), so the domain stores a `uint8_t` too: the cap of 255 is the type. An accepted consequence, and **not a defect to fix**: above SUBDIV `/2` a step lasts more than 256 ticks. The offset then no longer reaches the end of the step, exactly as in the original.
**Measured AVR cost of lot 10:** RAM **−6 B**, because the offset moves to one byte over six channels, and Flash **+236 B**. The footprint is 1725 / 28774 B, the stack peak 207 B, and 410 B stay under the guard. 32 mutants, and 32 detected.
**304 bytes from the address 384 — version 2, in service since 2026-08-23:**
<table header-row="true">
<tr>
<td>Zone</td>
<td>Size</td>
<td>Content</td>
</tr>
<tr>
<td>Header</td>
<td>1 B</td>
<td>the version byte, checked before any load</td>
</tr>
<tr>
<td>Patterns</td>
<td>240 B</td>
<td>16 × 15 B, the shared bank</td>
</tr>
<tr>
<td>Per channel</td>
<td>54 B</td>
<td>6 × 9 B: the chosen pattern, the base LENGTH, the SUBDIV **index**, the separation, the mode, the offset, the skip chance, the CV1 target, the CV2 target</td>
</tr>
<tr>
<td>Global</td>
<td>3 B</td>
<td>the tempo on 2 B, the clock source on 1 B</td>
</tr>
<tr>
<td>Preferences</td>
<td>6 B</td>
<td>the screen rotation, the encoder direction, the calibration offset per input</td>
</tr>
</table>
**Three choices explained.** The **version byte** takes the principle of the `memCode` of the original: if the byte does not match, the firmware ignores the content and starts from the defaults. Without it, a change of format would read old bytes as if they were valid. **SUBDIV as an index and not as a value**: the list holds 25 values, and an index fits one byte where the raw value would ask for two, so 6 more. **The calibration as an offset alone**: libGravity models `low`, `high` and `offset`, so 6 bytes per input. But the default measured on the module is an offset, −26 on both inputs with a correct scale, so 2 bytes per input are enough. That is to confirm at §10 when the calibration is implemented.
**The quiet delay is 3 seconds** after the last change, decided by the owner on 2026-08-22. It is long enough not to write while somebody turns the encoder, and short enough that a power cut just after an edit loses nothing.
- **A deferred write (decided 2026-08-20).** The project keeps the semantics of the original: the `EEPROM.put` of Arduino **compares before it writes** (`update()` byte by byte), so it writes only the bytes that really changed. **Wear is therefore not the problem** — one byte per newly activated step, against 100 000 cycles per cell. The problem is the **time**: an EEPROM write on AVR takes about 3.4 ms, **and the loop waits during them**, plus the read-back for the comparison at every call. The firmware therefore writes **after a quiet delay** that follows the last change, and **never right after a musical event**. The original called `saveState()` on every recording hit, and it rewrote the whole state. That meant more than 300 bytes read back each time, and it put the block at the worst place.
**⚠️ FORMAT IN SERVICE — version 3, settled on 2026-08-26, ACTIVATED ON 2026-08-28 by the commit `815546b`.** The table above describes version 2, which no longer runs. `main.cpp` builds a `PersistentImageV3` and calls `bootstrap()`. The version byte actually written is **3**, at the address 384, observed on a simulated AVR and not deduced.
**There is no migration from version 2.** A valid v2 image is **refused** and the defaults are taken, which starts the FlexSeq state from zero once. The settings of the original firmware, below the address 320, are never touched.
**The image holds 588 physical bytes, and the periodic scan covers 204 logical bytes only.** Those are the header, the six instances, the channels, the global zone and the preferences. The **384 bytes of templates** stay OUT of the scan, and a gesture reads or writes them (ADR 0006). `PersistentImageV3::addressAt()` turns a logical index into an address, and it is the **only** place where that mapping lives.
**⚠️ The version holds the LAST logical index, 203, so it is the last write of a scan.** It validates the whole image, and not only its own byte: a power cut anywhere leaves a version that is not 3, and the next start begins again. Version 2 wrote it **first**, and that contract does not change for the v2 class, which the tests still exercise.
<table header-row="true">
<tr>
<td>Zone</td>
<td>Size</td>
<td>Offset</td>
<td>Address</td>
</tr>
<tr>
<td>Header — the version byte</td>
<td>1 B</td>
<td>0</td>
<td>384</td>
</tr>
<tr>
<td>**Templates** — 16 × **24 B**: 5 of steps, 18 of ratchets, **1 of length**</td>
<td>**384 B**</td>
<td>1</td>
<td>385 – 768</td>
</tr>
<tr>
<td>**Instances** — 6 × **23 B**, the pattern each channel plays, **with no length**</td>
<td>**138 B**</td>
<td>385</td>
<td>769 – 906</td>
</tr>
<tr>
<td>Per channel — 6 × 9 B, unchanged</td>
<td>54 B</td>
<td>523</td>
<td>907 – 960</td>
</tr>
<tr>
<td>**Global** — the tempo (2), the source (1), **`MOD` (1)**, **`RANGE` (1)**</td>
<td>**5 B**</td>
<td>577</td>
<td>961 – 965</td>
</tr>
<tr>
<td>Preferences — unchanged</td>
<td>6 B</td>
<td>582</td>
<td>966 – 971</td>
</tr>
<tr>
<td>**Total, from the address 384**</td>
<td>**588 B**</td>
<td></td>
<td>**384 – 971**</td>
</tr>
</table>
**51 bytes stay free, from 972 to 1022.** The address **1023** carries the `memCode` of the original firmware, and FlexSeq never writes it.
**`MOD` and `RANGE` are RESERVED, and that is a decision of format, and not an arithmetic consequence.** The owner decided it on 2026-08-26. The two bytes exist in version 3 from now on, and they are **inert**: the firmware neither reads them nor writes them while the BPM tab (§16) does not exist. The reason is explicit. The size of an image is part of the contract of the format. To reserve the place now avoids a later rework of the layout, and above all it **avoids a second return to the defaults**. It is the same choice as the two CV target bytes of the channel record, reserved since version 2 and still inert.
**The instances are persisted** (decided on 2026-08-26). A power cut therefore does not lose the work of the user. See ADR 0006 and its amendments.
**The content of a pattern occupies 23 bytes** — 5 of steps, and 18 of ratchets. The **bits 36 to 39** of the fifth byte belong to no step: they are **canonically zero**. The codec forces them to zero on the write, and it masks them on the read. See ADR 0007 and its amendment.
**The length of a template runs from 1 to 36.** The upper bound is the capacity of the `Pattern`, and **not** the interface cap `MAX_LENGTH`. The two quantities stay distinct, and they hold the same value of **36 since lot SF3**, 2026-08-30. On the write, a length out of range is **clamped**. On the load, it is **refused**, and the content already read is not lost.
**⚠️ THE FORMAT MOVES TO VERSION 4 — decided on 2026-09-15, §5.0 amendment of that day.** The patterns are shared again, so the image carries **one bank of sixteen** and no template, no instance and no length byte. The whole image is **scanned**: the bank is live content, and an edit writes one byte after the quiet delay, as an instance did under version 3. The version byte goes from 3 to **4**, and it stays the last logical index, so the last write of a scan. **There is no migration**: a valid version 3 image is refused and the defaults are taken, which seeds the sixteen factory patterns once. The version 3 code leaves the firmware and the tests; the version 2 class stays as it is, as the witness that another version is refused, and a test guards the refusal of a version 3 image.
<table header-row="true">
<tr>
<td>Zone</td>
<td>Size</td>
<td>Offset</td>
<td>Address</td>
</tr>
<tr>
<td>Header — the version byte, **4**</td>
<td>1 B</td>
<td>0</td>
<td>384</td>
</tr>
<tr>
<td>**Bank** — 16 × **23 B**: 5 of steps, 18 of ratchets, **no length**</td>
<td>**368 B**</td>
<td>1</td>
<td>385 – 752</td>
</tr>
<tr>
<td>Per channel — 6 × 9 B, unchanged</td>
<td>54 B</td>
<td>369</td>
<td>753 – 806</td>
</tr>
<tr>
<td>Global — the tempo (2), the source (1), `MOD` (1), `RANGE` (1), unchanged</td>
<td>5 B</td>
<td>423</td>
<td>807 – 811</td>
</tr>
<tr>
<td>Preferences — unchanged</td>
<td>6 B</td>
<td>428</td>
<td>812 – 817</td>
</tr>
<tr>
<td>**Total, from the address 384**</td>
<td>**434 B**</td>
<td></td>
<td>**384 – 817**</td>
</tr>
</table>
**205 bytes stay free, from 818 to 1022.** The address 1023 carries the `memCode` of the original firmware, and FlexSeq never writes it. The rule of the canonical bits 36 to 39 holds for a bank record as it held for an instance. **The length of a pattern is no longer stored anywhere but in the channel record**, byte 1, from 1 to 36.
**A requirement on an earlier format.** The behaviour of the firmware in front of an image of a different version must be **explicit, deterministic and tested**. It is not left to the chance of a partial load.
---
## 12. UI
### 12.1 Interaction model — VALIDATED on 2026-08-22
**The chosen principle is hybrid.** The project keeps the structure of the original, and it redefines the edit only where the new model requires it: 36 steps, ratchets per step, and LENGTH per channel. The reason: §4 asks to keep the historical features, and the original already solved the problem of three controls for many functions. A constraint the owner set: **minimal cognitive effort** — to create or edit a pattern must ask for the fewest gestures possible.
**The tab bar IS the navigation**, as in the original:
```javascript
────────────────────────────
◔  [1] 2 3 4 5 6            ■
```
`◔` is the clock tab and the global parameters · `1` to `6` are the six channels, and the active one is inverted · `⚙` is the **global configuration page** · `▶` and `■` are the **Play/Stop indicator, OUT of the navigation**.
⚠️ **NAVIGATION SETTLED ON 2026-08-23, on the module.** The bar carries **eight navigable tabs**: the clock, the six channels, and then the **global configuration**. **At the far right, and out of the navigation, sits the Play/Stop indicator.** The encoder never stops on the indicator.
**What was missing, and what the code does today.** FlexSeq draws eight navigable tabs, and the eighth is a `drawBox(cx - 2, cy - 2, 5, 5)`, so a **filled square of 5x5**. The owner read it as a Play/Stop indicator on the module: that is exactly what a stop indicator looks like, and the name in the code, `drawSettingsGlyph`, carried an intent the pixels did not. **Two** things are therefore missing: the cogwheel, and the indicator.
**The original, for reference, read in its drawing code.** Seven tabs — the glyph `w` and then the digits `1` to `6` — and a **separate** status glyph at `x = 121`: `t` when stopped, `r` when playing, and drawn **only while the clock is internal** (`masterClockMode == 0`).
**THE CLOCK TAB — layout settled on 2026-08-23.** The number of fields **changes with the mode**, as in the original, whose `lastMenuItem` holds 1, 2 or 3 depending on the state:
- **`INT`**: the main parameter is the **tempo**. The fields are `MOD`, and then `RANGE` **if `MOD` is not `OFF`**;
- **`EXT`**: the main parameter is `EXT`, written large in place of the number. The field is `PPQN`;
- **`MIDI`**: the main parameter is `MIDI`, and there is **no field**.
The reason `PPQN` disappears in INT and in MIDI is not cosmetic: in those two modes the field **has no subject**, because the input is absent, or the MIDI standard forces it to 24. See §8.1.
✅ **`MODE` AND `PPQN` ARE DELIVERED — lot 17a, 2026-11-10.** The list above names the fields that follow `MODE`. `MODE` itself is a field in every mode, as in the original. The cursor positions are:
- **`INT`**: the tempo, and then `MODE`. The tempo takes the first position, as the pattern name does on a `SEQ` tab;
- **`EXT`**: `MODE`, and then `PPQN`. The large `EXT` takes no cursor;
- **`MIDI`**: `MODE` alone. The large `MIDI` takes no cursor.
The tab takes the three lines of the original. The large font `stkL` draws the tempo, `EXT` or `MIDI`. The label `BPM` shows under the tempo only: the original draws no label under `EXT` and `MIDI`. `SHIFT` plus a turn on the tab bar changes the tempo in `INT`, and it changes nothing in `EXT` and `MIDI`. `MODE` stops at `INT` and at `MIDI`, and `PPQN` stops at `24` and at `1`: no list wraps. When `MODE` changes, the cursor follows the `MODE` field to its new position.
⚠️ **A change of mode to `EXT` always starts at `PPQN = 24`.** It is a consequence of the single source byte (§8.1): the byte holds no rate while the mode is `INT` or `MIDI`, so the firmware cannot restore the last one. `MOD` and `RANGE` are not delivered: they belong to lot 17b, which is out of the scope (§5.0).
Measured cost: Flash **+82 B**, RAM **−34 B**, stack peak unchanged at 202 B. The RAM comes back because the labels of the old `SRC` field lived in RAM.
**THE GESTURES OF THE ENCODER — kept as they are, 2026-08-23.** Taken from the original card the owner supplied:
- **turn**: move through the current menu, or through the values of the selected parameter;
- **press**: enter the tab, or enter the edit of the value of the selected parameter;
- **long press** (about 1 s): go back;
- **SHIFT plus turn**: change the selected parameter quickly. **On the tab bar it changes the MAIN parameter of the tab.** **In EDIT PATTERN, on a step that is selected AND active, it changes the RATCHET of that step.**
⚠️ **THE RATCHETS MOVE ONTO A GESTURE OF THE ORIGINAL — decided on 2026-08-23.** The gesture invented for them, `press plus turn`, is **abandoned**. The ratchets and the triplet are now set by `SHIFT` plus turn, in EDIT, on an **active** step.
**This is not a saving of a gesture: it is a reading of the card.** The card says that `SHIFT` plus turn changes "the selected parameter". In EDIT, the selected parameter **is** the step under the cursor, and the ratchet is its value. FlexSeq therefore no longer needs a new gesture, and the rule of §1 no longer carries an exception: **the evolution of the SEQ mode happens with the gestures of the original**.
**Two consequences to settle at the audit, and not to discover afterwards.**
1. `SHIFT` plus turn in EDIT **changes the channel** today, a FlexSeq addition absent from the card. The combination is taken, so that gesture disappears or moves.
2. **The condition "active" does not exist in the code.** `adjustRatchet()` does not read the state of the step, and `toggleStep()` does not clear the ratchet when it deactivates a step. An inactive step therefore carries a ratchet in silence, and §11.1 persists it. What becomes of that ratchet — cleared at the deactivation, or kept and rendered with the step — is a **product decision** to take.
⚠️ **THE CHANNEL CHANGE INSIDE EDIT DISAPPEARS — decided on 2026-08-23.** `SHIFT` plus turn served there to change the channel, a FlexSeq addition absent from the original card, and the ratchets now take that combination. Nothing in the original firmware changes channel from the pattern editor, so this removal **restores** the navigation of the original. An accepted price: from EDIT, to change channel asks for a long press, a long press, a turn, a press and a press.
**THE SHORTCUT OF THE ORIGINAL TO THE SETTINGS IS KEPT — decided on 2026-08-23.** `Interactions.ino:84` opens the SETTINGS with **SHIFT plus a press longer than 2 s on the encoder**. That gesture stays, **on top of** the cogwheel tab: two paths to the same page, and one of them comes from the original. ⚠️ **The shortcut is NOT delivered.** The owner took it out of lot 14 on 2026-11-10, and the tab is the only path today.
**RETURN TO THE PREVIOUS PAGE — VALIDATED on 2026-08-23.** The long press keeps its meaning of "go up one level", and the rule below concerns the shortcut alone:
- the **shortcut** `SHIFT` plus 2 s stores the tab and the level it left — **one byte**;
- a long press on the settings page **returns there**, instead of falling onto the tab bar;
- to arrive at the settings **by turning** the bar stores nothing, and the long press goes up normally;
- the existing rule stays **first**: the long press closes an open field before anything else;
- to leave the settings **by turning** forgets the return point.
**One return point only is stored**, the one of the last shortcut. This is not a navigation history: the general history was **set aside**, because it costs RAM per level and it makes the "go back" gesture unpredictable. It would stop being "go up one level", which is what the card of the gestures announces.
⚠️ **One gesture is missing, and it explains an observation on the module.** `SHIFT plus turn` **does nothing on the tab bar**: `handleTabBar()` handles `EVENT_ROTATE` and `EVENT_PRESS` alone. The owner reported on 2026-08-23 that SHIFT seemed not to react, and on the bar it indeed does not. Line 31 of `docs/open-risks.md`.
**Two minor differences to check at the audit.** The long press of FlexSeq lasts **750 ms** where the card says about 1 s. Measure that in the original, and do not deduce it from the card. And two gestures of FlexSeq do not appear on the card: `SHIFT plus turn` in EDIT changes the **channel**, and `SHIFT plus a long press` in EDIT **clears the pattern**. If they are additions, this document must accept them.
**The navigation glyphs are the glyphs of the ORIGINAL.** A decision of the owner, 2026-08-23: the project takes the shapes of the original for the clock and for Play/Stop. And it **creates** a glyph for the global configuration, a **cogwheel**, because the original has no tab for that page. The original shapes are recoverable: `tools/decode-original-font.py` decodes the `velvetscreen` font of the original firmware glyph by glyph. **The provenance must be kept** — the font is GPLv3, like FlexSeq itself, so the reuse is compatible and only the attribution is due.
⚠️ **FOUR SCREENS FROM 2026-08-22, AND NOT THREE.** The owner **reverses** the sentence below, "no separate CONFIG PATTERN screen exists": they want one. The count becomes **the main screen · EDIT PATTERN · CONFIG PATTERN · the settings**.
**The page of a channel takes the shape of the legacy**: one large parameter on the left with its label under it, and **three** lines on the right. That large parameter **changes its nature with the mode**, as in the original:
\| \| CLOCK \| RANDOM \| SEQ \|
\|---\|---\|---\|---\|
\| large plus label \| SUBDIV · `SUBDIVISION` \| skip · `SKIP CHANCE` \| `A1` · `PATTERN` \|
\| 1 \| `MODE:` \| `MODE:` \| `MODE:` \|
\| 2 \| `OFFSET:` \| `SUBDIV:` \| `EDIT` \|
\| 3 \| `MOD:` \| `MOD:` \| `CONFIG` \|
**`CONFIG` opens the fourth page**, which carries `LENGTH`, `SUBDIV` and `MOD`. A happy consequence: the SEQ page no longer exposes SUBDIV, which brings it **closer** to the original, which had none either.
**THE RENDER OF A STEP — validated on 2026-08-23.** Five cases, in this order of priority:
- **active plus triplet**: a **filled** triangle;
- **active, another ratchet**: a filled disc **and the digit** under the step;
- **inactive plus triplet**: an **empty** triangle, the outline of the filled one on the same 5 × 5 grid. It was the only glyph to create;
- **inactive, every other case**: a ring;
- **the digit is never drawn on an inactive step**, and never when the rate of the channel makes the ratchet impossible (§6.3.1).
**The asymmetry is wanted**: a triplet acts on the time even when it is off, so to hide it would mislead. A ratchet `2/3/4/6` that is off acts on nothing, so to show it would clutter. The screen then shows exactly what has an effect.
✅ **IMPLEMENTED on 2026-11-10, lot 22.** `PatternScreenModel` carries the rate of the channel in one more field, `ticksPerStep`, and the renderer asks `ratchetFitsStep()`, the predicate the engine and the input already share (§6.3.1). The model of the `EDIT` screen is built by `editScreenModelOf()`, which the native tests compile. Measured cost: **Flash +144 B, RAM +2 B, stack +2 B**.
**The measure separation goes down into EDIT PATTERN**: it is a reading aid of the grid, a FlexSeq addition the original does not have.
**The glyph on the right of the bar is `▶`**, as in the original, and not the `■` written further down.
**Our own glyphs draw the large pattern name**, as they already draw the ratchet digits. Ten are enough: `A`, `B` and `1` to `8`. About 500 B estimated against 2646 for `logisoso26`, and no GPLv3 data.
State: **designed, and not implemented**, except the v2 format, which is implemented since 2026-08-23 (§11.1, lot 10). The layouts of CLOCK and RANDOM, and the navigation **inside** CONFIG, are **assembled by Claude from the original**. They wait for a validation of the whole. `WORKPLAN.md` holds the breakdown, lots 11 to 14.

✅ **VALIDATED ON 2026-09-04 BY THE OWNER, on drawn mockups.** The sentence above said the layouts of CLOCK and RANDOM waited for a validation of the whole. That validation is done: the owner read the ten target screens at their real size of 128 x 64 and accepted the layout. Nine decisions follow, and each one either fixes a point this section left open or supersedes a statement of it.

**1. The layout of a channel tab is the one described above**, and it is now validated: one large parameter on the left with its label under it, and three lines on the right. The geometry comes from the original's drawing code, and it was checked with the real font, glyph by glyph: the longest line is `OFFSET:` with `0/24`, and it ends at `x=117` of 127. Nothing overlaps and nothing overflows.

✅ **LOT 12 IS DELIVERED, 2026-09-04.** A channel in `SEQ` holds `MODE`, `EDIT`
and `CONFIG`, the same three lines as `CLOCK` and `RANDOM`, and `CONFIG` opens
the fourth page with `LENGTH`, `SUBDIV` and `MOD`. **Three fields left the tab
and each kept a way in**: `PATTERN` became the principal parameter, adjusted by
`SHIFT` plus rotation on the bar; `LENGTH` and `SUBDIV` went to the page; `SEP`
went to the header of `EDIT` (decision 11 below). Nothing became unreachable,
which is the ordering the paragraph below demanded.

⚠️ **THE DRAWING FOLLOWED ONLY ON 2026-09-05, and the paragraph above was true
of the controller alone.** Lot 12 moved the field list of a `SEQ` tab to `MODE`,
`EDIT` and `CONFIG`. It left the **screen** on the layout of before lot 11: four
fields `LEN`, `SUB`, `SEP` and `EDIT`, keyed to the cursors 1 to 4. A channel tab
carries three cursor positions, so two of those fields were **unreachable**, and
the two that were reachable showed a label that did not name what they did. The
`TypeScript` mirror carried the same fault, and the tests of both languages froze
it as expected behaviour.

**A channel tab now uses the layout of the original in EVERY mode**, and only the
content changes: the main parameter is the subdivision in `CLOCK`, the skip
chance in `RANDOM`, and the **pattern name** in `SEQ`. The three lines are `MODE`,
`OFFSET` or `SUBDIV`, and `MOD` outside `SEQ`; they are `MODE`, `EDIT` and
`CONFIG` in `SEQ`. `EDIT` and `CONFIG` are entries, so they carry no value.

⚠️ **`EDIT` is reachable from a channel in `SEQ` ONLY, and that is a decision of
the owner of 2026-09-05, not a defect.** `EDIT` is a feature of `SEQ`. A channel
in `CLOCK` or in `RANDOM` therefore has no `EDIT` field and no `CONFIG` field,
and the factory default is `CLOCK`. Any tool that wants the `EDIT` screen sets
the mode first, by the gesture a user makes.

**Measured**: the change RETURNS **RAM 15 B and Flash 340 B**, because the
four-field branch and the `legacyLayout` field of the screen model leave with it.
The panel of `env:mainscreen` inks **1003 pixels** on a `SEQ` tab, and the
`TypeScript` mirror renders the same number, row by row.

**The page is a STATE of the tab, not a fourth level.** Entering it switches the
field list; a long press clears it and returns to the tab, a second reaches the
bar. Its large parameter is the **pattern name** with the label `PATTERN`, chosen
by the owner on 2026-09-04, so the page says which of the sixteen patterns it
configures.

**2. Lot 11 delivers CLOCK and RANDOM, and it leaves the SEQ tab as it is.** Lot 12 then delivers the `CONFIG PATTERN` page and the target form of SEQ. The reason is not tidiness: the target form of SEQ sends `LENGTH` onto that page, so delivering it first would leave `LENGTH` **unreachable** between the two lots. The accepted price is that the layout of SEQ changes once.

**3bis. BOTH FONTS OF THE ORIGINAL ARE REUSED, and the cheaper path is the faithful one — decided by the owner on 2026-09-04, on a measurement.** The original draws with two fonts: `stkL` for the main parameter, and `velvetscreen` for every label. FlexSeq uses u8g2's `5x7` for everything.

\| Configuration \| Flash \| RAM \|
\|---\|---\|---\|
\| u8g2 `5x7` alone, before this decision \| 26236 \| 1502 \|
\| u8g2 `5x7` kept for the labels, plus `stkL` \| 26832 \| 1502 \|
\| **`velvetscreen` and `stkL`, both of the original** \| **26464** \| **1502** \|

**Taking both fonts of the original costs 368 bytes LESS than keeping u8g2's font and adding `stkL`.** u8g2's `5x7` weighs 804 bytes and `velvetscreen` weighs 437, so dropping the first pays most of the second. **RAM does not move at all**: u8g2 holds one font pointer and that field already exists.

**A second cost, and it is not in bytes.** The TypeScript preview already draws with `velvetscreen`. Keeping u8g2's font in the firmware would mean the module and its preview never show the same typography, and the divergence `tab_top_y` — 57 against 59, found by the geometry vector file of ADR 0012 — would stay open for good.

⚠️ **The work is not in the bytes either.** A 5 px font in place of a 7 px one moves every text of every screen, so the pixel proof of `tools/run-screen-dump.sh` changes, and so do the layout constants tuned for seven pixels. That is measured and re-established as its own step, never mixed with a step that adds fields.

**3. THE LARGE FONT OF THE ORIGINAL IS REUSED, and this SUPERSEDES the estimate below.** This section planned **ten** glyphs of our own, at about 500 bytes, for the pattern name alone. The original's `stkL` was decoded on 2026-09-04: **21 glyphs, 15 px wide at most, 23 px tall, 569 bytes**. The 21 are accounted for, and six of them are `E`, `X`, `T`, `M`, `I` and `D`, because the clock tab writes `EXT` and `MIDI` large. `GravityFW` and FlexSeq are both GPLv3, so **attribution is the only duty**, exactly as this section already decided for the navigation glyphs. The figures live in `docs/original-conformity.md`.

**4. THE GLYPH OF THE GLOBAL CONFIGURATION IS NOT A COGWHEEL, and this SUPERSEDES the sentence above.** This section says the project *creates a cogwheel*. A cogwheel at 5 x 5 is not readable, which the owner judged on the mockup. The chosen shape is **two sliders**, 5 x 5, and it is created by us. The glyph keeps the size of its neighbours in the bar, which are all 5 x 5. ⚠️ **THE SIZE IS 7 px BY 5 px SINCE 2026-09-09, and the sentence above says 5 by 5.** The owner chose the size on the render of the pixel mirror. At 5 px wide the knob of one slider touches the other slider, and the two read as one mark. ⚠️ **And the claim that every glyph of the bar is 5 by 5 was already FALSE.** §5.0 point 6 gives the grid of `PATTERNS` 7 px by 5 px, and the code drew it 7 px wide. A glyph of 7 px by 5 px therefore matches its neighbour, and the slot of the bar holds 12 px. ⚠️ **THE GRID OF `PATTERNS` IS REMOVED since 2026-09-14**, so the `CONF` glyph is now the only wide one. The size it took from that neighbour does not move.

**5. The entry marker of `EDIT` is NOT drawn.** The original draws a filled box of 11 x 11 at the right of that line, and only while the cursor sits on it. FlexSeq draws **one** mark and not two: the label `EDIT` is already inverted when the cursor is there. Decided by the owner on 2026-09-04.

**6. The `DONE` overlay clears the full width, and it carries no timer.** The original's clear rectangle starts at `x=18` while its labels start at `x=8`, so ten pixels of every line survive beside the box and read as a defect. FlexSeq clears the full width. And the overlay disappears on the **next press**, as in the original: an automatic return after two seconds was proposed and set aside.

**7. `FACTORY RESET` asks for a confirmation.** The original reboots at once, and one press destroys every pattern and every setting. FlexSeq adds a confirmation, and the owner made that conditional on the cost being close to zero. ⚠️ **The cost is estimated at 60 to 150 bytes and it is NOT measured**: it is measured inside the lot, and the owner accepts or refuses it then. ✅ **Measured on 2026-11-10 in lot 14: at least 114 bytes of Flash**, by a counter-build, so the figure is a floor. **The owner accepted that cost the same day: the confirmation stays.**

**8. The long press keeps its 750 ms.** This section asked for the threshold of the original to be measured instead of deduced from the gesture card. It is measured: **more than 300 ms** (`Interactions.ino:73`), where the card says about one second. FlexSeq is therefore slower than the original by 450 ms on every "go back", and that is a decision and not an oversight.

**9. The four lines of the global configuration sit at the baselines 18, 28, 38 and 48.** The original places them at 19, 30, 41 and 52, on a **separate screen with no tab bar**. In FlexSeq that page is a tab, so the bar holds the last eleven rows and the rule sits on row 53: the fourth line of the original would fall on it. The four lines therefore move up, and their spacing tightens from 11 to 10 rows. This is FlexSeq's own geometry, and the owner accepted it on 2026-09-04.
✅ **THE SETTINGS PAGE IS DELIVERED — lot 14, 2026-11-10.** The settings tab holds the four entries of the original, in its order: `CALIBRATE CV INS`, `ROTATE SCREEN`, `REVERSE ENCODER` and `FACTORY RESET`. The page carries **no title**: the selected tab already names the page. A short press on a line runs its action.
- **`CALIBRATE CV INS`** takes the present reading of each CV input as its zero. Nothing must be patched into the two inputs during the press. The stored calibration is now **applied** at each start, which it was not before this lot (§2).
- **`ROTATE SCREEN`** turns the image by 180 degrees at once and stores the choice.
- **`REVERSE ENCODER`** reverses the direction of the encoder at once and stores the choice.
- **`FACTORY RESET`** asks first. The line becomes `SURE: NO`, a turn switches it to `SURE: YES`, and a short press runs the word that is shown. `NO` comes first, and a long press cancels. The reset returns **everything** to the factory state, as in the original: the sixteen patterns, the six channels with their CV routing, the tempo, the clock mode, and the three settings. The CV inputs need a new calibration after it. It writes nothing under the address 384.
`DONE` shows after `CALIBRATE CV INS`, after `REVERSE ENCODER` and after a confirmed `FACTORY RESET`. The next press, short or long, clears it and does nothing else.
⚠️ **Two differences from the original, and both are named.** The original restarts the module after `FACTORY RESET`. FlexSeq resets in place, stops the transport and shows `DONE`, because the restart was the only answer the original gave. And the shortcut `SHIFT` plus 2 s on the encoder is **not delivered**: the owner took it out of lot 14 on 2026-11-10. The decision to keep it stands, and it needs its own lot, because `SHIFT` held for 750 ms clears the pattern in EDIT today.
✅ **The owner read the page on the module on 2026-11-10**, rack powered: the four lines, the rotation, the encoder reversal, the calibration, the refused and the confirmed reset, and the settings kept after a power cut.
Measured cost of the lot: Flash **+936 B**, RAM **+12 B**, stack peak 202 to **205 B**. The confirmation of `FACTORY RESET` costs **at least 114 B** of that Flash, measured by a counter-build, so the figure is a floor. The estimate of the lot was 300 to 500 B.
**10. `MODE` IS THE FIRST FIELD IN THE THREE MODES, and it is what makes the
mode reversible.** Decided 2026-09-04, during lot 11. The original places `MODE`
on the first of its three lines whatever the mode, and FlexSeq does the same. In
`CLOCK` and in `RANDOM` the tab holds three fields, so the field list **is** the
three lines of the original. In `SEQ` the tab holds six, and `MODE` takes index
0 ahead of `PATTERN`.

⚠️ **Without `MODE` in the `SEQ` list, the mode would be a ONE-WAY TRIP.** A
channel that enters `SEQ` would hold six fields, none of which changes the mode,
so nothing could bring it back to `CLOCK` or to `RANDOM`. That was a real defect
of the first form of lot 11, and two mutants revealed it.

**The index of a field is therefore a fact of the domain**, and no tool may hold
a copy of it. `UiController::SEQ_FIELD_INDEX_*` and `CONFIG_FIELD_INDEX_*`
publish them, and a test binds each to `fieldAt()` so the two cannot drift apart.
The harness of the gesture probe read a literal `1` until 2026-09-04, which the
arrival of `MODE` made wrong without any test saying so.

⚠️ **Their MEANING changed the same day, with lot 12, and the compiler named
every stale reader** — eleven sites failed to compile instead of failing
silently. `SEQ_FIELD_INDEX_*` is now `MODE` 0, `EDIT` 1, `CONFIG` 2, and
`CONFIG_FIELD_INDEX_*` is `LENGTH` 0, `SUBDIV` 1, `MOD` 2. **An index is
therefore no longer a unique key**: 0 is `MODE` on the tab and `LENGTH` on the
page. The burst limit of the harness keys on the FIELD for that reason; keyed on
the index it would have handed the limit of `LENGTH` to `MODE`.

**11. THE MEASURE SEPARATION LIVES IN THE HEADER OF `EDIT`, and it costs no new
gesture.** Decided by the owner on 2026-09-04, who refused a blind cycling
gesture and asked for an editable value in the header instead. The cursor ring of
`EDIT` gains one position above the grid: one detent left from step 1 goes up to
the header, a short press opens `SEP`, rotation cycles its five values with the
bars redrawing live, a second short press confirms, and a long press returns to
step 1 — staying inside `EDIT`.

⚠️ **The header is a HARD STOP, and the BACKWARD wrap disappears.** A detent left
from the header changes nothing, and a detent right from step 36 still wraps to
step 1. So the forward wrap this section asks for is kept exactly, while step 1
to step 36 is gone: that detent belongs to the header now. **`SEP` is drawn at
all times**, at the right of the header, which is why this form beats a blind
gesture — the value is read rather than inferred from the bars. Measured: the
title is 65 px of 128 and `SEP 3` is 22.

⚠️ **THE TITLE IS FLUSH LEFT SINCE 2026-09-09, at `x = 4`.** It was centred, so it floated between the edge of the screen and `SEP`. It now sits on the column of the rule that underlines it. And **`SEP` carries its colon**, `SEP:`, like every other label of the interface. Measured in `velvetscreen`: `SEP:` is 16 px and `SEP` is 14 px, so the label grows by 2 px. The title keeps its 65 px, and it now ends at `x = 68` against the label at `x = 102`. ⚠️ **AND THE FRAME OF THE OPEN VALUE CLEARS IT BY 2 px ON EACH SIDE, since 2026-09-13.** It cleared it by 1 px, so the frame touched the digit on all four sides and the two read as one mark. The owner read that on the module. `SEP_FRAME_PAD` is 2, the frame runs from `x = 118` to `x = 125`, and the columns 119 and 124 stay empty beside the digit. **Measured: RAM +0 bytes, Flash +0 bytes.** ⚠️ **The frame does NOT grow upward or downward**, and a measurement says why: a clearance of 1 px above and below needs 9 rows, and the band holds 8. The header must stay in band 0, which two `static_assert` hold.
✅ **THE HEADER OF `EDIT` CARRIES A STEP COUNTER AND THE LENGTH — decided by the owner on 2026-11-10.** The header holds three items, from left to right:
- **the title**, `EDIT PAT. A1`. The read-only screen of §5.0 reads `CV PAT. A1`. The title was `EDIT PATTERN A1`, and the decision of 2026-08-20 to keep it whole is superseded: the shorter title makes room for the counter;
- **the counter**, `2/12`: a step number, a slash, and the length of the channel;
- **`SEP:`**, unchanged.

**The step number counts from 1, and it is always the step under the cursor.** It does not follow the playback: the played step is read on the grid, as before. An edit stays possible while the transport runs, as in the original. The read-only screen has no cursor, so its counter reads `-/12`.

⚠️ **The owner first chose a counter that follows the played step while the transport runs, and the measurement refused it on 2026-11-10.** The header then changes at every step, so its band is drawn and sent at every step. The band holds text, and text is the costly part of a frame. Measured on the `EDIT` screen with the transport running: the loop pass went from **6.48 ms to 12.74 ms** at the 90th percentile, against a budget of 12 ms, and a pass of 13.27 ms came with **every** frame, against one frame in 16 before. A trigger could then leave up to 13 ms late once per step. Two savings were tried and returned 0.09 ms together. The owner chose the cursor.

**The denominator is the length of the CHANNEL, and it is a field.** It shows and edits `baseLength`, the value the `LENGTH` line of the `CONFIG PATTERN` page edits (§5.2, ADR 0009). The two fields are two paths to one value. It stays adjustable on the read-only screen, because the length belongs to the channel and not to the pattern.

**The gesture.** From the first step, one detent to the left selects `SEP`, and one more selects the length. A turn to the right goes back: the length, `SEP`, then the first step. A short press opens the selected field, a turn then changes its value, and a short press closes it. A long press leaves the header. The length is the stop on the left.

**The selection.** A selected and closed length inverts the whole counter. An open length inverts the denominator alone. `SEP` keeps its own render.

⚠️ **Two named consequences, accepted by the owner.**
1. The cursor can sit on a step beyond the length, because the grid holds 36 steps. The counter then reads, for example, `20/12`. The step is editable and it is not played.
2. The denominator is the base and not the derived length. Under a Length CV the channel can play more steps than the denominator says.

Measured cost: Flash **+490 B**, RAM **+5 B**, stack peak 213 to **217 B**. The loop pass on the `EDIT` screen with the transport running stays at **6.46 ms** at the 90th percentile.

✅ **The owner read the header on the module on 2026-11-10**, rack powered: the title, the counter that follows the cursor and stays still during the playback, the selection of `SEP` and then of the length, the stop on the left, the open length that changes the grid, the same length on the `CONFIG PATTERN` page, and `CV PAT.` with `-/` on the read-only screen.

— *the previous wording, partly replaced:*
**Three screens**, exactly those of the original:
1. **The main screen** — the tab bar and the parameters of the active tab. **No** separate "CONFIG PATTERN" screen exists: the settings of a channel are the content of its tab.
2. **EDIT PATTERN** — the grid of 36 steps, reached from the entry `EDIT PATTERN` of the tab of a channel.
3. **The settings** — reached through the `■` tab. Deferred: the screen rotation, the encoder direction, and the CV calibration (§4.1).
**Two levels inside the main screen**, as in the original: you are either **on** the tab bar, or **inside** a tab.
**The eight gestures:**
<table header-row="true">
<tr>
<td>Gesture</td>
<td>On the bar</td>
<td>Inside a tab</td>
<td>Inside EDIT PATTERN</td>
</tr>
<tr>
<td>Turn</td>
<td>changes the tab</td>
<td>changes the field</td>
<td>moves the cursor</td>
</tr>
<tr>
<td>Short press on the encoder</td>
<td>enters the tab</td>
<td>opens the field, or enters EDIT</td>
<td>activates / deactivates the step</td>
</tr>
<tr>
<td>**Long press on the encoder**</td>
<td>—</td>
<td>returns to the bar</td>
<td>returns to the tab</td>
</tr>
<tr>
<td>Turn while pressing</td>
<td>—</td>
<td>—</td>
<td>sets the ratchet of the step under the cursor</td>
</tr>
<tr>
<td>SHIFT held plus turn</td>
<td>—</td>
<td>changes the value of the field</td>
<td>changes the channel</td>
</tr>
<tr>
<td>SHIFT long press</td>
<td>—</td>
<td>—</td>
<td>—</td>
<td>it empties the pattern, identical to the original, §5.5</td>
</tr>
<tr>
<td>PLAY short press</td>
<td>run / stop</td>
<td>run / stop</td>
<td>run / stop</td>
</tr>
</table>
A **short press on `SHIFT` stays free**: the project gives it no use rather than occupying it without a reason.
**A long press goes up ONE level, everywhere — validated on 2026-08-22.** The table above did not say what the gestures do while a field is **open**, and that is the heart of the state machine. The rule the owner settled is single, and it holds at the three levels:
- a field is open → the long press **closes the field** and it leaves you in the tab;
- a field is closed, inside a tab → the long press returns to the **tab bar**;
- inside EDIT PATTERN → the long press returns to **the tab**.
The short press does the opposite: it goes down one level, or it toggles the step in EDIT. One rule to learn instead of three, and that is the constraint of **minimal cognitive effort**. `SHIFT` held plus a turn stays a **shortcut**: it changes the value **without opening** the field.
**The positions wrap, and the values stop at the bounds — validated on 2026-08-22.** To wrap a tempo from 300 to 30 would be a musical accident. To refuse to advance at the last tab would be a dead end. So: the tab, the field cursor, the step cursor and the channel change **wrap**. The tempo, the source, the pattern, the LENGTH, the SUBDIV, the separation and the ratchet **clamp**.
⚠️ **The clamp is not redundant with the controls of the engine, and a mutation proved it.** libGravity **accelerates** a fast turn, ×3 under 16 ms and ×2 under 32 ms, so one detent is sometimes worth 3. Without a clamp, +3 from LENGTH 23 is **refused** by `SequencerEngine::setEffectiveLength` and the value does not move. With the clamp it lands on 24. Two mutations had survived the first pass for exactly that reason.
**The `■` tab is inert while its content is deferred.** A press on a tab that holds no field does **nothing**, rather than entering an empty level that would look broken.
**`selectedChannel` derives from the current tab, and nothing stores it.** The tab bar and the channel change inside EDIT therefore cannot contradict each other, and it is one byte less.
**Measured state (2026-08-22).** `UiController` exists in C++ and in TypeScript, with 35 assertions on each side, and **22 mutations out of 22 detected** on each side. The AVR cost was measured with a temporary call site in `main.cpp`: **RAM +26 B, Flash +1224 B**. Compare that to the 15 B that ADR 0002 estimated, and to the 2 to 4 kB that §15 estimates for the complete UI. Nothing calls it yet, so the delivered build stays at 1528 / 21404.
⚠️ **`SHIFT` held is read as a STATE, and not through a callback.** The callbacks of `Button` fire on the release, which is the condition for separating a short press from a long one. A held modifier therefore needs `On()`, which reads the pin. Verified on the module.
⚠️ **The long press of the encoder does not exist in the API of libGravity** at the pinned commit: `Encoder` exposes the short press, the rotation and the rotation during a press, and its internal `Button` is private. FlexSeq therefore needs **its own `Button`** on `ENCODER_SW_PIN`. The two do not get in each other's way: `Encoder` fires on `CHANGE_RELEASED` alone, and ours on `CHANGE_RELEASED_LONG` alone. The coexistence is **reasoned on the code, and not measured** — a native test and a check on the module are required. The fallback is to read the pin directly. See ADR 0002.
**Content of the tab of a channel** — ⚠️ **`MODE` is missing from this list since 2026-09-04, decision 10 above; it is the first field in the three modes**: the selected pattern · the **LENGTH** · the **SUBDIV**, displayed as the original Gravity does, `/N` for a division and `xN` for a multiplication · the **measure SEPARATION**, graphical, none/2/3/4/6 · the entry `EDIT PATTERN`. Later the CV source and destination (§10.2). **No global setting inside the tab of a channel**, so that no confusion is possible — a decision of the owner. No SPEED field, and no METER and no MEASURES, which are removed — see §6.2.
**Content of the `◔` tab:** the tempo, bounded **20–300** (§16 decision 8), the clock `MODE`, and `PPQN` in `EXT`. See §8 and the layout of the clock tab above. This line said "30–300, and the clock source" until 2026-11-10.
⚠️ **THE FIVE FIELDS BECAME SIX ON 2026-09-04, with decision 10 above: `MODE` joins the list of the `SEQ` tab, and the tab of a `CLOCK` or `RANDOM` channel holds three fields and not five. The paragraph below is the state of 2026-08-22, kept because its geometry is still the geometry of the `SEQ` tab.** **LAYOUT SETTLED on 2026-08-22 — FIVE fields fit with no scrolling.** The question that stayed open at the breakdown is resolved by **two columns** under the large font: `LEN` and `SUB` on one row, `SEP` and `EDIT PATTERN` on the next. The large font **is itself the field 0**, so the 30 px it occupies are selectable and not decorative: the pattern name on the tab of a channel, and the **tempo** on the `◔` tab. No scrolling, so no extra gesture to learn.
Geometry: the tab bar at the **bottom**, eight cells of 16 px, and the active tab inverted · a rule at y 52 · the field rows at y 32 and y 40 · the large font centred, with the baseline at y 28. The cursor is a frame, and an open field is **inverted**. On the tab bar, no field cursor is drawn.
⚠️ **SUPERSEDED on 2026-11-10 by lot 17a: the field `SRC` and its six labels are removed. The screen shows `INT`, `EXT` or `MIDI` in `MODE`, and `24`, `4`, `2` or `1` in `PPQN`.** **Labels of the six clock sources, to confirm**: `INT`, `EXT24`, `EXT4`, `EXT2`, `EXT1`, `MIDI`. They match the enumeration of libGravity (`SOURCE_INTERNAL`, `SOURCE_EXTERNAL_PPQN_24/4/2/1`, `SOURCE_EXTERNAL_MIDI`), and `SOURCE_LAST` is never reachable (§8.1). The naming was chosen at the implementation, and the owner has not validated it yet.
**The fonts stay out of the renderer**: the model carries two font handles, so the component is pure and a test passes it sentinels instead of U8g2 tables. The width of the large string is carried like the width of the EDIT title, because `getStrWidth()` costs about 1 ms per call.
⚠️ **A `switch` costs RAM on avr-gcc, and that is measured a second time.** The compiler emits a `CSWTCH` table in `.data`, so in RAM, for a `switch` over small values. `PatternScreen.h` already documented the trap for its ratchet digits. Here it cost **10 B** for the source labels, and comparisons with `if` returned them against 12 B of Flash. The two choice tables of `UiController` were converted for the same reason.
⚠️ **THE LARGE FONT IS REMOVED — a decision of the owner on 2026-08-22.** It **REPLACES** the one taken a few hours earlier and reported below. The first arbitration rested on an **incomplete** measurement: it covered the main screen and the font, but **neither the persistence nor the wiring of the UI**. Together the whole measures **28242 B, 91.9 %**, above the guard. The pattern name and the tempo therefore appear in the same 5×7 font as the rest, and the renderer **never changes font again**: the two handles leave the model.
**Measured, everything wired: Flash 25510 / 30720 (83.0 %)**, so **2138 B** of margin, and **RAM 1639** with 409 B free against a reserve of 256. That is better than the 25596 B the arithmetic predicted. The removal of the font also removes the glyph decoding code it used inside U8g2.
**What is lost, and no embellishment**: the pattern name no longer reads at a glance from a distance, and that was exactly the object of the decision on `logisoso26`. The fallbacks stay costed below if the budget loosens, and line 24 of `docs/open-risks.md` would return 1536 B on its own if somebody verified it.
**The layout tightens** rather than leaving a hole where the 26 px glyphs were: the header goes to 10 px, and the two field rows move up to y 14 and y 22. What stays below is not empty space: it is **the place of the CV source and destination fields of §10.2**. A test asserts that exactly two more rows fit there, so those fields will not require a rework.
**A REPLACED decision, kept because its figures stay useful:** measured on the production build with **both** screens wired and then reverted: **RAM 1607 / 2048 (78.5 %)**, **Flash 26060 / 30720 (84.8 %)**, of which **2646 B** for the font itself. 1588 B stay before the refusal of the guard at 90 %. Three lots are still to build — 2 the adapters, 5 the transport, 6 the persistence — estimated at 1200 to 1500 B. It passes, **with no margin**.
✅ **FINAL STATE, measured on 2026-08-22 on the complete firmware** — two screens, eight gestures, the transport, the persistence, everything wired: **RAM 1699 / 2048 (83.0 %)** · **Flash 28050 / 30720 (91.3 %)** · a stack peak of **206 B**, so 80 % of the reserve of 256.
⚠️ **THESE FIGURES ARE STALE. Measured on 2026-08-25: RAM 1429 / 2048 (69.8 %) · Flash 27170 / 30720 (88.4 %) · the stack still 206 B · a margin of 413 B · 2014 B under the guard of 95 %.** Three changes of the same day, and the first weighs more than everything before it. **The transport of the screen**: the SSD1306 is write only, but Arduino Wire brought a bidirectional driver, under interrupt, and able to act as a slave. A polled, one-way TWI transport returned **1678 B of Flash and 216 B of RAM**, and the loop became **faster**. Measured: p90 8.80 then 6.50 ms, and one display band 4.88 then 3.36 ms. It needed one **additive** line in the fork, plus the `U8X8_NO_HW_I2C` switch of u8g2: without it the global Wire object stayed, because its constructor sits in `.init_array`, which the linker never removes. **The serial buffers**, 64 → 16 bytes each: **96 B of RAM**, and no cost in Flash. And `adjustFieldValue`, which stopped repeating its guard and its conversions: **94 B**. ⚠️ Those 94 B belong to this campaign of 2026-08-25, and they are **distinct** from the 126 B of lot S, measured on 2026-08-30.
**The Flash ceiling moves from 90 to 95 %**, decided by the owner on that figure. It is not a ceiling pushed back for comfort: the **real** limit is 30720 B, and 95 % still warns 1134 B before it. What the project accepts is a smaller reserve, and never a risk of bricking, because the linker would refuse long before. The **drift** guard stays at +512 B: this does not become a right to grow in silence.
**Two savings campaigns preceded the decision, and did not follow it**, and they returned **1378 B**: `-mcall-prologues` (534 B, with the cost measured on the four probes — the stack 161 → 175 B, and p90 8.52 → 8.96 ms) · the reduced glyph set `u8g2_font_5x7_tr` instead of `_tf` (808 B, and the panel proves the render identical: **863 pixels of ink before and after**) · a shared number formatter (36 B).
**Measured and set aside, so that nobody retries it**: the constructor of the engine is worth **88 B** out of the 1646 B of global constructor code. The ELF confirms it on 2026-08-30: it has **no symbol**, because LTO inlines it into `main`.
**⚠️ One sentence of this paragraph is CORRECTED on 2026-08-30, because a measurement refutes it.** It said: "**every** inlining lever returns zero or worse under `-Os` with LTO". What is established, and nothing more:
- the **global inlining settings of the compiler**, tried during the Flash campaign of 2026-08-25, produced no usable saving under `-Os` with LTO. **A measured fact**;
- a **targeted de-inlining** of three helpers of `UiController.cpp` produces a saving of **126 B** — **a measured fact**, 2026-08-30, ADR 0010;
- the two experiments act on **different mechanisms** — **a technical fact**. A global setting acts on the whole binary. `noinline` on a named function materialises **more** functions and still reduces the size, because the duplication of the inlined code cost more than the calls;
- the exact scope the original wording gave to "every" — **unknown**, and this text does not rebuild it.

**A global compiler setting and a targeted de-inlining of one function are two distinct strategies, and a result on one says nothing about the other.**
**An announced saving must rest on a measured size.** Before you announce or keep an estimate of a saving, identify the symbol in the ELF and measure its size with `avr-nm`. If the compiler inlines the code, the symbol does not exist and no saving belongs to it. A symbol size is not a saving on its own: a comparison of builds must demonstrate the gain. A refuted estimate stays refuted in the decision document.
**Also refuted by lot S**: a `PROGMEM` table of the bounds in place of the `switch` of `adjustFieldValue`. The bounds cost nothing, because each one is an immediate value in a clamp. And the seven cases are not uniform, so a table cannot carry them.
**Two large consumers are measured and NOT qualified**: `main` (**5976 B**) and `PagedScreen::renderFrom` (**2490 B**), read with `avr-nm` on 2026-08-30, so 8466 B together and 31 % of the Flash in use. These are **sizes, and not savings**: no analysis of their content exists, and no gain belongs to them. Tracked at line 61 of `docs/open-risks.md`.
⚠️ **The list that follows is the list of 2026-08-25, and it is STALE on one point**: the 574 B of `Wire` left with the whole path of its transport on 2026-08-25. What stays is either the pinned dependency, or the two renderers the interface needs. The dependency holds the uClock ISR at 974 B · Wire at 574 B · u8g2 at about 1500 B · **586 B of allocator** that uClock imposes by allocating four bytes at the init.
⚠️ **A consequence the owner accepts**: the Flash is measured at **every** remaining lot, and not only at the end. The fallback is one line of code, and the decision is then taken again on the real figure: `logisoso22_tr` returns 420 B (the same family, 22 px instead of 26), and `profont22_tr` returns 984 B (another family, and the look changes). The guard at 90 % is **not** lifted: to lift it would not create space, it would remove a warning. ⚠️ **That threshold of 90 % is HISTORICAL**: the owner raised it to **95 %** on 2026-08-22, on the real figure of the complete firmware. An unverified lever: `docs/open-risks.md` line 24.
**An end-to-end render check**: `run-screen-dump.sh` covers this screen, and it deduces which of the two it checks from the environment, because the criteria have nothing in common. Read in the memory of the panel: **8/8** tab cells at their place after `U8G2_R2` · the tab bar at panel y 0..7 · the large font at panel y 33..62 · the rule at y 11. Verified **red** by removing the large font: 379 px → 0.
**The footer of EDIT PATTERN.** The grid leaves the **band 7** free: the lowest pixel the second row draws is its ratchet digit at **y 47**, and the band 7 covers **y 56 to 63**. A line whose baseline sits at 63 fits there with 8 pixels of clearance. It will carry the channel and the tempo. **The header therefore does not change**: it stays `EDIT PATTERN A1`, 15 characters, and the decision of 2026-08-20 to keep it explicit is untouched. The band skip becomes **two-sided**, on the same geometric argument as at the top — see ADR 0001, amended.
**IMPLEMENTED AND MEASURED on 2026-08-22, and the skip saves TWO bands, and not one.** The criterion is "the band sits entirely below the lowest pixel the grid can place", and **two** of the eight bands answer it: the band of the footer (y 56–63) and the band that separates the grid from the footer (y 48–55), which carries nothing and never will. Both depend on the same footer chain, so both skip together. A routine frame sends **5 bands instead of 7**: the frame goes **44.2 → 32.1 ms**, the corrected p90 **8.46 ms** against a budget of 12 ms, and the median 6.82 ms. Cost **RAM +11 B, Flash +184 B**, with the drift acknowledged, and the stack peak re-measured at 160 B.
⚠️ **STALE SINCE 2026-08-30, lot F.** The footer left the EDIT screen, and the third row occupies the bands it freed. The skip loses its second path: `belowGrid` can no longer be true, because `GRID_BOTTOM_Y` is 63. **A routine frame sends 7 bands out of 8**, and the only skippable one is the band of the title. Measured: a routine frame **33.0 ms** · the p90 of the pass **6.61 ms** against a budget of 12 · the worst pass 13.99 ms on the full refresh. The paragraph above stays the state of 2026-08-22.
**The rotation check rests on three assertions, and all three discriminate — rebuilt on 2026-08-30.** The old criterion pinned the title at the bottom of the panel and the **footer** at the top. The footer left EDIT, and the grid now reaches the last logical line, so the top of the panel is no longer empty. The criterion is rebuilt on layout constants, with no literal coordinate in the harness:
**C1** — the line `rotY(HEADER_LINE_Y)` is the most inked line of the panel, and it carries at least `HEADER_LINE_W − 20` pixels. The **position** of that line is the discriminant. The threshold is a **guard on the integrity of the anchor**, and not what separates R2 from R0.
**C2** — the line `rotY(HEADER_LINE_Y − 1)` is empty.
**C3** — the title inks its band, and the centre of the last row inks its own.
All three fail under `ROTATION_MUTATE=1`, which reads the memory of the panel turned by 180°, so the image a firmware in `U8G2_R0` would have produced. The pinned dependency is untouched. Measured on 2026-08-30: nominally 36/36 steps and C1, C2 and C3 green. Under the mutation: 16/36 steps, C1 3 px instead of 120, C2 15 px instead of 0, and C3 the last row 0 px instead of 15.
⚠️ **The horizontal axis is not covered by these three assertions**: the geometry check covers it, and it tests the `colX` position of every step. Neither of the two covers both axes alone.
⚠️ **The footer left the EDIT screen on 2026-08-30**, as §7 point 8 requires. The paragraph that follows describes its state until that date, and it stays valid for the screens that keep theirs.
The footer was **aligned left** at x = 4, like the header rule: to centre it would have needed one more `getStrWidth()`, at about 1 ms per call on this MCU. **The caller supplied its content**, so the renderer stayed pure and knew neither the channel nor the tempo.
**What its removal takes off the EDIT screen**: the current channel and the tempo, which it showed as `CH1  120BPM`. That is the wanted conformity to the original, and not an accidental loss.
**A large font for the pattern name — decided on 2026-08-22, and the cost is MEASURED.** The original shows `A1` in a large font. FlexSeq does the same with `u8g2_font_logisoso26_tr`, and never with the font of the original, whose data is GPLv3 and set aside. Measured on a production build: **+2688 bytes of Flash**, and **0 bytes of RAM**. Of those, 2646 go to the table of the font, and 42 to the code U8g2 pulls in. The Flash goes to 24092 / 30720 (78.4 %), so **3556 bytes before the refusal of the guard at 90 %**. §15 estimates a complete UI at 2 to 4 kB. The upper bound would pass the threshold by about 450 bytes, which would need an explicit acknowledgement. **A deliberately reversible choice**: `profont22_tr` costs 1704 B and `logisoso22_tr` costs 2268 B, if the budget tightens. The digits-only variants, 387 to 548 B, are not enough: ten glyphs are necessary, `A`, `B` and `1` to `8`.
**EDIT PATTERN** — **36 positions in 3 rows of 12** since 2026-08-30, lot F, and 24 in 2 rows before that. **A complete revision (2026-08-17)**: the representation follows the Wokwi POC and the glyphs of the original firmware.
⚠️ **The grid, the capacity of the `Pattern` and the EXECUTION all hold 36 since lot SF3, 2026-08-30.** `screen::GRID_STEPS`, `UiController::STEP_COUNT` and `SequencerEngine::MAX_LENGTH` hold **36**, and **none of these three constants reads the others**: five mutants hold that independence, and each one brings one constant back to 24 while the others stay at 36.

⚠️ **The paragraph below describes the state BETWEEN lot F and lot SF3, and it is kept because it explains the separation.** From 2026-08-30, lot F, to 2026-08-30, lot SF3, `MAX_LENGTH` was **24** while the grid was 36. The steps 24 to 35 were then **visible, editable and persisted, but never played**: the screen drew them as single dots, the representation of a step beyond the length. Four mutants held that separation in both directions.

**The real execution of the steps 24 to 35 is MEASURED, and not only deduced from the domain tests.** `tools/run-trigger-probe.sh` runs with `LENGTH=36` and an active step at 26. It observes **20 gaps out of 20**, forming a cyclic rotation of the gaps of the pattern, on the pins of the simulated firmware. The wrap gap is `36 − 26 + 0 = 10`: an engine that still played 24 steps would never fire the step 26, and it would give another sequence.
>
> **The reference geometry is the Wokwi POC** `flexseq-oled-playground/sketch.ino` (SSD1306 128×64, rotation R2): a horizontal pitch of **10 px**, a **centred** grid, **5×5** glyphs identical to the original firmware, and a **9×9** selection frame. ⚠️ **The POC carried 24 steps in 2 rows of 12. FlexSeq carries 36 in 3 rows since lot F.** What stays borrowed from the POC is the horizontal axis and the shape of the glyphs, and not the number of rows.
>
> ⚙️ **Scope of the sketch — a precision (2026-08-19).** The sketch is the authority for the **geometry and the glyphs only**. Its display object (`U8G2_..._2_HW_I2C`, a buffer of 256 B) was an **experimental visual test** alone, and it is **not** normative.
>
> **An implementation constraint (a validated decision):** the firmware **reuses the object of libGravity**, `gravity.display`, of type `U8G2_SSD1306_128X64_NONAME_1_HW_I2C`. That is the **`_1_` mode**, with a buffer of **128 B already paid** in the measured footprint. **Never instantiate a second U8G2 object**: that would be +256 B of RAM for nothing. The project keeps what libGravity allows, and the `_1_` mode simply implies more `firstPage()/nextPage()` iterations. **RAM cost of the display object: 0 B more** — and do not read that as "the render costs nothing": the spread over 8 bands, below, costs 24 B of freeze.
>
> **Spacing by band (2026-08-20).** The renderer draws only the elements that fall inside the current band: it receives that band as a parameter (`Band{y0, y1}`, and the whole screen by default). Without that, the 24 steps, their digits and the title were computed **eight times**. U8g2 cuts what we send it, but the call happens all the same.
>
> ⚠️ **The band arrives in DISPLAY coordinates, and the renderer works in LOGICAL coordinates.** `U8G2_R2` turns the image by 180° *before* the cut, so `PagedScreen` applies the inverse. To omit that inversion gave each band the **inverse half** of what it displays, and the screen stayed almost blank. The defect lived one commit, and a read of the memory of the panel found it (§14). The native tests could not see it, because they supplied the band already in logical coordinates.
>
> **Measured gain, with a correct render on both sides** (§14): the median pass **8.52 → 6.48 ms**, and the whole frame **74.0 → 59.1 ms**. That is −24 % and −20 %, and not the factor of 2 announced first. The **worst** pass hardly moves, 16.16 → 15.32 ms: the **title** carried it, and the spacing does not make the title cheaper, because it does not avoid it. Cost: **+522 B of Flash, 0 B of RAM**. A test verifies the property: the union of the 8 bands renders **exactly** the complete image, pixel for pixel.
>
> ⚠️ **SUPERSEDED on 2026-11-10: the title is `EDIT PAT. A1`, see the header decision of that date above.** The paragraph below is kept as history.
> **THE HEADER STAYS EXPLICIT — decided 2026-08-20.** `EDIT PATTERN A1` is kept whole. Its rasterisation cost 8.8 ms per frame (§14), and the owner of the PRD **set aside** two paths: to shorten the header, where 9 characters or fewer would have been enough to hold the budget, but at the price of the clarity. And to put the rendered band in a **RAM cache** of 128 B, refused because the RAM must stay available for features.
>
> **The skip of the unchanged band (2026-08-20).** The chosen solution costs **no RAM**: the title changes only when the selected pattern changes, so its band is neither cleared, nor drawn, nor sent while it is identical. The SSD1306 is a screen with memory, so a band that is not sent keeps showing what it showed. The condition is **geometric** — a band entirely above the header rule can hold the title only — so it is tied to the layout. **ADR 0001** details two design points: the clear-draw-send cycle is **indivisible**, and one frame in sixteen is rendered whole, as a net against a defect of our own logic. Gain: the routine pass **15.4 → 8.44 ms**, and the frame **56 → 44.2 ms**, for **+9 B of RAM and +160 B of Flash**. The baseline of the title moves from 8 to **7**, so that it fits inside a single band. Its width is measured once per frame only.
>
> **The spread render — ADR 0001 (2026-08-20).** These 8 iterations no longer follow each other inside one call. The page loop is now **manual**: `setBufferCurrTileRow` · `clearBuffer` · the drawing · `sendBuffer`. `firstPage()/nextPage()` does not allow a band to be skipped: **one band per pass** of the main loop, with the model **frozen** at the start of the frame. The freeze holds `PatternScreenModel` 8 B plus a copy of the `Pattern` 15 B, so **23 B**. A state flag brings it to **24 B**, measured at the build. The freeze is necessary, because the content is shared and editable while the transport plays — §6.3. The reason: the I2C bus runs at **400 kHz**, declared by the U8g2 descriptor of the SSD1306 and applied at every transfer. Neither libGravity nor FlexSeq sets it. A full frame is therefore about 25 ms of bus, and the loop is blocked during them. The ticks then pile up, and the onsets bunch together. See `docs/decisions/0001-boucle-principale-non-bloquante.md`.
>
> **Vertical spacing of the grid — SETTLED (2026-08-20):** `cy = 20 / 38`, and not the `22 / 35` of the Wokwi POC. The gap, 18 px instead of 13, is imposed by the ratchet digit that sits under the step. To go back to the POC would need digits 4 px high.
>
> **Legend (validated 2026-08-17):**
> - `○` a ring 5×5 — a step that is **not selected**
> - `●` a filled disc 5×5 — a **selected** step, and it is active
> - `▲` a filled triangle 5×5 — an active step in **TRIPLET**, so 3 triggers over 2 units, and the tempo "slows down"
> - `.` 1 pixel — a position **beyond LENGTH**
> - **a digit under the step** — the **ratchet** `2/3/4/6`, so N triggers inside the duration of the step
> - **a vertical bar** in the gutter — the **measure separation**, graphical only
> - **a 9×9 frame** — the step under **edit**
> - **the central pixel inverted** — the **played step**, white on an active step and black on an empty one
>
> No step number, and **no added position**. The previous render, a "note legend plus marks" with glyphs from the whole note to the demisemiquaver in the header, is **abandoned**: the note value is no longer a notion of the model. A step is a unit of time, and the SUBDIV makes the tempo.
### 12.9 To save a pattern — the `SAVE` flow, decided on 2026-08-26
⚠️ **WITHOUT SUBJECT since 2026-09-15.** The patterns are shared (§5.0, amendment of 2026-09-15): a channel edits no copy, so there is nothing to publish. The seven points below describe a flow that the model no longer allows. The section stays for its history, and **lot E is not owed**.
The instance a channel edits lives in RAM, and the firmware persists it. `SAVE` exists to **publish** that instance into a template, so that the other channels can load it.
1. the edited instance is a **local copy** of the loaded template;
2. the firmware can save it into **any slot `B1` to `B8`**;
3. an **occupied** `B` slot is replaced **after a confirmation on the screen**;
4. `A1` to `A8` always refuse the write;
5. `SAVE` appears only when the instance has **changed**;
6. after a successful save, the channel **adopts the destination slot** as its new reference template, and the change flag falls back;
7. the choice of the destination **never** destroys the edited instance before the save.
The detailed design — the button in the header, the destination selector, the confirmation modal — belongs to lot E.
---
## 13. Software architecture and workflow
Three separate roles:
- **TypeScript** — the reference model, the tests, the scenarios, and the visual **Gravity Simulator**, for fast feedback.
- **C++ AVR** — the real firmware, the libGravity integration, PlatformIO, and the ATmega328P target.
- **simavr / avr8js** — they run the compiled AVR firmware, for a validation before the hardware.
The TypeScript model and the C++ **must not become two independent specifications**: the project keeps a behavioural parity across Pattern, PatternBank and SequencerEngine.
```javascript
Fast iteration:        TypeScript → tests → Gravity Simulator → feedback
Firmware validation:   C++ → PlatformIO → .elf → simavr/avr8js
Physical validation:   C++ → flash → Gravity (at the minimum)
```
The simulator reproduces the OLED screen, with the real `velvetscreen` font decoded, so that a reader can judge the final render with no hardware.
---
## 14. Tests and verification
Every piece of domain code has a unit test.
- **Native C++** (`pio test -e native`, with no hardware): the pure domain, with no Arduino and no libGravity. **It must be green**: a phase is not finished while one of these fails. ⚠️ **This entry no longer names the modules — decision D5 of the owner, 2026-08-31.** `platformio.ini` is the normative source of the inventory, through the `test_filter` of each environment, and an execution proves what it collected. This section carries the validation requirement, and not the inventory. It named 7 modules where the filter collected 19.
- **libGravity characterization** (`pio test -e native_libgravity`): it describes the **real** behaviour of the frozen dependency, anomalies included, so it is **partly red by construction** (§18). The criterion is the **conformity to the audit**, and not the absence of a failure.
- **TypeScript** (vitest): the same contracts mirrored, plus the simulator.
- **simavr**: the real AVR firmware → a VCD → assertions on the signals, CH1 for example. **It cannot show the screen**, because it checks GPIO signals and not an I2C render.
- **Wokwi** (a VS Code extension: `wokwi.toml` and `diagram.json` at the root): a **VISUAL validation of the OLED render**. Wokwi runs the **real firmware** that PlatformIO compiles (`pio run -e wokwi` → `src/wokwi_main.cpp`): the same domain, the same renderer, and the same `gravity.display` object. **No copy of the code**, so no drift is possible. `env:wokwi` is the real firmware plus a preloaded demonstration content, and `main.cpp` stays empty, on the same principle as `simavr_main.cpp` for the signals.
	**The SCHEMATIC handles the rotation**: `diagram.json` applies `"rotate": 180` to the screen, which models the physical mounting, an OLED upside down. The firmware therefore keeps its `U8G2_R2` **with no divergence at all**. The OLED sits above the board: turned, its pins go to the bottom and face the Nano, so the wires do not cross the screen.
	⚠️ **State of the verification, stated on 2026-08-20.** Three distinct things, and nobody must confuse them:
	· **On the firmware side: VERIFIED.** `tools/run-screen-dump.sh` reads the memory of the SSD1306 panel inside simavr. It **asserts** that the image there is turned by 180°, with the title at the bottom and the top of the panel empty. It also asserts that the full set of grid positions defined by `LENGTH` sits at the expected place after `U8G2_R2`. That is no longer a piece of reasoning but a test: a change of the rotation constant would turn it red.
	· **On the Wokwi side: still NOT verified.** Nobody observed how the `board-ssd1306` part handles `"rotate"`, and nobody observed the real routing of the wires. The assistant cannot run the VS Code extension. That point is however **no longer on the critical path**: the visual validation of the render no longer depends on Wokwi. If the screen stays inverted there, the fallback is `setDisplayRotation(U8G2_R0)` in `wokwi_main.cpp` **only**, and never in `main.cpp`.
	· **On the hardware side: not verifiable in simulation.** Whether the turned image lands upright depends on the physical mounting of the OLED. The PRD states that it is mounted upside down. No simulator can confirm that, and only the module will say — see `env:bringup`.
- **avr8js**: planned, to run the firmware inside the UI of the simulator.
- **The CV capture probe** (`tools/run-cv-capture-probe.sh`): it injects CV pulses of a given width, with the SSD1306 slave attached, and it checks that the firmware sees them all. The firmware is **not** instrumented: the harness reads and clears the latch in the simulated RAM, and it plays the consumer the loop will be. Result of 2026-08-20: **every pulse of 1 ms seen, 0 missed**, so 27/27 at the current setting. The injection period must go above the grace window of the harness. Without that, a pulse still waiting for its consumer is declared lost at the next injection. That had read as 42 % of capture for a latency of 116 ms. The consumption latency is measured and reported **separately** from the loss: the latch guarantees that the pulse is **seen**, and not that it is consumed fast.
	**Two reservations on the fidelity, and a wrong result diagnosed each one.** The firmware structure must carry `vcc`, `avcc` and `aref` at 5000 mV. They normally come from the `.mmcu` section, which a `.hex` does not have. Without them simavr keeps a reference of about 3.3 V, and the rest reads 813 instead of 537, so above the arm threshold. The gate then arms once and never re-arms. And the ADC of simavr is about 8× too fast. It schedules the end of a conversion after `prescale` cycles instead of 13 × `prescale`. The simulation therefore validates the **logic** — the edge, the latch, the re-arm, under load — and the **arithmetic** carries the guarantee to the hardware. The verdict checks both.
- **The blocking probe** (`tools/run-blocking-probe.sh`, `tools/simavr-ssd1306/`): it measures the real duration of a pass of the loop with a **real SSD1306 slave** on the I2C bus. It corrects the artefact of the ADC through a measurement in two regimes, and it prints the cost **per position in the frame**. That last figure is the one that says which band pays. It does not modify the firmware. The verdict tests the routine pass, the corrected p90, against `PASS_BUDGET_MS`, 12 ms by default: **green, at 8.44 ms**.
- **Musical function — the six outputs** (`tools/run-trigger-probe.sh`, 2026-08-21): the only check that answers "does the firmware emit the written pattern?". **No binary exercised that path.** `main.cpp` emits the triggers, but its bank is empty (`patterns{}`) and no UI writes into it. `wokwi_main.cpp` carries content with no `TriggerSequencer`. The firmware is not instrumented: the content is written into the simulated RAM, at the address `avr-nm` gives for `patternBank`, as the CV probe does with the latch. **The probe does not assume the phase of the playhead.** A first version that assumed it declared a correct firmware "off grid", because `transport.start()` happens in `setup()`. What holds without the phase is the **sequence of gaps between the pulses, up to a cyclic rotation**. That is also the only claim with a musical meaning. **Revised on 2026-08-23 (lot 10): TWO COURSES on the same firmware, one per channel mode.** The mode and the content of the pattern now arrive through a **preloaded EEPROM image** in the simulated machine. `tools/eeprom-image.cpp` builds it, and it links the code of the domain. The harness therefore holds no copy of the format, and it no longer writes into `patternBank`. The **CLOCK** course checks a regular train, one gap per step, with the pattern staying in the bank **and not played**. The **SEQ** course checks that the sequence of gaps is a cyclic rotation of the sequence of the pattern.
Measured on 2026-08-23, 20 s per course: **6/6 outputs** in both · **38/38 gaps** in CLOCK and **11/11** in SEQ · **499.96 to 499.97 ms** per step against 500.00 expected · the edges coincident inside 200 µs. The jitter **changes from one course to the next**, 1.01 to 1.29 ms over four courses: it is a bound, and not a value, and the budget is 2 %.
**The asymmetry is the proof.** `MUTATE=7` adds a step to the image and not to the expectation: SEQ turns red (6/14) and CLOCK stays green (38/38). No single course could establish that CLOCK ignores the bank, and two courses on one firmware do. `DROP=3` turns both red, and `JITTER_BUDGET_PCT=0.1` turns the jitter red. `MUTATE` bites **under** the played LENGTH only, 16 by default.
Two findings reported and not asserted. The pulse was measured at **8.8 ms** on 2026-08-21 against the 5 ms of `DEFAULT_TRIGGER_DURATION_MS`. That was read as 5 ms rounded up to the next pass, because the auto-off sits at the end of `loop()`. **Re-measured since: 4.70 ms, then 4.78 ms in CLOCK and 5.01 ms in SEQ.** It therefore goes **below** the configured value, and it **changes with the mode**. The explanation no longer holds, and the figures stay. Tracked at line 12 of `docs/open-risks.md`. And **`PULSE` stays silent**, because `main.cpp` does not drive `gravity.pulse`.
- **A dump of the memory of the panel** (`tools/run-screen-dump.sh`): it reads the image the SSD1306 really shows, and it asserts the geometry after `U8G2_R2`, 36/36 steps at their place, and the rotation. `WATCH=` samples the panel continuously. It checks that **no band, once it has carried ink, comes back empty**, which is the only way the band skip (§12) could flicker. **20 000 readings, one every 0.5 ms: none.** The minima that are low and not zero are states **in the middle of a transfer**, because a band goes out in six transactions. That is inherent to every partial update.
- **The stack probe** (`tools/run-stack-probe.sh`): it measures at run time the stack the **production** firmware really consumes, which the linker cannot see. A C harness paints the RAM before the first cycle and injects interrupt traffic, and the firmware is not instrumented. The result and the method are at §15.
> ⚠️ **A gap in the verification — found on 2026-08-20.** The render and the timing had **never run together**: `src/simavr_main.cpp` holds no render, so the step durations validated in simavr (§6.3: 250 ms and 511 ms) were validated **with no display**. And a full frame is about 25 ms of I2C bus. **To measure:** the real blocking of the main loop, and the minimum CV pulse width really captured (§10.6, ADR 0001). That measurement depends on no product decision.
>
> **The gap is LIFTED on 2026-08-20.** The complete firmware, the render included, runs under simavr, and that had never happened. The **stack** is measured there (§15), and the **real blocking** too, with a real SSD1306 slave on the bus.
>
> **How.** `tools/run-blocking-probe.sh` and `tools/simavr-ssd1306/` wire the `ssd1306_virt` slave of simavr onto the TWI, in both directions, and they time the transfers. The generic `run_avr` binary attaches no part: a transfer there aborts on a NACK at the address byte, and any duration measured there would be far too short. That is what made this document say, wrongly, that only Wokwi or the module could settle it. The firmware is not instrumented: during a render each pass sends exactly one band (ADR 0001), so the I2C traffic bounds the answer directly. The bands are grouped **by the protocol, and not by a threshold of time**: the U8g2 control byte is `0x40` for the data and `0x00` for the commands. The check of the 128 bytes per band validates the split.
>
> **Results, an estimation on hardware, up to date on 2026-08-21.** The transfer of one band **4.62 ms** · a pass of the loop during a render **6.13 ms** in the median and **8.44 ms** in the routine regime (p90) · a routine frame **44.2 ms**, one pass per band. A band goes out in **6 Wire transactions** of about 21 bytes.
>
> The peak of **15.31 ms** survives on the **periodic full refresh** alone, a frame of **59.5 ms**. The verdict therefore tests the routine pass, and it reports that peak separately, with its frequency.
>
> **That peak is measured now, and no longer labelled, and so is its frequency.** It concerns one frame in sixteen, and the frames are about 470 ms apart. At the former default duration of 8 s, **no** full frame fell inside the regime with no ADC. The maximum of a **routine** frame then inherited the caption "periodic full refresh". The two populations are separated by the protocol: a full frame sends **8** bands, and a routine one fewer. The harness says explicitly when it observed none, and `DURATION` is **32 s** so that it observes some. The ratio comes out at **1 frame in 16.0**, read for the first time on a measurement and not on `FULL_REFRESH_EVERY`.
>
> **The duration of a frame is measured in one regime only.** Mixed, the distribution is bimodal: about 41.7 ms with no ADC, against about 55.7 ms with it. The two populations sit at roughly equal weight. The median flipped from one mode to the other with the length of the run: 41.8 ms at 8 s, and 55.7 at 32 s. The "41.8 ms per frame" published on 2026-08-20 was the side of a tossed coin.
>
> **The page addressing of the SSD1306 delimits the frames** (`0xB0 | page`, looked for among the bytes of a command transaction, because U8g2 groups several of them). That removed the last threshold of time from this measurement. It became necessary as soon as the band skip made the number of bands per frame variable. That had made the probe announce frames of 504 ms.
>
> **The artefact of the ADC is CORRECTED**, by a measurement in **two regimes inside one run**: simavr fires its ADC ISR about 4× too often, so halfway through the run the harness clears the `ADIE` bit of `ADCSRA`. And because the ISR is what restarts the conversions, to cut it stops them all. The correction is a ratio of **CPU fractions**, and not a subtraction of maxima, because their extreme values come from different events: **22 % stolen in simulation, and 5.6 % on hardware**, with the simulated rate *measured* on the conversion counter of the firmware.
>
> **The rate is measured over an inner window, and it has to be.** It used to come from a division of **all** the first half of the run by the conversions completed in it. But those conversions only start at `cv::start()`, after the global constructors, the `init()` of Arduino, and the initialisation of the display. To count that dead interval as conversion time made **the rate depend on the duration of the measurement**: 31.5 µs at 4 s, 28.5 at 8 s, and 27.2 at 16 s. Measured between a quarter and a half of the run, it is **26.0 µs at all three**. That is where the correction from 4.9 % to 5.6 % comes from.
>
> ⚠️ **Figures published earlier: INVALID.** "47 ms per frame, 7.74 ms at worst, and the drawing at 1.24 ms" were read on the build whose band conversion was inverted (§12). The screen drew almost nothing there, and those figures mostly measured the absence of drawing.
>
> ⚠️ **A cause was asserted here, and then a measurement denied it.** This document said the peak came from the pass that draws a **row of 12 steps**. That came from the fact that one pass in seven was long, and that a frame holds seven intervals. That was a **geometric inference, and it was false**. A measurement of the cost per POSITION in the frame shows that the expensive band is the band of the logical lines 0-7: the **title**. It was attributed by experiment — with `title = nullptr` that band falls from 15.30 to 5.49 ms — and then decomposed: `getStrWidth` about 1 ms, and `drawStr` **about 8.8 ms**, so **about 0.59 ms per character** with `u8g2_font_5x7_tf` on this MCU. A rule of method: a bimodal distribution says *how many* passes are slow, and never *which ones*.
>
> **Two corrected estimates.** "About 25 ms of bus per frame" and "about 3 ms per band" were **low**: the calculation counted the bits alone, and not the splitting. The intervals between the chunks cost about 107 µs each. And the bus does run at its 400 kHz, so 22.5 µs per byte plus 4.55 µs of TWI ISR. The real total is **36.8 ms of bus** per frame.
>
> **What that changes for the CV: see §10.6.**
>
> **Three tools set aside, and each one verified:** `-fstack-usage` returns empty files, because `-flto` moves the code generation to the link · the `avr-gdb` of the PlatformIO toolchain, from 2019, links against Python 2.7 and no longer starts on a current macOS · the `sram16` trace of simavr emits timestamps alone, **with no value** (`$var wire 0`), and `portpin` is the only usable one. A related trap: `run_avr` **does not honour an absolute VCD path**. The harnesses are written in C now and they read the simulated memory directly, so these limits no longer cost anything.
>
> ✅ **"The heap is corrupted" was a one-byte read out of bounds inside simavr — resolved on 2026-08-21.** AddressSanitizer named it 3 times out of 3: simavr arms `AVR_UART_FLAG_STDIO` by default, and it accumulates the bytes written to `UDR` into a buffer of 256 B. It then passes that buffer to `vfprintf` as `%s` **without terminating it** when it is exactly full. Our firmware feeds that path, because the MIDI goes out over the serial port. The fault landed inside `libsystem_malloc` because the read crossed the metadata of the allocator, and not because one of our allocations was at fault.
>
> The four harnesses disarm that flag right after `avr_load_firmware()` (`tools/simavr-ssd1306/simavr_uart_quiet.h`). simavr exposes the switch itself, so the pinned dependency is untouched. A measurement harness has no use for a console log either, because no measured datum travels through it. Before and after on `blocking_probe`: **2 SIGSEGV out of 5 → 0 out of 5** · **3 ASan reports out of 3 → 0 out of 3** · **256 UART bytes dumped into the report → 0**. Those 256 bytes were the buffer flushed into `stdout` in the middle of the report. They are why the scripts read their log with `errors='replace'`.
>
> Two habits stay, on their own merit and not as a workaround: the statistics arrays are **static**, because nothing would be gained by allocating them. And the script reports an abnormal exit rather than throwing away a complete report. A corollary that still holds: a redirected `stdout` is buffered in blocks, so an unbuffered output is indispensable. Without it the report disappears at the crash, and somebody looks for the defect where it is not.
Levels: the Domain → the Virtual and the Simulator → the AVR firmware (simavr for the signals, Wokwi for the screen) → the real Hardware.
---
## 15. Memory footprint (measured)
The build is `nanoatmega328`, with `libGravity` frozen at the commit `c2ec8ab09c8c…` of the fork of the project.
**✅ CURRENT FIGURES, measured on 2026-08-31.** Every figure below carries the tool that produced it. Everything after this block is earlier, and the document keeps it as history.
⚠️ **The figures come from five heads of the same day, and they describe ONE binary.** `git diff 1b59407..HEAD -- src/ include/ platformio.ini` is empty, so no commit of that day touched the firmware. The memory figures therefore hold across the window, and the reader does not have to suppose it.
**Memory**, by `tools/run-build-memory.sh` and `tools/run-stack-probe.sh`:
- **RAM 1357 / 2048 (66.3 %)**, so **691 B free** · **Flash 27708 / 30720 (90.2 %)**, so **1476 B** before the guard of 95 %, which sits at 29184 B.
- **Stack peak 207 B**, over two identical runs, with 6 of 6 watched vectors entered. The EEPROM write of the persistence is inside that measurement, and the probe asserts the version byte 3 at the address 384.
- **Drift RAM +0 B, Flash +0 B** against `tools/memory-baseline`, acknowledged by the commit `637e90b` and recorded by `1b59407`.
⚠️ **THE TWO MARGINS ARE SEPARATE, AND THIS SECTION NO LONGER JUDGES THEM TOGETHER.** An earlier wording said the RAM constraint went "from critical to comfortable". That mixed two budgets, and it dated from a peak of 159 B.
- the **static RAM margin** is **691 B free**, which is wide;
- the **stack margin** is **49 B**, so 207 B against the reserve of 256, and the reserve covers the peak **1.2×**. It covered it 2.1× when the reserve was decided on 2026-08-20;
- the **absolute margin** is **484 B**, so the free RAM minus the measured peak.
Read the two margins apart. `docs/open-risks.md` line 66 tracks the second one.
**Tests**, by `tools/run-all-tests.sh` and `tools/run-mutation-probe.py`:
- **C++ acceptance 494** on `env:native` and **adapter 12** on `env:native_adapter`, so **506 assertions outside the characterization**. ⚠️ The EEPROM image check adds **14 criteria**, and they are not assertions: do not add them to the 506.
- **libGravity characterization 68 assertions, of which 7 are red by construction.** The criterion is the conformity to the audit, and not the absence of a failure (§18). ⚠️ **Never add these 68 to the 506**: the total of 574 measures a pinned dependency as well as FlexSeq.
- **TypeScript 488 tests over 22 files** · a clean typecheck.
- **Mutation 232/232**, with the 232 anchors present exactly once.
- **Collection 27 directories, 0 orphan, 0 stale entry**, by `tools/check-test-collection.py`. `platformio.ini` owns the inventory (D5).
**Current probe snapshot — 2026-09-03, commit `f29cba7`, the STEP-11 acquittal.** Trigger probe: **11 courses** (clock, seq, ratchet, cvzero, cv1length, cv2length, cvreset, patold, patnew, cvpattern, cvstep), 54 s. Tests: **631** C++ assertions, **12** adapter assertions, **580** TypeScript tests, the typecheck clean, the image check **24/24**, the libGravity conformity **7/7** audited anomalies. Mutation: **326/326** on the complete pass, 328 declared. Main loop: **p90 6.91 ms**, median 4.82 ms, identical on the baseline commit, so no measurable regression. `nanoatmega328`: **28764 B** of Flash and **1512 B** of RAM. Stack peak **207 B** on four courses, the STEP course included. The figures below are the snapshot of 2026-08-31, kept as dated records.
**Behavioural probes**, each one on the production firmware, and none of them instruments it:
- trigger **46 criteria over 6 courses**, and CV1 and CV2 are both exercised · drift **222/222** fronts, 0 tick of cumulative drift, 0 ambiguous · EEPROM boundary **588/588** bytes inside the window, 0 difference below and 0 above, `memCode` 212.
- render **36/36 steps at 808 pixels of ink**, and the three rotation criteria green · CV capture **27/27** pulses of 1 ms, 0 missed, with the OLED render active.
- gestures **103 criteria, 0 defect**. ⚠️ **Do not read a PASS of that probe from before 2026-08-31 as a proof on R10**: the harness wrapped the cursor on 24 where the grid holds 36, so R10 passed for the wrong reason. `docs/open-risks.md` line 68.
- main loop **p90 6.76 ms** against a budget of 12 ms, with a median of 4.68 ms. ⚠️ Two figures of that run are **not** reference values: the ADC artefact at 5.2 % and the routine frame at 33.8 ms come from ONE course each. The probe computes them from a ratio of measured CPU fractions.
**Seven AVR environments compile**, and each one was built on 2026-08-31: `nanoatmega328` 27708 B · `encoderprobe` 28402 B · `wokwi` 20488 B · `mainscreen` 20236 B · `bringup` 18142 B · `simavr` 14546 B · `eepromdump` 1844 B.
⚠️ **A CORRECTED ATTRIBUTION, 2026-08-31.** This block carried the figures RAM 1317 / Flash 27030 / stack 203 under the label "after lot S". `tools/memory-baseline` shows they belong to **lot F**: its acceptance `e23f710` carries 1317 and 27030, and the acceptance of lot S, `78c6be4`, carries 27320 three hours earlier. The same section attributed two different states to lot S.
**Lot S returns 126 B of Flash and costs 0 B of RAM**, measured on 2026-08-30. It is a **targeted de-inlining**: `clampIndex`, `wrapIndex` and `oneStep` carry `noinline`, and `clampRange` stays inline. The stack peak does not move, at 205 B before and after. The decision, the variants tried and the counter-proofs live in **ADR 0010**, and this paragraph does not copy them. ⚠️ **The bound of 206 B that ADR 0010 derives is passed since lot LCV**, and its amendment of 2026-08-31 records that.
**The deltas of the last lots do not merge.** Lot **F**, the 3 × 12 grid: RAM **+0 B**, Flash **+0 B**, and the stack **−2 B**, so 205 to 203. The third row stores nothing, and the `rowCY()` formula replaces a ternary that used one register more. Lot **F.5.5**, the removal of the footer: RAM **−21 B**, Flash **−290 B**. Do not read the −21 and the −290 as the cost of the row. Lot **LCV** adds **4 B of stack**, so 203 to 207: `advance()` now reaches `latestCalibrated()` and the quantiser.
The figures they replace: after lot S, RAM 1338 and Flash 27320. After lot B4b.7, RAM 1338 and Flash 27446. After lot F, RAM 1317 and Flash 27030.
The figures of 2026-08-28 they replace: RAM 1699 / 2048 (83.0 %), 349 B free · Flash 27164 / 30720 (88.4 %), a margin of 144 B · C++ tests 422 and TypeScript 415.
**⚠️ The transitional peak of lot B4b is OVER since 2026-08-30.** The resident bank of 368 B and the six instances of 138 B coexisted from B4b.3 to B4b.7. Nothing is removed before the tests prove that it can be. **B4b.7 returns 370 measured B, and not 230**: 368 B for the bank and 2 B for the pointer field `bank_`, which leaves only with the API itself.
**⚠️ `PatternBank` stays in the repository.** The lot removes the dependency of the engine on the bank, and not the bank from the project: `PersistentImage` v2, `loadFactoryPatterns`, the image generator, `gestureRecipes` and `PATTERN_COUNT` still use it. Verified in the code on 2026-08-31.
Figures **re-measured on 2026-08-22**, on the **complete** firmware: two screens, the eight gestures, the transport and the persistence, all wired.
Figures **re-measured on 2026-08-23**, after lot 9, the three channel modes: **RAM 1731 / 2048 (84.5 %)**, 317 B free · **Flash 28538 / 30720 (92.9 %)** · **stack peak 207 B** · drift +0/+0 · **269 C++ assertions** and 226 TypeScript · 61 B of RAM above the reserve and 646 B of Flash under the guard. ⚠️ **This paragraph replaces two entries that carried the same figures twice.**
Figures **re-measured on 2026-08-23**, after the lots 20 and 21, the coverage of the rates and then the placement of the sub-onsets: **RAM 1713 / 2048 (83.6 %)**, 335 B free · **Flash 28916 / 30720 (94.1 %)** · **stack peak 210 B** · drift +0/+0 · **297 C++ assertions**, 254 TypeScript, and a **mutation score of 54/54**. **79 B** of RAM stay above the reserve, and **268 B** of Flash under the guard.
Lot 21 cost **Flash +142 B** and **RAM −12 B**. The RAM falls because the field `slotTicks` leaves the engine, two bytes per channel. ⚠️ That field has **0 occurrence** in the code since then, verified on 2026-08-31.
The figures of lot 10 they replace: RAM 1725 (84.2 %), Flash 28774 (93.7 %), the stack 207 B, and 278 C++ assertions and 235 TypeScript. The lot cost **RAM −6 B / Flash +236 B**. The RAM falls because the offset moves to one byte, over six channels. **67 B** of RAM stay above the reserve, and **410 B** of Flash under the guard.
The figures of 2026-08-22 they replace: RAM 1699 (83.0 %), Flash 28228 (91.9 %), the stack 206 B, and 245 C++ assertions and 202 TypeScript.
**The guard sits at 95 % since 2026-08-22, and no longer at 90 %**: everywhere the rest of this section writes 90 %, read 95 %.
⚠️ **Everything that follows in this section dates from 2026-08-21, and it describes a firmware where the UI was not wired.** Measurements can now replace the estimates there: the wired UI cost **RAM +26 B / Flash +1224 B**, estimated at about 16 B · the persistence **+10 B / +1044 B**, estimated at about 8 B · the transport **+10 B / +1126 B**, estimated at about 0 B because the `clock` object was already allocated, but `Clock::SetSource` was not. The announced margin "of about 5×" did not hold: **93 B** of RAM stay above the reserve, and not 264.
>
> **THE BUDGET IS SIZED, AND NOT ONLY WATCHED (2026-08-21).** This document said "under guard" without ever saying how much was left, and for what. That left the question open at every feature.
>
> **Static RAM: 1528 B out of 2048, so 520 B free.** The stack reserve is 256 B, with a measured peak of **159 B**, covered 1.6×, so **264 B stay for new static data**. Where the 1528 went, by size: `gravity` **300 B**, the libGravity object · `patternBank` **240 B**, 16 × 15 · `NeoSerial` **159 B** · the U8g2 page buffer **128 B** · the four TWI buffers **128 B** · `engine` **110 B** · `uClock` **67 B** · the u8x8 init sequence **53 B** · `uiScreen` **34 B**. ⚠️ **The line `patternBank` 240 B no longer exists in the firmware**: lot B4b.7 removed the resident bank on 2026-08-30.
>
> **What is left to build fits there, with a margin of about 5×.** This is an estimate, its base is given, and nobody must confuse it with the measurements above. ⚠️ **One line of the table is DONE and measured**: the CV destinations, estimated at about 24 B, cost 4 B per channel over six channels, so 24 B, and lot LCV delivered them.
>
> \| To build \| Estimated RAM \| Base of the estimate \|
> \|---\|---\|---\|
> \| The wired UI (§12) \| \~16 B \| the cursor, the edit mode, the menu index, the encoder accumulator \|
> \| Transport, EXT and MIDI (§8) \| \~0 B \| `uClock` and the `clock` object are **already** allocated \|
> \| Persistence (§11) \| \~8 B \| the bank is **already** in RAM, and the EEPROM write reads it in place, with no copy \|
> \| CV destinations (§10.2) \| \~24 B \| 6 channels × 2 inputs × 1 target byte, plus the quantisation state \|
> \| RECORDING (§5.5) \| \~4 B \| one flag and one pending step \|
> \| **Total** \| **\~52 B** \| against **264 B** available \|
>
> **Flash: 21404 B out of 30720.** The guard refuses at 90 %, so at 27648 B: **6244 B** stay before the refusal, and 9316 B before the hard limit. Points of comparison measured in this repository: the CV sampling cost **+354 B**, the spacing by band **+522 B**, and `PagedScreen` **+160 B**. A complete UI with its menus is the only really expensive item to come, of the order of **2 to 4 kB**. That passes, and the guard reports every step.
>
> **The trigger is explicit**, so nobody judges it case by case any more: a failure above **+16 B of RAM** or **+512 B of Flash** unacknowledged, with ceilings at **256 B free** or **90 % of Flash**. `--accept` never happens without a look at the diagnostic by symbols.
>
> ⚠️ **The hole of the stack measurement is CLOSED since 2026-08-28, and the paragraph below is kept for its rule.** The probe measures what the firmware **executes during the run**. The EEPROM write of the persistence was not there because it did not exist. It was not going to appear **automatically** on the day it existed: the run had to **provoke** it. It does now, and the probe asserts the version byte 3 at the address 384. The rule stays for the next path the firmware does not take yet. The old values "Pattern 4 B / 384 B / 578 B free" are **void**.
> ⚠️ **Always the AVR measurement, and never the native one.** `sizeof(SequencerEngine)` is 120 B compiled on an x86 host, and **110 B on AVR**, read with `avr-nm` on the `.elf`. The second one is the authority, under the rule of `CLAUDE.md`.
> The jump of Flash from 16316 B comes first from the **OLED render**, the U8g2 primitives plus the `u8g2_font_5x7_tf` font. Then it comes from the CV sampling under interrupt (§10.6), and then from the band skip (§12).
> ⚠️ **A drift guard exists since 2026-08-20**: every build is compared to `tools/memory-baseline`, which is versioned, and a growth above 16 B of RAM or 512 B of Flash **fails**. To accept it is a deliberate act (`--accept`). A ceiling that fires at 90 % of Flash alone let a feature of 3 kB pass without a word.
⚠️ **THE TABLE BELOW COMPARES TWO MODELS THAT THE PROJECT HAS BOTH ABANDONED.** The 6×16 model went first. The resident bank of 16 went next, in two steps: the template and instance model of lot B4b, and then the removal of the bank from the engine by B4b.7 on 2026-08-30. The table is kept because its figures explain how the RAM was won, and it describes no current state.
<table header-row="true">
<tr>
<td></td>
<td>The old model (6×16)</td>
<td>The model of 2026-08-21 (a bank of 16)</td>
</tr>
<tr>
<td>`sizeof(Pattern)`</td>
<td>7 B</td>
<td>**15 B** (3 of steps plus 12 of ratchets)</td>
</tr>
<tr>
<td>Pattern storage</td>
<td>672 B</td>
<td>**240 B**</td>
</tr>
<tr>
<td>`SequencerEngine`</td>
<td>—</td>
<td>**110 B**, and it holds the timing cache per channel</td>
</tr>
<tr>
<td>**Firmware RAM**</td>
<td>1758 B (85.8 %)</td>
<td>**1528 B (74.6 %)**</td>
</tr>
<tr>
<td>**Free RAM**</td>
<td>\~290 B</td>
<td>**520 B**</td>
</tr>
<tr>
<td>Flash</td>
<td>15800 B</td>
<td>**21404 B (69.7 %)**</td>
</tr>
</table>
### The stack — measured, and no longer estimated (2026-08-20)
> **Measured peak on 2026-08-20: 159 bytes**, out of 520 free, so **361 B of margin**. It is read at run time on the **production** firmware, with no line of instrumentation (`tools/run-stack-probe.sh`). ⚠️ **The current peak is 207 B**, and the block at the head of this section carries it.
>
> ⚠️ **Re-measure after every structural change**: the peak moved at each one of them, 120 → 154 → 159 → 205 → 203 → 207 B.
>
> **Method:** a C harness writes a pattern into the free RAM of the simulated machine **before the first cycle**. It lets the firmware run while it injects interrupt traffic, and it then reads back the boundary of the intact pattern. The scan starts from the **top**: `__heap_start` is `_end`, so an allocation would dirty the bottom and would make a reader conclude wrongly that the stack went down there.
>
> **The two blind spots are CLOSED (2026-08-20), and they were worth 43 B.** The previous version painted from inside the firmware at the top of `setup()`. It published the result as a pulse width, for want of a way to read the memory of the simulator. It announced 120 B. It ignored the stack used before `setup()`, so the global constructors and the `init()` of Arduino: **+24 B**. And it exercised no input ISR: **+19 B**. It needed a probe in `main.cpp` and a dedicated environment, and both are removed.
>
> **The coverage is verified, and not supposed.** The verdict requires that **the six families of ISR were entered**: PCINT1 and PCINT2 of the encoder · uClock · millis · MIDI on reception · the ADC. Those two PCINT pins are the only pins under PCINT in libGravity, because the buttons are polled. A silent vector fails the measurement, because that is exactly how it was incomplete in silence.
>
> ⚠️ **Still out of the measurement:** the paths the firmware does not take yet.
>
> **A consequence — the reserve threshold falls to 256 B (decided 2026-08-20).** The threshold of `tools/run-build-memory.sh` was 512 B, set by estimation before any measurement: it announced 46 B of margin while the real consumption sat well below the threshold itself. At 256 B, the really available budget was **264 B**, and the reserve covered the peak of 159 B **1.6×**. ⚠️ **That ratio is now 1.2×**, at the peak of 207 B. Do not raise the reserve, and do not lower it, without a **new measurement**.
>
> ⚠️ **A lever that was held in reserve is now SPENT.** `NeoHWSerial` guards its buffer sizes with `#if !defined(...)`, so two compile options returned **96 B of RAM** on 2026-08-25, and §12 records that campaign. The buffers hold 16 bytes each since then, so nothing more is available there. Two other levers would need a patch of the dependencies, which is out of scope without a separate decision: the 160 B of `Wire` buffers, of which two are for reception and useless for a screen nobody reads · the 77 B of U8g2 tables declared with no `PROGMEM`.
---
## 16. Decisions — validated against open
⚠️ **The review of the reference version of 2026-08-23 (§5.0) supersedes five entries of this list**: the resident shared bank · the 24 steps · the LENGTH as a property of the channel alone · the three modes · `SHIFT` plus `PLAY` reserved for RECORDING. The decisions in force are the decisions of §5.0.
⚠️ **Two entries of the list below are SET ASIDE since 2026-09-07, and a third is DEFERRED**, by the amendment of §5.0. Set aside, and out of the specification: the four modes with **GATE** · **SWING** as a parameter of `SEQ`. Deferred, and still a requirement: the **mute** on `SHIFT` plus `PLAY` — only its delivery waits. All three keep their room reserved in the record of a channel. Nothing else in the list moves.
⚠️ **THE TEMPLATE AND INSTANCE MODEL IS SUPERSEDED since 2026-09-15**, by the amendment of §5.0 of that day: the patterns are a **shared bank in RAM**, `A1` to `A8` are editable, the `SURE` question is gone, and the format moves to **version 4**. ADR 0014 supersedes ADR 0006. The entry "patterns as a template in the EEPROM" and the entry "A1–A8 frozen" below are therefore stale.
**Added on 2026-08-23:** `main` @ `40d4aac` is the reference and `1.2-dev` is a catalogue · patterns as a **template in the EEPROM, with an instance per channel** · **36 steps** and **one nibble per ratchet** (ADR 0007) · LENGTH **deduced at the load** and then owned by the channel — ⚠️ a stale wording, because the template STORES it (§5.0 point 3) · **A1–A8 frozen** · four modes with **GATE** · **SWING as a parameter of SEQ**, 0–49 %, capped · **mute** on `SHIFT` plus `PLAY` · **RECORDING** on `SHIFT` plus a short press · a bar of **9 tabs** plus a **fixed** transport indicator · a cogwheel for CONF and a small grid for PATTERNS · tempo **20–200** and a pulse of **5 ms** · a grid of **3 rows of 12** with no footer · a PATTERNS tab that reuses `LEVEL_EDIT` · the **7th channel set aside**
**Validated:** a bank of 16 shared patterns · LENGTH per channel · `masterPhase` (96 PPQN, `uint32`, a smoothed local phase) · **SUBDIV to ticksPerStep per channel** (the libGravity convention, `/N` and `xN`, with the default `/1`) · **a change of SUBDIV takes effect on the next beat** (§6.1.1, decided on 2026-08-23, ADR 0004) · Transport, the mapping of the 96 PPQN clock to the engine · the trigger generation, verified in simavr · **one step is one unit of time** · **a purely graphical measure separation** (none/2/3/4/6, per channel) · **RATCHETS per step** (2/3/4/6 plus the TRIPLET ▲ that stretches over 2 units) · the geometry and the legend of EDIT PATTERN, from the Wokwi POC · **the complete CV mapping** (§10: the destinations PATTERN / LENGTH / RESET / STEP per channel, an application at the step boundary except for RESET, the Schmitt thresholds +1 V / +0.5 V, and a routing that survives a change of mode) · **the ratchet 5 set aside** · **the edit while the transport plays, kept** · **the EDIT spacing `20 / 38`** · **the OLED render spread over its 8 bands** (ADR 0001) · **the RAM reserve threshold brought from 512 to 256 B** on the strength of a stack measurement (§15) · **the CV sampled under interrupt, with a guarantee of 1 ms** (§10.6) · **the header kept explicit** and **the skip of the unchanged band** (§12) · **a memory drift guard** with a versioned record (§15) · **the EEPROM persistence format v2** (§11.1, implemented on 2026-08-23: 304 B, 9 B per channel, and two CV target bytes reserved for §10.2) · **the offset on ONE byte**, faithful to the `uint8_t offset` of the original, with the limit kept as it is.
**The six decisions of the conformity audit, settled on 2026-08-23:**
1. **The separation of `MODE` and `PPQN` comes back**, as in the original: `MODE` carries INT / EXT / MIDI, and `PPQN` appears in EXT only. The merge into one field `SRC` of six values is abandoned. **`PPQN` exposes the FOUR rates of libGravity** (24, 4, 2, 1) and not the two of the original. That is an accepted addition, decided on 2026-08-23, and it removes nothing. The two fields are **two views of one source byte**, so `PPQN` costs no EEPROM byte, and no incoherent state is representable. The detail is at §8.1.
2. **The toggle of a step stays on the encoder press.** **RECORDING will take `SHIFT` plus `PLAY` together**, a **ninth gesture** the original does not have. It is not a function callback but a state: `input::shiftHeld()` already exists, so PLAY asks whether SHIFT is held. The transport keeps PLAY alone.
3. **The long press threshold stays at 750 ms**, the threshold of libGravity, and not the 300 ms of the original. An accepted divergence: 750 ms is **measured** on the module, ten deliberate presses and ten short presses, with no false long press. 300 ms is not measured, and the constant is not adjustable in the pinned dependency, so the adapter would have to time the press itself.
4. **The acceleration of the encoder disappears everywhere, the tempo included.** The original does not accelerate, so FlexSeq will no longer hold a rule and an exception, but one rule. **An accepted consequence**: the tempo range holds **280** values, so to cross it asks for 280 detents. ⚠️ **This figure said 270 until 2026-09-03**, when the range became `[20, 300]`; see decision 8 below.
5. **The reversal filter stays at 12 ms**, and not the 200 ms of the original. An accepted divergence, and it is the only one that rests on a measurement of both sides: the fastest bounce is 2 ms, a deliberate reversal takes 509 to 1003 ms, and 200 ms would swallow a sharp correction.
6. **The skip chance caps at 9**, so 90 %, as the original interface does. The **effective** value still reaches 10 through the CV modulation, as in the original. A silent channel comes from a change of mode, and not from a setting of 100 %.
7. **`RANGE` comes back now, and the format moves to version 3.**
8. **The tempo range becomes `[20, 300]` — decided on 2026-09-03.** The interface accepted `[30, 300]`, and the original firmware accepts `[20, 200]`. The owner lowered the minimum to the original's 20 and **kept the maximum at 300**. Keeping 300 is a **deliberate divergence**, of the same class as decision 1 above: the four external clock rates against the original's two, an addition that removes nothing. ⚠️ **The choice makes a persistence question disappear.** A range of `[20, 200]` would have put every stored tempo between 201 and 300 outside the bounds, with no rule for the load. `[20, 300]` **contains** the previous range, so no stored value can fall outside it. The clamp to the nearest bound is implemented all the same, as a net for a future narrowing. Measured on the pins at 20 BPM: a step of **2999.86 ms** against 3000.00 expected, and a jitter of 0.29 ms, so 0.01 % of its budget. ⚠️ **No warning is shown when a value is clamped**, and that is a choice rather than an oversight: the main screen carries no free space, and the cost was judged higher than the benefit.
⚠️ **WHAT THE MOVE TO V3 COSTS, in bytes and in data.** The global zone of version 2 holds 3 bytes: the tempo on two, and the source on one. The restitution of the BPM tab asks for `MOD`, the input that modulates the tempo, and `RANGE`. `MODE` and `PPQN` cost nothing, because they are two views of the source byte (§8.1). The zone therefore goes to **5 bytes**: the tempo (2), the source (1), `MOD` (1), `RANGE` (1). That is arithmetic, and not a choice.
⚠️ **The two bytes are ALREADY in version 3, reserved and inert.** §11.1 is the authority for the layout and for the size of the image. The total of 306 bytes written here before is **superseded**: it predated the 36-step foundation and the template / instance model. The v3 image holds **588 bytes**.
A change of version starts **from the defaults again**: the FlexSeq state written on the module since the first flash is lost. The settings of the original firmware, below the address 320, are never touched. The owner chose to do it **now**, at the moment of the series when the module holds the least work.
**Abandoned:** METER / MEASURES, the rhythmic signature and its derived value · the triplet groups of "3 consecutive steps" · the note-value glyphs, from the whole note to the demisemiquaver · **CV to an absolute STEP position**, which would be a new channel mode and not a destination · **CV to a global Reset**, because the global Reset belongs to the external clock input · **any use of `AnalogInput::IsRisingEdge()`**, an audited anomaly (§10.5) · **a shorter EDIT PATTERN header**, because the clarity came first · **a RAM cache of the title band**, 128 B, because the RAM stays for features · **a call to `Gravity::Process()`** from the main loop, because it is incompatible with the ADC under interrupt, and its pieces are called separately (§10.6).
**Open or deferred:** the separate hooks for the MIDI and Ext transport events · the avr8js backend inside the simulator · **the merge of the clock source and the PPQN into one field `SRC`**: the original separates `MODE` (INT/EXT/MIDI) and `PPQN`, and FlexSeq merged them into **six** values (`INT`, `EXT24`, `EXT4`, `EXT2`, `EXT1`, `MIDI`). That divergence was **never decided**, it appeared at the implementation of the transport, and the conformity audit must settle it. ✅ **Closed on 2026-11-10 by lot 17a**: the two fields are separate, §12.1 · **one font for the whole screen**: `setFont(u8g2_font_5x7_tr)` is called once in `main.cpp` and never changed, so no parameter reads as the main one, and the ten in-house glyphs that were to replace `logisoso26` are designed and not implemented · **`RANGE` has no byte in the v2 format**: §10.1 keeps it and the original persists it, so its return would ask for an image of 305 bytes and a version byte at 3 · **the values `EXT2` and `EXT1`**: the original offers `24` and `4` in PPQN alone, and libGravity can do all four. Read to the letter, "as on the original" removes them, and it is the only item of the audit of 2026-08-23 that stays open · the **RECORDING mode** (§5.5: the design points are set, the assignment of the physical controls is to define, and it is not a priority) · the **CV destinations** (§10.2): the sampling mechanism and the edge detection exist and are verified (§10.5, §10.6), and the routing per channel, the quantisation and the application at the step boundary are still to implement · **a sampling conditioned on the routing**: the 5.6 % of CPU of the ISR are paid even when no channel routes a CV. **Deferred to §10.2 by a decision of the owner (2026-08-21)**, with its reason: alone, the conditioning would be inapplicable, because no channel routes a CV today, so to condition it would amount to cutting the CV · **controls not wired in `main.cpp` — found on 2026-08-21**: the production binary calls `clock.AttachIntHandler()` alone. Not `AttachExtHandler`, not `SetSource`, not `SetTempo`, and not `Start` or `Stop`. And the buttons and the encoder are only `Process()`-ed, because no callback is wired to an action. The firmware therefore plays the **internal clock at a fixed 120 BPM**, with the transport started by default. It runs six channels on the pattern 0, plus the screen. Nothing is controllable. That is not a defect but the state of progress: it is to wire with the UI (§12) and the transport (§8). A direct consequence for the first flash: it would validate the **hardware chain**, and not the features, which are not there yet.
- **the first physical flash** — **deferred by a decision of the owner (2026-08-21): the module is available, the wait is deliberate, and it no longer rests on a missing precondition.** Every precondition of §17 is met — the reference to "§12" was wrong, because §12 is the UI — and `env:bringup` makes that flash diagnosable. Two gestures come before it, established at §2: check that the module is **Rev 2+**, so that the SHIFT button is present, and **back up the Flash and the EEPROM**. What stays lifts only by flashing: the mounting of the OLED, the real CV conversion, the wiring of the outputs, and the external clock.
---
## 17. Constraints and rules of development
- Do not modify the hardware, and do not modify `libGravity`, without a separate and versioned decision.
- Watch the RAM and the Flash at every structural step.
- Avoid dynamic allocations in the embedded domain.
- Write a unit test for every new behaviour.
- Keep the ability to restore the original firmware.
- Do not make the firmware depend on the Mac, and not on Node.js. TypeScript2Cxx and avr8js are not runtime dependencies of the module.
- **The PRD cycle:** design → prototype and tests → decision → a review of the PRD → a normative update → implementation.
---
## 18. The libGravity dependency — audited anomalies
`libGravity.cpp` (`Gravity::Process`) holds a loop whose index is **not initialised**: `for (int i; i < OUTPUT_COUNT; i++)`, so undefined behaviour. libGravity is frozen and not modifiable, so FlexSeq **works around** it, and it drives the auto-off of the outputs explicitly in its main loop. To report upstream if an evolution of the dependency ever comes up.
> **The characterization suite — restored on 2026-08-20.** Prose alone no longer describes the audited anomalies: the PlatformIO environment `native_libgravity` **reproduces** them, with **7 red assertions by construction** out of 68, spread over `AnalogInput`, `Button`, `Encoder` and `DigitalOutput`. Since 2026-08-20, `test_gravity` also carries the **characterization of `Gravity::Process()`**: it reads exactly two analogue inputs, CV1 and CV2, once each, and it polls both buttons plus the button of the encoder. FlexSeq no longer calls that function (§10.6), so the risk is not to miss an upstream evolution, because a decision pins the dependency. The risk is to forget to re-audit it at the next bump of the pin. A twin test checks that the pieces called instead cover the same inputs with **zero** analogue read. The script `tools/run-libgravity-tests.sh` checks that the set of failures is **exactly** the audited one, and it fails on any drift in both directions: an anomaly that disappears counts as an unexpected failure. The normative list of the anomalies lives in `CLAUDE.md`, and the detail per test in `test/README`. Those six tests had stopped compiling for four months with no signal at all. A `test_filter` removed them from the collection, in the same commit that removed their include paths. **Verified on 2026-08-20:** none of these anomalies is fixed upstream, 3 commits after the pinned commit.
>
> **REACHABILITY AUDIT — 2026-08-21.** To reproduce an anomaly is not the same thing as to know whether it sits **on our path of execution**. Verified by a read of the code that is called, and by a separation of the active code from the comments:
>
> \| Anomaly \| On the path of the production binary? \|
> \|---\|---\|
> \| `AnalogInput::IsRisingEdge()` \| **no** — never called, and `CvGate` replaces it (§10.5) \|
> \| `Gravity::Process()`, the uninitialised index \| **no** in `main.cpp` · **yes** in `wokwi_main.cpp`, the only active call left \|
> \| `Clock::SetSource()`, `SOURCE_LAST` \| **no** — no source is chosen, and it shows up as a compiler warning \|
> \| `Button`, a release lost at the debounce \| **latent** — `Process()` is called, and no callback is wired \|
> \| `Encoder`, a false first movement \| **latent** — the same \|
> \| `DigitalOutput::Init()`, it does not switch off \| **latent** — see below \|
>
> **The three "latent" ones become active exactly when the UI and the transport are wired** (§12, §8). The adaptation layer must absorb them, and that is the trap not to rediscover at that moment.
>
> **`DigitalOutput::Init()` is harmless on a cold start, and the reason must be named**: an AVR reset leaves `PORT` at 0, so `pinMode(pin, OUTPUT)` pulls the pin low, and `gravity` is a **global** object in `.bss`, so `on_` starts false. **No output can therefore stay stuck high at the first flash.** It becomes real on a **soft reset** — the original firmware exposes a `reboot()` — or on a second `Init()`: the pin would stay HIGH while the firmware believes it is off, and nothing would ever switch it off. To handle if a software restart is ever added.
>
> The matching actions are tracked in `docs/open-risks.md`, lines 14 to 16.
---
## 19. Criteria of success
The final firmware must run on the **unchanged** Gravity hardware · keep the historical features the project retained · offer patterns of 1 to 36 steps with the `masterPhase` temporal model · stay inside the RAM and Flash budget · allow the restoration of the original firmware.
<page url="https://app.notion.com/p/3c7d2c2576ce813fa814eb6259949d5f">Conception — fractionnement des salves SHIFT</page>

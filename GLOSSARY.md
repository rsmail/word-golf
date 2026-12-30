# Word Links

Shared gameplay language for the Word Links semantic golf game. These terms describe player-facing concepts, not their software implementation.

## Language

**Daily Course**:
An ordered set of **three Holes** assigned to one **Puzzle Date**. All players on the same date receive the same course for a given scoring version.
_Avoid_: Round (when referring to the full set of holes)

**Puzzle Date**:
The UTC calendar date that identifies a **Daily Course**.
_Avoid_: Local day

**Hole**:
A single word puzzle with a hidden **Target Word**, visible **Tee Word**, **Hint**, and **Par**. A hole ends when the exact target is found (**Holed**) or the player reaches the published limit (**Capped**).
_Avoid_: Level, question

**Target Word**:
The hidden word the player must guess exactly to finish a **Hole**.
_Avoid_: Goal word, answer (in canonical gameplay terminology)

**Tee Word**:
The starting word supplied for free at the beginning of a **Hole**. It establishes the ball's initial semantic distance without counting as a **Stroke**.
_Avoid_: First guess

**Hint**:
A visible clue that helps a player search for the **Target Word**.
_Avoid_: Answer

**Caddie Hint**:
An optional additional **Hint** that becomes available after a player reaches **Par** without holing out. Requesting it adds a **Hint Penalty** of +1 to the numerical score. Additional purchased hints are progressively more informative, and each costs another +1. The maximum number per hole remains undecided (ADR 0007).
_Avoid_: Free hint, automatic hint

**Hint Penalty**:
One extra scoring stroke charged **per additional Caddie Hint** a player requests. It is not an accepted **Guess**, does not move the ball, and must be tracked separately from actual **Strokes** (ADR 0007).
_Avoid_: Guess, ball movement

**Guess**:
A word submitted by the player for consideration. Rejected guesses, including invalid, unknown, or repeated words, are not **Strokes**.
_Avoid_: Shot (until the guess has been accepted)

**Stroke**:
One accepted, unique **Guess** on a **Hole**. Each stroke changes the current ball position according to its **Yardage**, except that the exact **Target Word** finishes the hole.
_Avoid_: Attempt (which could include invalid submissions)

**Proximity Rank**:
The relative closeness of an accepted word to a **Target Word** among the supported words for that hole; the target has rank zero and lower ranks are closer.
_Avoid_: Similarity score (when referring to an ordered position)

**Yardage**:
The displayed distance between the ball and flag derived from **Proximity Rank**. Zero yards means the **Target Word** was guessed exactly.
_Avoid_: Geographic distance, physical golf distance

**Current Guess**:
The most recent accepted **Guess**; its **Yardage** sets the ball's current position. It can be farther from the **Target Word** than an earlier guess.
_Avoid_: Best guess

**Best Guess**:
The accepted **Guess** with the lowest **Proximity Rank** so far on a **Hole**. It is tracked and visibly displayed separately from the **Current Guess** even after a worse shot, to help players recover their train of thought (ADR 0008). Before an accepted guess improves on the tee anchor, label the tee separately rather than treating it as a stroke.
_Avoid_: Last guess

**Par**:
The curated reference number of **Strokes** for a **Hole**. Development pars are provisional; eventual values will be researched and calibrated using real NLP puzzles and playtests (ADR 0003), rather than assuming conventional 3/4/5.
_Avoid_: Stroke limit

**Holed**:
A **Hole** completed by guessing the exact **Target Word**. The completed numerical score is its total number of **Strokes** relative to **Par**.
_Avoid_: Close enough

**Capped**:
A **Hole** concluded without finding its **Target Word** because the player reached **Maximum Strokes** or voluntarily **Picked Up** early. It receives the published maximum as a numerical score, remains distinguishable from **Holed**, and unlocks the next hole (ADR 0005).
_Avoid_: Holed, Par

**Pick Up**:
A deliberate, confirmed choice to end an unsolved **Hole** before the stroke maximum. The **Target Word** is then revealed and the hole receives a **Capped** numerical score equal to the full **Maximum Strokes**, not the number of guesses actually taken (ADR 0006).
_Avoid_: Give up (which previously implied a non-numerical DNF)

**DNF**:
A legacy prototype status for an unfinished **Hole** that currently has no numerical score. The agreed product behavior replaces maximum-stroke DNF with **Capped**; existing persisted DNF records must not silently be reinterpreted as capped scores (ADR 0005).
_Avoid_: Capped (when describing legacy saved data)

**Sequential Progression**:
The rule that the next **Hole** unlocks only after the current **Hole** ends. Selected for the daily game; not yet enforced by the prototype (ADR 0004).

**Maximum Strokes**:
A calibratable per-hole gameplay limit designed to prevent indefinite guessing. Reaching it without solving the target produces a numerical **Capped** score, equal to the maximum. The calibrated limit is not yet decided; it is distinct from the prototype's 100-stroke operational safety guard (ADRs 0004–0005).
_Avoid_: Par (which is a reference score, not a limit)

**Personal Handicap-Like Index**:
A potential future summary of a player's performance across daily courses. Not yet defined or calibrated, and not an official golf handicap; do not derive it simply from an unvalidated par baseline.
_Avoid_: Official handicap

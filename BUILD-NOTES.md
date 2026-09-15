# Chronon Logistics — landing page build notes

Built from `CHRONON-LANDING-PAGE-SPEC.md` (frame `6102:2`, page
"Landing Page - SOURCE OF TRUTH", file key `9XIVYU9a66tSTa7n067gHE`).

## Running it

Open `index.html` directly, or serve the folder over HTTP:

```bash
npx serve chronon-landing-page
```

Serving over HTTP is preferable — a static server that honours HTTP range
requests lets the three MP4s stream and seek properly.

## Layout

```
index.html            all twelve sections, in scroll order
css/tokens.css        PART 2 design tokens + the four effect styles
css/base.css          page shell; the 1920 x 9229 stage
css/sections-a.css    S1 – S6
css/sections-b.css    S7 – S12
css/motion.css        the 60 animated nodes (generated from the PART 5 tables)
js/motion.js          stage scaling + the scroll triggers
public/assets/        79 Figma exports (4 PNG, 13 SVG, 62 Globe 2 vectors)
public/videos/        the three .mp4 files from §3.5
```

Every element carries `data-layer="<Figma layer name>"` and `data-node="<node id>"`,
and every animated layer carries `data-anim="<node id>"`, so the build stays
traceable back to the file.

## Verified

Checked in-browser against the rendered page, not just by reading the CSS:

- Stage is exactly **1920 x 9229**; no horizontal scrollbar at any viewport width.
- All twelve sections sit at the exact `left`/`top`/`width`/`height` from PART 1.
  `Oceand + Land Freight` overlaps the right half of `Network / Reach` as intended.
- All **31 `— Mask` layers** exist as real clipping boxes at their stated sizes.
- **60 animated nodes**, each with the exact delay, duration, `ease-out`
  (`cubic-bezier(0, 0, 0.58, 1)`) and from-value from the PART 5 tables.
- Nothing animates before its section is triggered; nothing flashes in on load;
  each section plays once and does not replay on scroll-up; `Loop Track`
  (`6102:391`) is the only loop — 16s, linear, infinite.
- Manrope only, in weights 300/400/600/700/800. No stray hex: every colour is a
  PART 2 token value.
- All 79 exports load locally; Globe 2 is built from all 62 vector layers;
  all three videos play, and `Clean Ocean - Video 1` keeps `mix-blend-mode: lighten`.
- Layer geometry was additionally diffed against the Figma frame itself — every
  checked layer lands within 1px of its Figma x/y/w/h.

## Menu navigation

Each word in the Header (`6102:10`) and Footer (`6102:855`) menus is an anchor
that jumps instantly to its section — native `href="#id"`, no smooth scrolling,
no JavaScript. Both menus use the same seven targets:

| Word | Section | y |
|---|---|---|
| HOME | S1 Hero Section | 0 |
| SERVICES | S4 Core Services | 3240 |
| OCEAN&nbsp;&nbsp;FREIGHT | S3 Positioning Intro | 2160 |
| GROUND FREIGHT | S3 Positioning Intro | 2160 |
| THE CHRONON STANDARD | S5 The Chronon Standard | 4072 |
| ABOUT | S7 Ethymology | 5574 |
| CONTACT | *opens the contact pop-up* | — |

The two freight words share a target: Positioning Intro is the section that
carries both the Ocean Freight and Land Freight imagery ("Chronon ships by sea
and by land"); there is no separate section for either mode.

`SEE OUR SERVICES` (`6102:22`) jumps to Core Services (3240) — a real `<a>`,
same instant jump.

The menu string is **not** changed: each word is wrapped in an `<a>` and the
`/` separators stay plain text, and the generator asserts at build time that the
pieces rejoin into the original string character for character, multi-space runs
included. Links inherit the layer's colour, weight and text-shadow and carry no
underline, so both menus render exactly as before — verified by diffing the
settled geometry of both nav layers against Figma after the change (0px delta).

Two things this required:

- **The line is wrapped in one `<span class="nav-line">`.** The nav text layer is
  a `flex-direction: column` container; as direct children the words and
  separators would each become a flex item and stack vertically. One wrapping
  span keeps the line a single block-level flex item, exactly as the bare text
  node was.
- **`#stage-wrap` and `body` use `overflow: clip`, not `hidden`.** `hidden` makes
  an element a scroll container, so the anchor jumps scrolled the *wrapper*
  instead of the page — every link except HOME went nowhere. `clip` clips
  identically without creating a scroll container. All 14 links were then
  confirmed to land on their exact target from both menus, in both directions.

## Contact pop-up

`css/contact.css` + `js/contact.js`. A native `<dialog>` opened by five
triggers: CONTACT in both menus, REQUEST A CONSULTATION in both the hero and the
closing CTA, and ASK ABOUT THE CHRONON STANDARD.

Rebuilt 13 Sep 2026 per the "Contact Modal" handoff spec — a redesign, not a
diff, replacing the old 300 x 285 placeholder (one email input, one textarea)
with a 544px panel: overline, heading, labelled fields, and a full-width
Submit. The panel's height is not fixed — it hugs its content.

The spec's own arithmetic landed the panel at ~847px (four fields: Name,
Email, Company, Shipment details at a 160px textarea), which needed a scroll
to reach Submit on common laptop viewport heights. Shortened same-day, after
the initial build, at the user's request: the Company field was dropped and
the Shipment details textarea cut from 160px to 120px, landing the panel at
~685px — no scroll needed down to roughly a 750px-tall viewport. Both changes
are a deliberate departure from the spec's own numbers, not an oversight.

Notes on what changed and what the spec left open:

- **The `<dialog>` itself only hosts the backdrop and modal mechanics; all
  visible chrome (background, border, radius, shadow, padding) lives on the
  element, and the close button is a sibling of `.dialog-scroll`, not a child
  of it — `dialog:modal`'s own UA stylesheet gives the `<dialog>` an
  `overflow: auto` (and effectively pins its `position`) that fights an inner
  scroll wrapper if you don't explicitly reset it; `.contact-dialog { overflow:
  visible }` plus `min-height: 0` on `.dialog-scroll` is what makes only the
  inner wrapper scroll on short viewports, keeping the close button pinned to
  the corner instead of scrolling away with the form.
- **Focus lands on the panel itself** (`dialog.focus()`, via `tabindex="-1"`),
  not the first field — deliberate, per the spec's accessibility notes, and
  also avoids popping a mobile keyboard open on open. A full focus trap keeps
  Tab/Shift+Tab cycling through close button → fields → Submit → close button.
- **Validation is inline**, on blur and on submit: `novalidate` on the form
  suppresses only the browser's own bubble UI, not the Constraint Validation
  API, so `required` / `type="email"` still drive it. Errors reuse the
  per-field helper slot (`aria-live="polite"`, `aria-invalid`) rather than
  adding a line — true without a height jump only for Email, which already
  reserves that slot; Name and Shipment details don't reserve one in the
  spec's own height table, so they grow slightly on error. The spec doesn't resolve
  this either way, so it's flagged here rather than decided silently.
  Required: Name, Email, Shipment details.
- **Motion uses explicit durations**, not a token, per the spec's own
  "Motion — token gap" note: 250ms fade+rise in, 150ms fade-only out, 200ms
  flat cross-fade Request → Sent (both panels briefly co-exist, opacity only).
  `prefers-reduced-motion` drops the rise and zeroes all three durations.
- **The pop-up is outside `#stage-wrap`**, so the 1920px canvas's scale
  transform does not shrink it — it renders at its true 544px width, centred
  in the viewport, at any window size.

Behaviour, all verified in-browser: opens from all five triggers; Escape and a
click on the scrim both dismiss (routed through the same animated close, so
neither one skips the fade-out); the close button dismisses; focus returns to
whichever of the five triggers was actually used; the page behind is inert.

## Thank-you pop-up

Pressing Submit cross-fades the contact panel into the thank-you panel — it
replaces the form outright rather than appending below it, so there is nothing
left to submit twice. Same panel shell as the request form (width, radius,
border, background, close button), sized to its own shorter content: overline,
"Thank you." heading, a confirmation paragraph, and a 1px rule.

- The confirmation copy ("Your request is with our team...") was supplied
  after the initial build — the spec itself only gave the body's typography
  and its ~90px (3-line) height, not its wording.
- The heading is **"Thank you."**, exactly as the spec's content line gives it
  (the old build used the pre-redesign "Thank you!").

**Dismissal.** Same as the contact panel: scrim click, Escape, or the close
button. (The pre-redesign version had no close button or Escape handler by
design; the new spec explicitly asks for both, so that's a deliberate
behaviour change, not an oversight.)

**Prototype: nothing is kept.** No endpoint, nothing sent, nothing stored. The
form is reset the moment Submit is pressed, so reopening the contact box always
shows empty fields.

## Where the build departs from the spec, and why

The spec's CSS blocks are Figma Dev Mode's translation of auto-layout frames, and
in five places that translation is lossy or self-contradictory. Each departure
below is the minimum change needed to make the section render, and each was
settled against the Figma frame the spec was extracted from.

**1. S5 `The Chronon Standard` — rebuilt from the frame's own coordinates.**
As written (panel = flex column, `padding: 200px 180px`, `border: 120px`, with the
625px logo as a flex item) the panel measures **1769px tall inside an 865px
section** and overflowed ~900px into the Differentiator. The frame shows the panel
is a fixed **1920 x 865** whose children are absolutely positioned, and that
`Chronon - Logo Vector` (`6102:579`) is a **sibling** of the panel at `x:120 y:120`
— artwork left, copy right, which is also what its `translateX(-600px)` entrance
implies. Children now sit at their frame coordinates (verified 0px delta), and the
120px frame is drawn as an overlay so it doesn't shift that coordinate origin.

**2. Sections clip both axes instead of `overflow-y: auto`.**
Figma frames clip their content; Dev Mode emits that as the asymmetric pair
`overflow-x: clip; overflow-y: auto`. In a browser the `auto` turned the
animations' off-screen "from" states into real scrollbars inside S1, S3, S7, S8
and S9 — which also stole 15px of content width. All seven occurrences are now
`overflow: clip`.

**3. S8 `What We Believe` — `padding: 60px` + the 120px border.**
The spec gives `padding: 180px` *and* `border: 120px`. Applied literally that
leaves a 1320px content box, which would clip 240px off the 1560px heading mask
and the 1540px belief grid. `1920 − (2 × 180) = 1560` exactly, so the stated 180px
is the inset from the section's **outer** edge, of which the frame already supplies
120. The frame confirms it: heading at `x:180`, grid at `x:200 y:306` — which this
build now reproduces exactly.

**4. Five centred text layers use `translate(-50%, -50%)`.**
The spec gives these a `left` equal to exactly half their mask's width but only
`transform: translateY(-50%)` — which would push the text off its clipping box and
hide most of it. Affected: the hero and footer nav strings (`6102:10`, `6102:855`)
and the three CTA labels (`6102:18`, `6102:24`, `6102:811`). The frame confirms the
centred reading (e.g. footer nav text sits at `x:0` in its 1405px mask).

**5. The animated offset rides on the CSS `translate` property**, not `transform`.
Many of these layers already carry a static `transform` (`translateY(-50%)`,
`translateX(-100%)`, a `rotate(90deg)` parent). Using the independent `translate`
property composes with that instead of overwriting it, so no spec'd transform had
to be rewritten. Reduced motion resets `translate` only, leaving static transforms
intact.

**6. A passive scroll listener backs up the IntersectionObserver.**
The observer drives the normal case exactly as specified. It cannot see one
situation, though: a section skipped in a single leap — the End key, a footer
anchor, a browser-restored scroll position — goes straight from below the viewport
to above it without ever intersecting, so it never fires and stays at its "from"
state forever, blank if the visitor then scrolls back up. Jumping to the bottom of
this page settled only 29 of the 60 nodes before the fix. The listener applies the
identical trigger test (top edge at 75% of viewport height), each section still
fires exactly once and is then dropped, and the listener removes itself once all
twelve have played — so a normal top-to-bottom read behaves exactly as specified.

Two smaller things, both handled without changing the spec:

- **Group frames** (`6102:4`, `6102:442`) are transparent pass-throughs. The spec
  lists them at `left:-4px/top:-4px` and `left:60px/top:273px`, but their children's
  coordinates are section-relative, so treating the groups as offset parents would
  shift everything. Confirmed by the frame: `Ocean + Land Motion` lands flush on the
  inner edge of the 120px border at x=1800.
- **Proofbar rows** (`6102:314`, `245`, `173`, `98`) are "contents" groups. They are
  built as full-section transparent wrappers that carry the row animation, with
  children keeping their section-relative coordinates.

## One thing worth your eye

The spec's CTA buttons use `gap: 8px` inside `padding: 0 16px`, which centres the
label and arrow as a pair — that is what is built, and the label lands exactly
where Figma puts it. The Figma frames, though, place the arrow about 32px further
right (an effective ~40px gap) on all four CTAs. The spec is unambiguous here so it
was followed; if you want the frame's spacing instead, change `gap` to `40px` on
`.cta-button` in `css/sections-a.css`.

## Not touched

`chronon-scrollytelling-prototype/` did not exist in the working directory, so
there was nothing to delete — and nothing in it was read. Nothing outside this
folder was used except the three `.mp4` files named in §3.5.

# unimo.app

The homepage. Static files, no third-party requests, no cookies. The files run as they are; a build makes them
small and names them by what is in them before they are published (below, "Publishing").

It is being rebuilt one section at a time. So far it has the opening (the top bar, the headline, the download
button, the bar), the bar's road (the stretch of page where scrolling types into the bar) and the desk (a laptop
and a phone, what passes between them, and the question that was passed, put to the agent and then looked up on
the web), the sealed memo, which shows who can read all of it ("Only you can access it"), the quiet phone
("Minimal design. Maximum focus.") and the finale ("One more thing…": the bar does sums). After the story come
Features (the long story, short), the credits (everything is open source, and what unimo is built on), the
questions, what it costs, and the part where unimo is installed.

## Look at it

```bash
python3 tools/serve.py
```

Then open <http://localhost:5173> (another port: `python3 tools/serve.py 8080`). It has to be served: the scripts
are modules, so opening `index.html` from disk shows the page without them.

Use this server and not a plain `python3 -m http.server`, which fills the browser's console with errors that
are not the page's. The plain one says nothing about keeping copies, so a browser may run an old copy of one
script beside a new copy of another. And it lets only five connections wait at a time, while the page sends for
some thirty files in one go: some are turned away ("connection reset"). `tools/serve.py` forbids copies, keeps
connections open and takes many at once.

Not `bun index.html` either. That is bun's bundler, not a file server: it rewrites the page's styles and
scripts, and it answers every address it does not know with the page itself. The page sends for some of its
files only while it runs (a language, the castle's drawing), bun does not know those, and so the page gets its
own source in their place: the languages fall back to English and there is no drawing. (Before `castle.js`
took only plain text for a drawing, it drew that source.)

## Where things are

| File | What it holds |
|---|---|
| `index.html` | The page, in English. Every translatable element carries `data-i18n="key"`. Its `<style>` holds the styles of the first screen and the bar's road; colours and sizes are the custom properties at its top. |
| `policies/` | thinking.tools' policies, a git submodule. Its build writes them as one page, `policies/index.html` (below, "The policies"). |
| `terms/index.html`, `privacy/index.html` | The two addresses the apps open (`unimo.app/terms`, `unimo.app/privacy`). Each sends its reader on to that policy in the page above. |
| `assets/unimo.css` | The styles of what lies below the first screen: the desk, and the two chapters under it. |
| `assets/unimo.js` | Starts the page: the language, the menu, the name in the top bar. Then the roads. |
| `assets/road.js` | What the roads share: how far along a held stage the page has scrolled, and which parts of a scene are there at which step. |
| `assets/bar.js` | The bar's road: turns that distance into what the bar shows. |
| `assets/desk.js` | The desk's two roads: turns them into which step of the scene shows. |
| `assets/spinner.js` | The apps' spinner, drawn as `unimo-ui-lib` draws it. |
| `assets/seal.js` | Only yours: the third road. Encrypts the memo in the visitor's browser and turns its characters as the page scrolls. |
| `assets/quiet.js` | Quiet: the fourth road. Says which step the phone shows, and types into its bar on the last one. |
| `assets/finale.js` | The finale: the fifth road. Fades the screen to black, types its sums into the bar and shows their answers. |
| `assets/features.js` | Features: lights its panes as they come up the screen. |
| `assets/clock.js` | Sets the clocks on the drawn devices to the visitor's time. |
| `assets/install.js` | Install: once the box is ticked, points the downloads at the newest desktop release's files. |
| `assets/release.js` | Which release the mirror's manifest names, and where that release's files are. |
| `assets/castle.js` | Fetches the drawing behind the page's last part when that part comes near. |
| `assets/castle-*.txt` | Prague Castle drawn in characters: a wide drawing, and one for narrow screens. |
| `assets/lang.js` | Loads a language and repaints the page. |
| `assets/lang/*.json` | One file per language other than English. |
| `assets/apps/*.png` | The icons of the apps in the bar's list, as macOS ships them. |
| `assets/people/*.avif` | The face of the person in the bar's list. |
| `assets/found/*.avif` | The pictures the bar finds on the web, on the desk. |
| `assets/sites/*.png` | The icons of the three sites the bar finds there. |
| `assets/wallpapers/*.avif` | The wallpapers the desk's laptop can show, by system, light and dark. |
| `assets/og.jpg` | The picture a shared link to the page shows (below, "The picture a shared link shows"). |
| `social/banner*.jpg` | The banner at the top of unimo's profiles (same section). Not served by the site. |
| `stripe/plan-*.jpg` | The pictures of Free, Core and Tinkerer in Stripe (same section). Not served by the site. |
| `tools/serve.py` | The server above. |
| `tools/check-i18n.mjs` | Holds the language files, the picker and the list in the head to each other. |
| `tools/check-install.mjs` | Checks the install part: the reading of a manifest, the page's download links, and its two codes. |
| `tools/release.mjs` | Points the page's downloads at the newest releases. |
| `tools/qr.mjs` | Draws the install part's QR codes into the page, each from its address. |
| `tools/sums.mjs` | Asks the apps' own calculator for the answers to the finale's sums. |
| `tools/app-icons.swift` | Writes the app icons, from the apps on a Mac. |
| `tools/og.html`, `tools/banner.html`, `tools/plan.html` | The share image, the profile banner and the plans' pictures, as pages; `tools/picture.css` holds what they share. |
| `tools/picture.swift` | Draws those pages into pictures. |
| `tools/castle.mjs` | Draws a photograph in characters (the two castle drawings). |
| `tools/dist.mjs` | The build: writes what a server has to serve into `dist/`, made small and named by what is in it. |
| `tools/policies.css` | unimo's colours and type for the policies' page (below, "The policies"). |
| `package.json`, `bun.lock` | What the tools depend on, and the versions they are held to: esbuild for the build, `qrcode-generator` for the codes. |
| `.github/workflows/site.yml` | Builds the site on GitHub: `dev` for the preview, `main` for the release (below, "Publishing"). |

## What loads when

The first paint waits for `index.html` and nothing else. The styles of the first screen are written into the
page, the logo is drawn by them, and the first screen has no picture to fetch.

Everything else is sent for at the same moment, without being waited for:

- `assets/unimo.css`, for the desk and the chapters. Until it is in, their scenes are held back (`.desk-scene`,
  `.seal-scene`, `.quiet-scene` and `.finale-scene` in the page's own styles) and their captions read as plain
  text. What unimo is installed from is held back with them (`.install-stage`): that sheet places its aura
  and keeps the downloads behind the checkbox. So is the light behind each plan (`.plan .aura`): until that
  sheet has placed it, the four would lie at the top of the page, behind the opening.
- The scripts. `unimo.js` and `lang.js` see to the first screen. The scripts of what lies further down (the
  roads, the memo that seals itself, the clocks) are fetched alongside and run once the first screen has been
  painted.
- A visitor's language, if the page speaks it: the script in the head sends for the file, and keeps the page
  back until it is in, so that the text does not swap before the visitor's eyes. Anyone else reads English at
  once.
- The app icons, which show once typing starts, and the laptop's wallpaper, which is fetched when the desk is
  near.

So a rule that the first screen needs goes into the page's `<style>`, and anything further down into
`assets/unimo.css`. The condition that makes a road is written in both.

## The page before the rebuild

`index2.html` is the page as it was, kept to look things up in. It still runs, on files that belong to it alone:
`assets/site.css`, `assets/main.js`, `assets/i18n.js`, `assets/bar-demo.js`, `assets/stages.js`,
`assets/icons.svg`, `assets/rings.svg` and the `i18n/` folder. Once it is no longer needed they all go together.

## The picture a shared link shows

`assets/og.jpg` is what chats and feeds show for a link to unimo.app (`og:image` in the head), in the profile
banner's design below: the headline, and the bar holding the page's button and address. It is drawn from
`tools/og.html` with the Mac's own WebKit:

```bash
swiftc -O tools/picture.swift -o /tmp/picture && /tmp/picture tools/og.html assets/og.jpg 1200 630
```

What matters stays inside the middle 630 × 630 and above the bottom 115 pixels: LinkedIn, WhatsApp and others
cut the picture to that square, and X lays the page's title over its foot. Apps keep a picture by its address
for days, so a changed picture needs a new address. The build gives it one: the published file's name carries a
hash of the picture, and the head names that (below, "Publishing").

The banner at the top of unimo's profiles is `tools/banner.html`, drawn at X's size (also Bluesky's and
Mastodon's) and at LinkedIn's:

```bash
/tmp/picture tools/banner.html social/banner.jpg 1500 500
/tmp/picture tools/banner.html social/banner-linkedin.jpg 1584 396
```

Every length in it is a share of the height or width, so one page serves both. Phone apps draw the status bar over
the top two fifths and the profile picture covers the lower left, so the words and the bar stand low and right of
the middle. The bar runs off the right edge, and holds the page's button ("Reserve a seat") and the site's address,
the address in the apps' colour for a link. No platform's logo appears on either picture: Apple's and Microsoft's
may not be used to say that a product runs on theirs; their names may.

The plans' pictures in Stripe, which checkout shows beside each plan's name and price, are `tools/plan.html`, drawn
once per plan:

```bash
for plan in free core tinkerer; do /tmp/picture tools/plan.html stripe/plan-$plan.jpg 1024 1024 $plan; done
```

The mark is the same in all three, as every plan has the whole product. The light around it is what reaches you from
the web and AI, and it grows with what each plan carries. They hold no numbers: Stripe prints the name and the price,
and the amounts are for the page's Pricing part to say.

## Without scripts

The page reads whole without its scripts: the bar and the desk at rest, the memo sealed, the phone with unimo's
own screen, the captions as plain
lists. The script
in the head marks the page with the class `js`, and the styles keep everything that needs a script behind that
class. Should a script fail to arrive, or break while running, the class is taken away again and the page falls
back to the same reading.

## Text and translations

English lives in `index.html`. Every other language is `assets/lang/<code>.json` with the same keys. After
changing text:

```bash
node tools/check-i18n.mjs
```

It lists keys a language is missing or no longer needs. To add a language, add its file, an `<option>` to the
picker in the top bar, and its code to the list in the script in the head (`translated`). The check complains
when the three disagree.

The page follows the device's language. A visitor's own choice lives in the address, as `?lang=xx`.

## The button and the platforms

The button says "Reserve a seat": the beta has a limited number of accounts, and a seat is taken by installing
the app and signing up in it. It wears the mark of the visitor's own system, which the script in the head works
out before first paint, and leads to `#install` near the end of the page (below, "Install"). So does every
platform's name in the line under it. No download is linked from the opening: the files are behind the
checkbox in that part, and nowhere else. A jump there is instant: the page has no smooth scrolling, which
would play every road on the way.

The line begins "Limited seats now open on" (`avail.lead`) and not "Available on": it says what the button means
by a seat, and that only so many are open for now. "Web" stands at the end without an address, as a link still
to be made: give its `<a>` an `href` once the web app (`web-app` in the project) is published somewhere.

The line's first words stand on a line of their own, and under them the platforms take one line on a wide
screen and two on a phone. So the line is reckoned at two lines and at three (`--platform-lines`), which is how
the opening knows its own height. A longer line needs those numbers checked.

## The bar

The bar is a drawing of the desktop app's command bar and result list. Its lengths and colours are the app's own
(`desktop-app/src/ui/styles.css`, and `command-bar.css`, `result.css`, `action-bar.css`, `agent.css` and
`caret.css` in `unimo-ui-lib`), written in `em` where the app says `rem`. One `em` is `--bar-scale`, so that
property is the scale of the drawing, and at 16px it measures what the app measures. When the app's bar changes,
this is where to follow it.

It is drawn twice: large, on its road, and small, on the desk's laptop. On the road the app's row of pills under
a typed query is left out; on the desk it shows once, when the question is pasted in.

## Headings

After the opening's three lines a heading on the page is one size and one weight (`--heading-size` at the top
of `index.html`, semi-bold): the bar's captions, the desk's, "Long story short.", "No ads…", the credits, the
questions and "Built by…". On a 1280px screen that is 36px. The owner found the desk's headings the right
size and the ones at the end of the page "unnecessarily bigger" (51px, and 76px bold for two lines). The one
exception is the three chapters (Only yours, Quiet, the finale), whose claims are 51px on that screen: the
owner had them tried at 36px and asked for them back. What stands under a heading is a size below it: a
pane's name and claim, a question, the first credit. A new heading takes `--heading-size`.

## The roads

A road is a stretch of page that a stage is held over: the stage is `position: sticky` inside a taller block,
which ends in a `::after` that is nothing but distance to scroll. `assets/road.js` turns the distance scrolled
into a number from 0 to 1, and the road's own script turns that number into a picture. Nothing on a road runs on
a timer, so scrolling back plays it backwards. There are five: the bar's, the desk's (two, one inside the other),
the sealed memo's, the quiet phone's and the finale's.

The last three are chapters (`.chapter`, with a `.chapter-stage`): a claim that stays, the points under it one at a
time, a picture under the words. What they share is styled once, in `assets/unimo.css`: the size of the headings,
the list a chapter reads as without its road, and the road itself. A chapter only says how long its road is
(`--road`) and how far from the top of the screen its stage is held (`--held-at`). A stage has to fit the screen
it is held on in every language, so after changing a chapter's words or pictures, measure it on a short screen.

A scene played in steps says in its markup when each part is there: one marked `data-at="2"` is there from step
2, and `data-until="4"` takes it away again at step 4. `road.js` counts the steps off these marks (`stepsOf`) and
switches the parts on; the road's script only works out which step it is. To add a step, mark its parts.
`data-still` on the scene is the step shown where there is no road.

The styles decide where roads exist: with scripts, without a wish for reduced motion, on a screen at least 30rem
tall. Anywhere else the stages scroll with the page, and the scripts, which go by whether a stage is sticky, play
nothing.

### The screen's height

A road's length, where a stage is held and a good many sizes go by the screen's height. On a phone that height
must not move while the page is scrolled, and the styles' own unit and query for it both can:

- Some browsers make room for their own bar by resizing the window. DuckDuckGo on Android does (its
  `BrowserContainerLayoutBehavior.kt` sets the page's margin to the bar's visible height), each time the bar
  slides in or out, which is each time the scrolling turns round. There `svh` follows.
- Elsewhere `svh` keeps still, but a query on the height is not promised to: it may follow the bar.

Every length here that goes by the height is some thirty screens of page in all, so a bar's worth of change
moved the page's end by more than two screens, at every turn of the finger. So the page keeps a measure of its
own, which the script in the head sets before the first paint:

- `--svh`, a hundredth of the screen's height, in pixels. Every length that would be written in `svh` is written
  with it: `calc(55 * var(--svh))`, and inside `clamp()`, `min()`, `max()` or `calc()` just `55 * var(--svh)`.
  Do not write `svh`, `vh` or `dvh` into the styles. Without scripts `--svh` is `1svh`.
- `is-tall` on the page where the screen is at least 30rem tall, and `is-short` where it is also under 38rem,
  for the tighter setting of the three chapters. The styles name them inside `:where()`
  (`.js:where(.is-tall) …`), which adds nothing to a rule's weight and keeps the rule scripts-only. Do not write
  a query on `height` into the styles.

The height is the browser's own for a screen with all its bars showing (read off an element `100svh` tall, or
the window's height where a browser has no such unit). On a touch screen it is taken when the page loads and
again only when the width changes, which is the screen being turned. With a mouse it follows the window. The
scripts that place a road's start go by the same measure (`screenHeight` in `assets/road.js`).

## The top bar

Its links are Usage, Features, the questions and the prices. "Usage" is the story of what unimo does, from the fold to
Features, and leads to its start: `#usage`, an empty block just before the bar's stage. Where the roads play
it lands a little way down the bar's road, with the first thing typed and its caption up (`.js #usage` in
`index.html`, which goes by the numbers of `assets/bar.js`); elsewhere, where the bar stands. The place the bar
is held at is `--bar-hold`, which the stage and the link both go by.

On a phone the name beside the mark gives up its room once the headline has slipped under the bar: it slides in
behind the mark, and comes out again at the top of the page. `unimo.js` marks the page with the class
`is-scrolled` (an `IntersectionObserver` on the headline, so nothing is measured while scrolling), and the styles
do the rest. On a wider screen the name stays.

### The aura

Behind the bar, and reaching up behind the headline, lies a glow in the mark's colours (`.aura`, the first thing
in the bar's `.stage`). It is one square layer: a wheel of the mark's brighter colours, of which a mask lets
five soft spots show. The layer turns once in two and a half minutes, and is squashed to an oval after it has
turned, so the oval keeps still while the colours go round. Nothing is blurred, so the turning is a transform and
no more.

- It belongs to the stage, so it stays behind the bar when the bar is held. `assets/bar.js` says how much of it
  shows (`--aura`): all of it at the top of the page, a good half once the bar has risen to its place, and none
  by the end of the bar's road, so that the stage scrolls on without it.
- On a phone it is half as wide again as the screen, and the stage cuts off what sticks out to the sides.
- A visitor who asked for less motion gets it still, and one whose system paints its own colours not at all.

### The bar's road

The bar starts under the headline. Once it has risen to its place on the screen, the `.stage` it stands in stays
put until the end of `.journey`, and the distance scrolled meanwhile plays what the bar does: an app, a memo, a
file, a person, each with its caption.

- The road is some four fifths of a screen for each of the four, and a short stretch before the first in which
  nothing is typed yet (`LEAD` in `assets/bar.js`). Of a take's stretch, typing in takes the first two fifths
  and typing back out the last seventh. Shorter than this, a flick of the finger went past a whole take.

- Everything the bar shows is markup in `index.html`: a `.take` holds one query (`.take-query`) and the rows that
  answer it, and its `data-caption` numbers the caption it goes with. To add a take, add its markup.
- With each take the bar changes mode, as the app's does when it searches one kind of thing: the take's
  `data-mode` names it, and the bar shows the mark and the placeholder marked `data-in` for that mode (the
  apps' own marks: `unimo-ui-lib`, `Icons.tsx`). Before the first letter it searches everything.
- The first row of a list is the selected one, and only that row names what Return will do.
- A row answers from the second letter typed. `data-from` and `data-until` on a row change that, in letters
  typed: this is how the list of apps narrows from four rows to Signal alone, and the list of people from four
  to one. A caption waits until its list is down to one row for good, with the letters typed and with every
  letter still to come, because a longer list hangs over the caption's place. (The files' list opens at the
  second letter: at the first it is empty, which is not yet narrowed.)
- The memo's web address is drawn as a link, in the apps' colour for one (`--link`, from `unimo-ui-lib`'s
  `tokens.css` and `linked-text.css`). The app puts the linked site's icon on such a row too; the page keeps
  the memo's own mark.
- Files are the desktop app's: it finds files and folders by name, anywhere on the computer, from the second
  letter typed (`MIN_QUERY` in `desktop-app/src-tauri/src/search/files.rs`), and a row is the name with the
  folder it lies in under it, home written as `~` (`ResultRow.tsx`, `files.rs`). The four files are made up:
  the drafts of a thesis, each more final than the one before (`Thesis final`, `Thesis final final`, `Thesis
  final final v2`), and `REALLY final`, which lies two folders deeper, among the old ones. What is typed is
  "final really". "final" finds all four, and from the "r" on only the last is left, as it would be in the
  app: every word typed has to be in a name (`Pattern::parse_query`), and none of the other three has an r in
  it. They stand in the app's order: where names match alike, the shallower and the shorter come first. The
  last one's name and folder are short enough to stand on one line each in a phone's bar, beside the words
  that say what Return will do: a longer row would reach down towards the caption. Under a file the app draws
  the system's own picture for its kind, and this mark where the system has none (`FileIcon`). The names stay
  English in every language, as the memo does. The caption claims what the app does and
  no more: a search by name, on the computer. It says nothing of the unimo folder, whose files are on every
  device: that is the desk's to say (below). And nothing of the switch the search waits behind in the app's
  settings (off until it is turned on, and on a Mac until the app may read the disk).
- The people have numbers no phone can have (area code 555, exchange 010), except the one who is known on
  Signal and has none.
- The typing does not begin at the top of the page but once the bar has risen to the place it is held at, and
  not before its longest list is in view.
- An app's icon stands on its row whole, with no tile behind it. The other rows keep their tiles.

### The desk

A laptop and a phone drawn in CSS, under them their caption, and under that the bar at life size. The comment
above the scene in `index.html` lists its steps.

- It is played on two roads, one inside the other. On the first the whole stage is held (`.desk-stage`): the
  devices, the caption and, from the paste on, the bar with the pasted words. Then the stage is let go and scrolls
  on. The devices leave with it, while its lower part (`.ask`, the caption and the bar) is caught again in the
  middle of the screen and held for a road of its own, the stage's own `::after`. There the agent is picked,
  thinks and answers, and the caption above the bar says what holds while it thinks. Then the bar searches the
  web for the answer: pages first, and after a tap on the Images pill, pictures.
- One count of steps runs through both. `data-from` on `.ask` is the first step of the second road.
- After the message comes a file, in two steps as the message has two: it is put in the unimo folder on the
  laptop, and then it is in the phone's bar. Only then come copy and paste, so that the pasted question is the
  last thing before the agent is asked.
- The folder is open in the visitor's own file manager: Finder on a Mac, GNOME's Files on Linux, Windows'
  Explorer for everyone else (`.folder`, as `.is-finder`, `.is-files` or `.is-explorer`: the three windows are
  in the markup, and the styles show one, by `data-os`). Each lists the folder as the desktop app has that
  system list it (`desktop-app/src-tauri/src/drive/README.md`): Finder as "unimo" under the unimo ring in its
  side list, Explorer as the account's name with "(unimo)" after it, Linux as the folder `~/unimo/<account>`.
  The account in the scene is Arthur's. Ubuntu, where the script in the head knows it, gets its three window
  buttons and its orange. What a window's other places and buttons say is not written out: they are bars, as
  in the system's own bar, so nothing in a window needs translating. A window is drawn 48 units wide whatever
  room it has (`--wide`), so that one unit is ten points of the real window and its measures can be held
  against the real thing. The file's name stays English in every language.
- The file is set down in the window a moment after the window opens, and stands chosen, as a file just
  dropped does. Beside it is the system's own mark for a file on its way up (`.folder-state`): in Finder how
  far it has got, in Explorer the two arrows of its Status column, which turn into the green tick when the
  phone has the file at the next step. Files has no such mark.
- On the phone the bar is then in the mode that lists files, with that mode's mark and hint (`android-app`,
  `UnimoModeMenu.java`), and the row over it is drawn as the Android app draws a file: that same mark, the
  file's name, its size and age, and the badge "Drive" (`UnimoFileResult.java`). The row is the quiet phone's
  (`.quiet-hit`), whose look the two share. When the message is copied the phone is back at rest; the window
  stays open on the laptop.
- What the caption claims for files is what is so: a file put in the folder on a computer is listed on the
  phone, sealed on the device before it leaves (`drive-core/README.md`: AES-256-GCM, a key per file, names
  only in the encrypted index), and the folder is off until it is switched on (the desktop app's "Drive", in
  its settings, per computer). It claims nothing the other way: the phone lists, opens, keeps and deletes
  files, and adds none. It is never called file sharing: nothing is shared with anyone else. The caption names
  no system. The picture does: a visitor on a Mac is shown Finder, and a Mac build has the folder only once
  the release workflow bundles the extension (`desktop-app/src-tauri/src/drive/README.md`), which it did not
  when this was written. Windows and Linux builds have it.
- Both roads go at 55 hundredths of the screen's height a step (`55 * var(--svh)`), which is the chapters' pace, so the page keeps one tempo from the bar to its
  end. A road's length is its steps times that (`.desk::after` and `.desk-stage::after` in `assets/unimo.css`;
  the first is shorter by the three tenths of a screen it starts before the stage is held). To add a step, add
  that much to its road.
- The caption's place is one grid cell that the captions take turns in. The agent's name (`.topic`) keeps the
  first line of it while the points under it (`.is-under-topic`) change.
- The caption about copying names its keys (`.keyed`): its two sentences stand side by side as two halves, and
  over each the keys that do it. The keys are named as the visitor's keyboard names them: the script in the
  head marks the page `data-keys="apple"` on anything of Apple's, which gets ⌘, and everything else gets Ctrl
  (`key.ctrl`, which is "Strg" in German). A key's legend is an attribute that the styles draw
  (`data-legend`), so the heading's text stays the sentence: a reader that takes the page without its styles,
  or before they are in, gets no stray "Ctrl C" in it. A half is lit and its keys are down for the step it is about (its
  `data-at`), so copying and pasting are each pressed as they happen on the devices above. The keys stand in
  the room between the scene and the captions and take none of the captions' own: the place the captions
  share is as tall as its tallest, and a row of keys in it would push the bar under it down the screen, on
  every step. On a phone the heading gives them half a rem of its own, to keep them clear of the drawn
  phone's foot. On a wide screen the heading may be wider than the notes under the headings, for both halves
  to fit on one line. Without a road the keys stand in the text's own flow, up, over a heading set as every
  other: the first sentence, and the second the quieter one.
- The bar under the scene goes through three modes, as the app's does: all, the agent's, the web's. Their parts
  are all in the markup. A part of the second or third mode is marked `in-mode`, and while one is on, the parts
  marked `in-all` step aside. A pill that is about to be taken holds a `.pick`, which is on for that step.
- Searching the web, the bar draws what the app draws (`unimo-ui-lib`, `result.css` and `action-bar.css`): pills
  that keep their width and run off the end; rows of title, address and two lines of the page; pictures as tiles
  in the shape of each picture, in rows that fill the width. Both lists are longer than the room under the bar
  and are cut where it ends, as a list that scrolls is.
- The pictures are fetched when the bar comes near, not when the tiles are first shown: until then the tiles wait
  laid out and unseen (`.is-mosaic:not(.on)` in `assets/unimo.css`).
- While the agent thinks, the icon of its row is the apps' own spinner: a dot on a tumbling orbit that trails the
  logo's colours. (The app keeps the agent's mark there and turns the spinner beside the word "Thinking".) `assets/spinner.js` draws it on a canvas with the numbers of `unimo-ui-lib` (`pixel.ts`,
  `Spinner.tsx`). It moves only while it can be seen, and stands still for a visitor who asked for less motion.
  The canvas has to get its size from the styles: `spinner.js` sees to it that it has no size of its own,
  because a canvas as large as its bitmap, with a bitmap cut to the canvas, doubles on every frame.
- Under the question the agent's row says what it is doing, a line for a step: it thinks, checks a few sites,
  goes through what it found. The words are the Android app's own (`UnimoAgentTools.java`, `step()` and
  `STEP_READING`); the desktop app shows its core's trace there for now. While it checks several sites for
  one fact neither app names them one by one, so the page does not either: they are the three the web search
  lists a step later.
- What the caption claims for the agent is what the apps do: a fact is checked on up to three sites
  (`researchWeb` in `desktop-app/src/agent/tools.ts`), and what the agent reads cannot give it orders
  (`tainted-love`, the library the agent runs on). That nothing is kept and that EU law applies are the
  operator's promises: they are not something this repository can show. The same goes for the web search: the
  gateway passes a search on without the searcher's identity (`gateway/README.md`), and that nothing is logged
  is a promise.
- Each web result wears its site's own icon, as in the app, which draws a globe only where a site has none.
- The three pages in the web results are real pages with words of this site's own under them. The first, the
  encyclopedia's, is translated with the page, address and all; the other two stay as they are.

- The devices are sized in shares of the scene's width, so the scene scales as one piece. Up to 45rem wide the
  phone stands in front of the laptop; from there on they stand side by side.
- The laptop is a plain modern one. A visitor on a Mac gets a MacBook instead (`:root[data-os='mac']`, set by the
  script in the head). The phone is always an Android phone, because that is where unimo runs: a black home
  screen with unimo's bar at its foot, a slim dark pill as the Android app draws it (`android-app`,
  `res/layout/main.xml`, `drawable/glass_pill.xml`).
- The laptop's screen follows the visitor's system too. Its bar (`.sysbar`) is a menu bar on a Mac, a taskbar at
  the foot of the screen on Windows, a plain panel elsewhere, and always ends in the tray, where unimo's icon sits
  beside the clock.
- The wallpaper is the one the visitor's system ships with, in light and dark: a `<picture class="wallpaper">`
  per system in the laptop's screen, of which the styles show the visitor's own. There are three: the Mac's,
  Windows' and Ubuntu's. To add one, put its two files in `assets/wallpapers/` (1280 by 800, AVIF), add its
  `<picture>` with `data-for`, and a line to the rule in `assets/unimo.css` that shows it. Without one the screen
  keeps the mark's colours.
- Which Linux a visitor runs, a browser mostly does not say. Firefox on Ubuntu does, and the script in the head
  then marks the page `data-distro="ubuntu"`. Any other Linux (and Ubuntu in a browser that keeps quiet) gets the
  mark's colours.
- The message arrives on the phone under the icon of the app it came from, and on the laptop under unimo's,
  because there it is unimo that shows it.
- The clocks tell the visitor's time, in the visitor's manner (21:41, or 9:41 PM). `assets/clock.js` sets them,
  and the one on the quiet phone, at the turn of each minute: the one timer on the page. Without scripts they say
  9:41.
- Where the desk has no road it shows its last step (`data-still`). Without scripts no part is switched on, and
  the desk is seen at rest.
- The laptop's bezel is drawn twice: as the lid's own ground, and once more as a ring over the screen's edge
  (`.laptop-lid::after`). Everything in the scene ends on a fraction of a pixel, and where the screen ended on
  one, some browsers let the page show through as a light hairline along its right and lower edges.

## Only yours

The third road (`.seal`). A claim stays ("Only you can access it."), the points it rests on take turns under it,
and under the words stands a picture for each. The comment above it in `index.html` lists the six steps. Captions
and steps work as on the desk.

- The first three steps share one picture: the memo from the bar's road, and under it the three places it is in.
  The middle one is our server, which the page calls by what it is for: unimo's backup and sync.
  Scrolling carries the memo from the phone to our server and on to a laptop, and turns its characters on the
  way, from the first to the last: sealed as it leaves, readable again as it arrives. `assets/seal.js` works out
  where the memo is from how far the page has scrolled (`--place` on `.seal-places`, from 0 to 2), so scrolling
  back turns it back.
- The memo stands on a card (`.seal-text`, the apps' sheet lifted off the page, as the desk's messages are),
  and over the card a line says what it is: "Example of a memo" (`.seal-label`). Readable, its address is in
  the apps' colour for a link, as in the bar's list.
- The three places are drawn as what they are (`.seal-device`: a phone, a cloud, a laptop; this site's own
  drawings), each with its name under it, and a line runs through the three (`.seal-track`). It is drawn twice,
  and of each drawing the part that holds is shown: ahead of the memo small arrowheads that point the way,
  behind it a line in the mark's colours. So the picture says where the memo came from and where it is headed
  even when nothing moves: without scripts, or without a road, that is the memo on our server, with the line
  drawn from the phone.
- Along that line travels the mark of what the memo links to, a video (`.seal-cargo`), and on a place it stands
  inside the drawing: the drawings are open at the height of the line, and the mark is just under half as tall
  as they are. On the way to our server it loses its shape and its colour and arrives as a blob with a few bits
  in it; on the way to the laptop it comes back. The two outlines are the same twelve curves with other
  numbers, so `seal.js` draws every outline between them from the numbers between (`--sealed` runs from 0 to 1
  beside it, for the colour, the play button and the bits). The markup has the blob, and the video's outline in
  `data-plain`: to change either, keep the commands of the two paths the same.
- The drawings are as tall as the screen has room for (`--place-size`, a share of its height between two
  bounds), since this picture is the tallest thing the stage has to hold.
- The sealing is real. `seal.js` encrypts the memo in the visitor's browser, with the cipher the apps use for
  what they keep (AES-256-GCM) and a key made for that visit which never leaves the page. What shows as sealed
  is the beginning of what comes out (the nonce and the sealed bytes, in base64), one character for each of the
  memo's own. A line over the card says that the browser did it (`.seal-real`), and shows only where it did. On
  the road it takes the place of "Example of a memo" for the step in which the memo lies sealed, and the two
  share one place two lines tall, of which the upper lies in the room over the scene: on a phone those words
  take two lines, and the card must not move when one line gives way to the other. Without a road the two
  stand one under the other.
- The memo is set in the system's monospace, in which every character is as wide as every other, so one takes
  another's place without anything moving. For the same reason its lines are the markup's (`.seal-line`), not
  the browser's: a sealed line has no spaces to break at. On a wide screen the first two stand side by side,
  with the space that is between them (`.seal-gap`).
- The markup holds the memo as the server holds it: the text of each line is its sealed form, and `data-plain`
  has its words. Without scripts, without a road, or on a page that was not served securely (a browser encrypts
  only for those), that is what shows: the memo sealed, on our server, in characters that were sealed once for
  real when the page was written. Change the memo and they are stale: seal the new words once and give each line
  as many characters of what comes out as it has itself.
- The other three pictures belong to the road alone: a fingerprint in the logo's colours (no password); the
  recovery key as the Android app writes it (64 hex digits in fours,
  `UnimoAccountDialog.java`; most of them hidden here); and the request of a new device to join, as a
  notification like the one on the desk's laptop (the same parts and measures, at life size), with the app's
  two answers (`desktop-app/src/ui/account/Account.tsx`). Without a road the captions say it all, and the memo
  stands after the caption that is about it (`order`, in `assets/unimo.css`).
- The fingerprint keeps still. Every 2.2 seconds a light goes out through it from its middle: the same ridges
  drawn again behind the print, wider and out of focus, of which a growing ring shows (`.seal-glow`, and its
  mask). Where the light leaves the print a ring sets out. Both go by one length of time (`--beat` on
  `.seal-touch`), so they keep step.
- The headings are large enough for one long word to be wider than a phone. A browser is not left to hyphenate
  them: it splits short words too, to even out two lines ("hi-jack"). A long word says where it may break, with
  a soft hyphen (`&shy;`) in its language's file, as "Wiederherstellungsschlüssel" does.
- A screen under 38rem tall holds the stage only without the line over the card, which is left out there, and
  with the three places drawn smaller. After changing this picture, measure the stage in every language on a
  phone some 610px tall and on one of 568px: those are where it has least to spare.

What the captions say is the wording of `website-draft.md` (sections 6.1 and 9.5), checked against the code: an
email code and no password at sign-up, the phone's fingerprint or screen lock, one recovery key shown once, a
one-time code and a yes on a device already in the account, a wipe on removal.

## Quiet

The fourth road (`.quiet`), a chapter like the one before it, with two claims one after the other. First "Your
old home screen. Designed to hijack your focus.", over a home screen as phones usually have one. Then "New minimal
design.", over unimo's own, with its points: for maximum focus, no triggers, no compulsive app checking, no
forgetting why you unlocked. The second claim says "new" because the first says "old": the one screen turns into
the other. The comment above it in `index.html` lists the five steps.

- The picture is the desk's phone, on its own (`.quiet-scene .phone`), as tall as the screen has room for under
  the captions (`--phone-height`, which takes `--captions-room` off the screen's height).
- The usual home screen is a widget, twenty apps, a dock, and red counts on some. Each app is a tile in one of
  the logo's colours with a drawing of what it is after: a camera that watches, an eye, a megaphone, shelves of
  data, a target, a bell, a cart. The drawings are this site's own (masks in `assets/unimo.css`), and no real
  app or company is shown.
- The first step clears it. As the page scrolls, `assets/quiet.js` takes the pieces away one by one: the
  widget, the apps row by row, the dock. "New minimal design." is only said once the screen is empty and unimo's bar
  has come up: a black screen with one line, which is what unimo's home screen is on Android.
- Two later steps type into the bar as the page scrolls, and show what the words find (`.quiet-take`: the words
  in `.quiet-query`, the row in `.quiet-hit`). "sig" finds Signal, because an app is a word away. "spag" finds
  the memo from the bar's road, which is what the visitor is said to have picked the phone up for; the last
  caption answers the line under the sealed memo ("Nobody is cooking from this." there, "Somebody is cooking
  tonight." here).
- What clutters the screen belongs to the road. Without a road, or without scripts, the phone shows unimo's own
  screen, which is what the markup is.
- What the captions claim is about unimo's home screen on Android: no badges, no widgets, no grid of apps. They
  do not say that the phone's own notifications stop, and they do not say unimo keeps no profile (it keeps a
  simple one).

## The finale

The fifth road (`.finale`), and the last chapter: "One more thing…", and then the bar doing sums. The comment
above it in `index.html` lists the six steps.

- The page goes dark for it, the whole screen at once. `.dusk`, before the chapter, is a stretch of page with
  nothing in it, and while it is scrolled through a black sheet fixed over the screen (`.dusk::before`) grows
  as dense as the stretch is scrolled (`--night` on the page, from 0 to 1, set by `assets/finale.js`). It is complete as the
  chapter comes into view, so no edge between light and dark ever crosses the screen. The night (below) lies over the
  sheet and is black whatever the visitor's theme (`color-scheme: dark`, so every colour takes its dark value in
  there). The top bar fades out under the sheet with the first half of the night and comes back over it with
  the second, dark: it changes while it cannot be seen, when `finale.js` marks the page `is-night`. Without scripts nothing fades,
  and the stretch runs into black as a gradient.
- On the first step the words stand alone. Each later step has a sum (`.sum`), which `finale.js` types into the
  bar as the page scrolls, and under the bar its answer, in the logo's colours and as large as the screen takes:
  as tall as the room kept for it, or as wide as the screen lets so many characters be.
- The answers are the apps' own. Each sum carries in `data-answers` what the desktop app's calculator
  (libqalculate) answers once so many of its characters are typed, so a longer sum shows figures on the way
  ("86.40 + 1" is 87.4, then 101.4, then 99.36). `node tools/sums.mjs "a sum"` prints that attribute; it needs
  the desktop app's folder next to this one, with its packages installed. The answers are written as the app
  writes them: ten significant digits, no grouping, the calculator's own words for units.
- The answer in dollars is of its day: the calculator converts at the rates it carries with it, which are the
  European Central Bank's. Run the tool again before publishing if the figure should be fresh.
- The answers of one sum are all set at the size its longest takes, so a figure that grows while the sum is
  typed grows in place.
- The last sum is seven ones times seven ones, under "Counts better than a super AI." Its answer changes with
  every digit of the second number (1111111, 12222221, 123333321 …) and ends as 1234567654321, the same
  forwards and backwards, which is what the page ends on. So that this can be watched, the sum is typed three
  times as slowly from the second number on (`data-lingers-from`) and takes more of its step (`data-typed-by`).
  The calculator writes out thirteen figures and no more: with eight ones the answer comes in powers of ten.
- Without scripts, or without a road, the chapter reads as a list with the last sum whole, which is what the
  markup has.

## The night

From the finale to the dawn everything stands on one black ground (`.night`, which wraps the finale,
Features, the credits and the questions). It lies over the sheet that darkened the page, and inside it every colour takes its
dark value, whatever the visitor's theme. It is one box on purpose: with a black ground for each part, what lay
under them showed through as a hairline where two met on a fraction of a pixel. A part added after the finale
goes inside it, before the dawn.

## Features

`#features`, after the finale: "Long story short." A line under the heading says what unimo is, for a visitor who
came here straight from the top bar. Then four panes, one for each of four things by name: synchronization,
backups, security, privacy. A pane is a picture of the thing, its name and a claim set as one headline in two
tones (as the chapters set theirs), and three to five facts, each a few words that can be read alone with a line
under them. Under the panes stands what unimo does without: no ads, no trackers, no VC money.

- It is not a road. It scrolls with the page, and `assets/features.js` only lights it as it comes up the screen:
  a pane at once, when the middle of its picture has come far enough (`data-lights`), and the heading and the
  last line a word at a time (`data-lights-by-word`); it puts them out again when the page is scrolled back.
  What a no-break space joins counts as one word (French "100 %"), so it is lit, and wraps, as one.
  Where everything stands is worked out when the page changes shape or language, not while it scrolls. Without
  scripts, or for a visitor who asked for less motion, everything is lit and nothing moves.
- A pane is made of what the bar is made of on a dark ground: the bar's tone, its corner and its lit rim.
  Nothing is laid over a pane for effect. The only colour in one is its picture's, and the only gradient type
  is the first cipher's name, which answers the finale's numerals.
- On a wide screen the first and the last pane take the whole width, with their facts side by side, and the two
  between them stand as a pair (both show sealed text). On a phone the four stand one under the other.
  Synchronization has five facts: three to a row, so that none stands alone.
- No fact is said twice. The facts were once four to a pane for symmetry's sake and repeated each other
  (encryption three times, the backups' numbers twice); when a fact is added, check the other panes for it.
- The pictures (`.art`) are drawn by the styles, move only while their pane is lit, and are for the eye alone:
  whatever one shows is also said in the pane's words.
  - Synchronization: unimo's icon in the light it has on the first screen, with the five systems going round
    it. A mark's course is two swings at once, side to side and near to far, a quarter of a round apart, which
    makes the oval; near, it passes in front of the icon, and far, behind it. A change goes round: each mark
    lights in turn.
  - Backups: three slips with the same sealed text, which is the memo as the page's markup has it sealed: one
    for each place it is kept in, each with a light of its own colour. A write lands on each in turn. The pane
    says "three locations around Europe" and nothing about who runs them.
  - Security: the ciphers by name, the first from edge to edge. They come out of noise as the pane lights
    (`data-decodes`, in `features.js`).
  - Privacy: unimo's own mark, set as the desktop app sets it on its first screen (`UnimoColorIcon` in
    `unimo-ui-lib`, 90vh tall there, with a pane of frosted glass over half of it). Here the glass lies across:
    the upper half of the mark stands clear in the picture, the lower half is behind the glass, and the pane's
    text is written on the glass (`.feature-glass`, the one pane whose text has a box of its own). The mark is
    the page's `.rings`, still (the owner: "dont rotate that logo"), with its middle on the glass's edge. The
    picture is half as tall as the pane is wide, up to 21rem, so on a phone the mark is nearly as wide as the
    pane. The glass lets most light through at its edge, behind the headline, and less behind the small text.
    The mark's wheel here has the logo's three darkest colours set lighter, each in its own hue (`#330f1f` →
    `#7a2445`, `#002414` → `#1f7a57`, `#142847` → `#2f5fae`): two of them fall in the upper right, where the
    logo's own made the rings fade out on the dark ground (the owner asked for them brighter).
    The four facts go from the nearest out: your devices, our servers, the web, the law. The claim, "Where big
    tech can’t follow you.", names what the pane is against. It replaced "Private from the web. And from us.":
    the owner does not want a line that has people wary of unimo itself.
- What the panes claim, and where it comes from. In the code: what is synced (the apps' collections: memos,
  clipboard, notifications, web history, the agent's history, recent apps, settings, and the phone's contacts);
  the files of the unimo folder, as far as the desk's caption says (above), and here without a word on how
  they are sealed, which Backups and Security say of everything;
  the clipboard off until it is switched on and the notifications' own switch (on by default in the Android
  app); the five systems, each with a download; AES-256-GCM for content, ML-KEM-1024 for key exchange and
  ML-DSA-87 for signatures, with every change signed (`ts-sdk/README.md`); that even the names of a user's
  devices are encrypted (`gateway/src/users/types.ts`); the account key in the phone's secure hardware on
  Android, no password, a recovery key shown once, a one-time code and a yes for every new device, a wipe on
  removal; three storage targets that every write is copied to (`S3_*_A`, `_B`, `_C` in the gateway); searches
  and questions passed on without the asker's account or address; and no analytics in the apps (the Android app
  reports crashes in debug builds only). The operator's word, which the repositories cannot show: that the
  three targets are three locations around Europe, that all of it is hosted in the EU and out of reach of the US
  CLOUD Act
  (which goes by who controls a provider, not only by where its servers stand), that what the AI is asked is
  not kept, and that unimo takes no venture capital and is paid for by its users alone.
- Neither the panes nor the desk's captions say how much is kept or for how long (the clipboard's five items,
  the notifications' 24 hours, as the apps have them today): that will go by the plan a person pays for.
- The encryption has not had an independent audit (`ts-sdk/README.md` says so), and the panes do not claim one.
- "Sealed" and "We only ever hold ciphertext" are said of what is synced. Searches and questions pass through
  unimo's server in the clear, on their way out, and the privacy pane says so ("unimo asks … for you").
- Pictures in image search are the one thing that does not go through unimo's server: the apps load them from the
  search engine's own host (`img-src` in `desktop-app/src-tauri/tauri.conf.json`, `UnimoImageResult` in
  `android-app`), which therefore sees the device's address. The desk's Images caption and the privacy pane say
  so, in the same words. Neither names Brave: its terms allow "Powered by Brave" with its logo, or wording it
  approved in writing (`go-to-market.md`, 5.2).

## The credits

`#open-source`, the end of the page for now: "Everything is open source. Standing on the shoulders of giants."
The line under it names unimo's own licences, as the `LICENSE` files have them: GPLv3 for the Android app, MIT
for everything else. Then what unimo is built on, laid out as at the end of a film: what a thing is for on one
side of the middle, smaller and quieter, and whose it is on the other, each name a link to its project. KISS
Launcher, which the Android app is a fork of, comes first with a line to itself, a little larger than the rest:
top billing, not a title. The page ends on the thanks.

- Every name is in the apps' own list of what they are built from: KISS (`android-app` is a fork of it),
  Tauri, SolidJS, libqalculate and QuickJS (`desktop-app/package.json`), fend (`android-app`), noble and Bouncy
  Castle (the two SDKs). When one of these is replaced, replace it here. The owner took three rows out (QR
  codes: ZXing; Server: Bun, Hono, Valkey; Build and tests: Vite, Playwright, Vitest); the thanks at the end
  stands for those.
- The names are not underlined at rest, as credits are not; a link shows under the pointer or the keyboard's
  focus, and the room round a name is the link's too, for a thumb.
- The foot of the page links "Source code" to the forge's `thinking.tools` organisation, as the old page's
  "Read the code" did. Whether every repository there can be read by anyone is the owner's to confirm.

## Questions

`#faq`, after the credits and still on the night: "Fair questions.", six of them, each with its answer in full
under it. Nothing opens or closes: six short answers are quicker to read than to click through. They stand in
twos where there is room. Under them a line and the apps' primary button (`.button`, the opening's button
without its system marks), which writes a mail to `peter@unimo.app`, the address the server sends its welcome
mail from (`gateway/src/users/email.ts`).

- The six: the cost, the devices, the home screen, who can read a memo, a lost phone, and unimo shutting down.
  Three are the old page's questions in the old page's words, translations included (`faq.q.1`, `faq.q.5` and
  `faq.q.10` in `i18n/`); the answers to the others say what the page already says elsewhere.
- What they must not say. No prices and no quotas: those stand in the Pricing part, in one place (until 2
  December 2026 the owner wanted no amounts on the page at all). No iPhone promise in the answers: "There is
  no iPhone app yet." (The owner has since put "App Store: coming soon" into the part where unimo is installed.) The memo question is asked as "Who can read my memos?" and answered "Only you", not "Can you read
  them?": the owner wants no line that has people wary of unimo itself.

## The day

After the questions the page comes back to white as it went to black: `.dawn` is the night's last stretch,
empty, and while it is scrolled through a white sheet comes over the whole screen (`--day`, which `finale.js`
sets beside `--night`). The top bar goes out with the first half and comes back light with the second (`is-day`
on the page, and no longer `is-night`). What follows the night stands on white whatever the visitor's theme
(`color-scheme: light`), as the night stands on black.

Then what it costs (below, "Pricing"), the part where unimo is installed ("Install"), and after it the last part: "Built by
thinking.tools in the ♥ of Europe." in the page's largest words. The maker's name
is not set but drawn: the lettering of thinking.tools' logo (`thinking/web/src/assets/images/logo1.svg`, the
site's `logo1-….svg`) without the six strokes that stand left and right of it there, as the owner asked ("keep
just text"). It is the page's `#thinking-tools` symbol, sized so that its small letters are as tall as the
heading's, a link to the maker, and it reads "thinking.tools" to software that reads aloud. The heart is a
letter in the logo's red (U+2665 with the text selector after it, so that no system swaps in its
own picture) that beats where motion is welcome. A reader's software is told the word the heart stands for,
in each language (`aria-label` in `made.h`).

Behind the words, Prague Castle drawn in characters, in soft grey:

- `tools/castle.mjs` draws a photograph in characters: the darker a spot, the denser its character, and the
  sky left empty. It wrote the two drawings in `assets/`: `castle-wide.txt` (200 columns, the photograph from
  0.06 to 0.94 of its width) and `castle-narrow.txt` (92 columns, from 0.17 to 0.60, the cathedral in the
  middle), both from 0.05 to 0.64 of its height. The file's head has the command. It needs `sips`, so a Mac.
- `assets/castle.js` fetches the one the screen has room for, when the part comes within a screen and a half,
  and puts it into the page as text. Without scripts there is no drawing.
- The styles size the characters so that the drawing's columns fill the width (`--cols`), and keep the room
  its lines will take (`--rows`) from the start. Both numbers are in `unimo.css` for each drawing, and the
  width at which one gives way to the other (45rem) is in `castle.js` too: a drawing made again with other
  measures wants all three changed.
- The photograph is the one the owner named, a stock picture of the castle from across the Vltava (its file
  name says Fotolia). It is not in this repository. Whether a drawing made from it may be published is the
  owner's to settle; any other photograph of the same view can be drawn with the same command.

## Pricing

`#pricing`, the first part of the day: "What it costs.", four plans, what every plan has, and the small print.
The menu and the foot lead here.

- **Nothing is bought on the page.** A plan is chosen in the app (the desktop app's Account window, which has
  the gateway open Stripe's checkout, and Stripe's portal for changing or stopping), so the plans have no
  buttons, and the part where unimo is installed comes next.
- **The numbers** are the owner's decisions of 3 December 2026: four plans, paid by the month and no other
  way. Free is for trying unimo, in the owner's words "a one time used 50 searches and 50 ai requests ...
  to try/test": its searches and answers are given once and no daily ones follow, and it applies to accounts
  that already exist too. The prices and Power-user's 1,000 searches were proposed in review that day for
  margin (it had 2,000, and lost money on a subscriber who used it all), which the owner took, then lowered
  Core from EUR 6.99 to 5.99 and Tinkerer from 13.99 to 12.99. The owner first called the plan "Boujee" and
  renamed it "Power-user" the same day. Files are for paying accounts only, in the owner's words "I want to offer that file sharing feature only to paying
  people"; Free keeps its 500 MB for what it syncs.

  | | Free | Core | Tinkerer | Power-user |
  |---|---|---|---|---|
  | Price, VAT included | EUR 0 | EUR 5.99 a month | EUR 12.99 a month | EUR 34.99 a month |
  | Under the price | To try it | about 20 cents a day | about 43 cents a day | about EUR 1.15 a day |
  | Web searches | 50 in total | 300 a month | 1,000 a month | 1,000 a month |
  | AI answers | 50 in total | 300 a month | 1,000 a month | 2,000 a month |
  | Space | 500 MB | 20 GB | 200 GB | 1 TB |
  | Files (the unimo folder) | no | yes | yes | yes |
  | Clipboard items kept | the last 5 | the last 20 | the last 50 | the last 100 |
  | Support | community | community | dedicated | dedicated |
  | A free seat | needed, and limited | not needed: "Available now" | not needed | not needed |
  | Badge | | | "Recommended" | |

- **Prices are shown with VAT in them.** The owner asked which is better; both the law and the research say
  the same. EU law defines a consumer's selling price as the final price "including VAT and all other taxes"
  (Directive 98/6/EC, article 2). Baymard's checkout research puts extra costs that appear late (shipping,
  tax, fees) first among the reasons people abandon a purchase, and advises showing the full cost up front
  (`https://baymard.com/blog/cart-abandonment-rate`, read 3 December 2026). So the page shows one price, the
  one that is paid, and says "Prices include VAT." The prices end in .99 with the VAT in them; what unimo
  keeps differs by country (VAT is 17% to 27% in the EU).
- **A paid plan also says what it costs a day**, the owner's choice of 3 December 2026 over naming a coffee
  or a fast-food menu (brands, prices that differ by country, a joke where the renewal belongs). A small
  amount shown per day makes people weigh it against small daily spending, and they accept it more readily
  (Gourville, "Pennies-a-Day", Journal of Consumer Research 1998); in a field experiment "$5 a day" drew
  about four times the sign-ups of "$150 a month" (Hershfield, Shu and Benartzi, a savings programme, not
  software); naming the small expense adds little once the price is per day (Gourville, Marketing Letters
  1999). The effect turns round for large amounts, which these are not. The monthly price stays the large
  figure, so the daily one never hides what is paid. It is the monthly price × 12 ÷ 365, rounded, and has
  to be worked out again whenever a price changes (`price.*.day`).
- **What has to be so before this is published.** On 2 December 2026 only the Free column was what a visitor
  would get. Each of these has to be so first:
  - **Stripe** sells Core, Tinkerer and Power-user by the month at the prices above, VAT included, under
    those names, each with its picture (`tools/plan.html` draws three: Power-user has none yet). It had test prices only
    on 2 December: the gateway's public list (`https://api.unimo.app/api/billing/plans`) named one
    plan, "test_lite", at EUR 2.00 a month. Its portal lets a customer switch between the three paid plans, and
    ends a cancelled plan at the end of the paid period: the gateway opens the portal as Stripe is set up,
    and follows what Stripe reports.
  - **The gateway** that is deployed holds accounts to the table (`gateway/src/quota/gate.ts`, `LIMITS`).
    On 2 December its working tree was changed to that day's table, with no plans by the week, and none of it
    was released: the gateway that ran still gave Free 200 searches, then 5 a day, and 1 GB. It has no
    Power-user plan.
  - **The clipboard is as long as the plan says.** Both apps keep five items whatever the plan
    (`desktop-app/src/clipboard.ts` and Android's `UnimoClipboardRecords`, `MAX_CLIPS`).
  - **Files are only for paying accounts.** The apps turn the unimo folder on only under a paid plan. The
    gateway cannot do it for them: it sees sealed files under opaque ids and cannot tell a file from a memo,
    so on Free the 500 MB is the only limit an app that was changed would meet. What happens to the files of
    an account whose plan ends is not decided.
  - **Support is what the page calls it.** "Community support" and "Dedicated support" are the owner's
    words ("community support to free and core and dedicated support for tinkerer"). The page says neither
    where the community is nor what a Tinkerer or Power-user account can count on; the small print should,
    once the owner has said.
  - **The apps downloaded here do what this part says.** The desktop release linked then (v0.0.21) had no
    plan in its Account window and no offer of the browser. The Android app has no screen to choose a plan
    on, and says nothing when a search is refused for a spent allowance or a missing seat.
  - **The free plan has one name.** The app shows it as "Lite" (`gateway/src/payments/service.ts`).
  - **The number of free seats** stands on the page with its sum (`unimo/go-to-market.md`, 2.7). The page
    says only that they are limited.
- **Where the sentences come from.** "In every plan" makes claims the page already makes (the Features part,
  the desk, the FAQ, the open-source part), shortened, and two of its own. One is that devices are not
  limited, which is so because the gateway caps none. The other is the whole list of what is synced, which the
  owner asked for: it is the apps' collections under the names a visitor knows (`contacts`, `notes`,
  `clipboard`, `notifications`, `web_history`, `picks` for the search index, `ai_collection`, `agent_facts`
  for what the AI was allowed to keep, `settings`); the device list and the apps' icons are synced too and
  are not named. Files (`drive`) are not in it, for Free has none: the small print says they come with the
  paid plans, and each paid plan's space says "files included". "Open" says what the FAQ and the open-source
  part say: the code is public and anyone can run the server. "Encrypted" and "Only your devices can read
  it" are said of what is synced, as in Features: searches and questions pass through unimo's server in the
  clear. Under a paid plan's price, after what it costs a day: it renews until it is stopped, because it is a Stripe subscription (`gateway/src/payments/service.ts`, the
  checkout's `mode: 'subscription'`). Of the small print:
  - a plan that is stopped runs to the end of the paid period (Stripe's portal; the gateway keeps
    `cancelAtPeriodEnd`);
  - a plan that has ended leaves a Free account whose use so far counts, because the gateway counts every
    request into a total that never ends and Free's limits are on that total (`gate.ts`, `quota/index.ts`):
    whoever has paid for a month will as a rule have no free searches or answers left;
    the account is in the line for a free seat again, by the day it signed up (`users/seats.ts`);
  - nothing carries over in a paid plan because the gateway counts each billing period anew (`gate.ts`);
  - one question can use several AI answers because the gateway counts each request to the model
    (`llm/handler.ts`), and the agent makes one to plan and one for each thing it reads
    (`tainted-love/src/core/planner.ts`, `reader.ts`);
  - the same search in the browser is what the desktop app offers when the web searches are spent
    (`desktop-app/src/plan.ts`, `spentRows`);
  - space counts every stored version of everything synced, and a version that has been replaced is kept
    for 30 days (`quota/index.ts`, `storage/consts.ts`); an upload that does not fit is refused and nothing
    is deleted (`gate.ts`, `storageRoom`), and the desktop app says that such changes stay on the device;
  - an account without a seat gets no web search, no AI and no second device, and a paying account never
    waits (`gate.ts`, `WAITING`; the gateway's `SEAT_REQUIRED`).
- **The words.** They sell by saying what a person gets, never by what they lack, which is the owner's wish
  ("sell a little bit better"): a paid plan is "Available now", not "No waiting for a seat"; a plan has no
  line for what it has none of; Free is "To try it". Expert answers are not on the page at all, at the
  owner's word ("remove the expert answers row in all"): the gateway still counts 150 a month for Tinkerer
  (`gate.ts`), and no app asks for one. The app's own names are kept: Web searches, AI answers, Space
  (`plan.ts`).
  The plans' names stay as they are in every language, and so does "Account", which is what the app's screen
  is called. A price is text in the language files, written as that language writes money and numbers
  (`5,99 €`, `1.000`, `1 Go`). A language whose word for a seat is also its word for room calls the space
  something else (Czech "úložiště", Polish "przestrzeń"). A free seat is one that costs nothing, not one that
  is empty, and each language says so (Czech "bezplatné místo", German "Gratis-Platz", Polish "darmowe
  miejsce"): "volné místo" and "wolne miejsce" are also what a full disk lacks.
- **The look.** Four plans side by side from 64rem, two and two from 48rem, one under another on a phone;
  the plans, "In every plan" and the small print share one width (`--wide`, 76rem). Each plan is a sheet of
  the bar's glass with the same mark on it, for every plan has the whole product. The plan we recommend,
  Tinkerer, has a line round its sheet and a badge at the end of the mark's row (`.plan-pick`), which takes
  no row of its own; a reader hears "Recommended" before the plan's name. "In every plan" has six facts in
  at most three columns, so they fill their rows. Behind a plan lies the opening's aura, as wide and as
  bright as what the plan brings in from the web and AI (`--reach`, `--light`): the idea of the plans'
  pictures in Stripe (`tools/plan.html`). A plan's parts lie in rows the plans beside it share (`subgrid`),
  so a line of one stands level with the same line of the next, and they read across as a table; a browser
  without subgrid shows plans whose lines do not line up. A price is its figure with what it is for under
  it: beside it, the longer price broke onto a second line in the narrow columns and the shorter one did
  not. "In every plan" is the Features' own list of facts (`.facts`). A plan's aura waits for the late
  sheet, which places it (see "What loads when"). No line of a plan is dimmed: the grey that once set "No
  expert answers" apart was too faint to read.

## Install

`#install`, the second part of the day, after the prices: "Install unimo.", a line that says the seats are
limited while it is a beta, a box to tick, and behind the box two parts, one for a computer and one for a phone.
This is the only place on the page a download is linked from, and the opening's button leads here.

- A visitor first ticks that they know it is a beta and use it at their own risk. That is a checkbox
  (`.install-check`, not drawn) whose label is the sheet under the note, and the styles open the two parts on
  the tick (`:checked ~`), so it works without scripts. Closed, the parts are not seen and no key reaches
  them. The tick is not remembered: a new visit asks again, and so does a phone that was sent here by a code.
- Every link is a file itself, never a page of releases. Which files, `tools/release.mjs` writes into the
  page. The desktop app's are those of the release that the mirror's manifest names as the newest
  (`https://signed-release.unimo.app/latest.json`, the one the desktop app updates itself from; the project's
  `signed-release`): the mirror names a release only once its signatures have been checked. The files
  themselves are that version's on the forge, all five of them. The mirror has only what an installed app
  updates itself with (no disk image, no `.deb`, no `.rpm`) and keeps the last five releases, so a link to it
  would die with the sixth; the forge keeps them all. The Android app's file is the newest release's on the
  forge. A link is marked with the file it leads to (`data-file`). Run the tool before publishing;
  `node tools/check-install.mjs` then holds the links to each other.
- Once the box is ticked, `assets/install.js` asks the mirror for its manifest and points the desktop links
  at the newest release, so a page published before a release still hands out that release. Nothing is asked
  for before the tick. Of a manifest only the version is used, and only one that is a version
  (`assets/release.js`). The mirror has to allow the page to read the manifest: `header /latest.json
  Access-Control-Allow-Origin "*"` in `signed-release/etc/Caddyfile`. Until that is deployed the question
  fails, the console says so, and the links stay as the tool wrote them. The Android link is the tool's
  alone: the mirror keeps no Android releases.
- **A computer.** The script in the head names the visitor's system (`data-os`). Where it has, that system's
  file is the one button ("Download for Mac"), beside it stands what kind of file that is, and the other
  files wait in a menu under "Other downloads": for a visitor on Linux the `.deb` and the `.rpm`, and for
  everyone the other systems. Where no system is named (a phone, or no scripts) there is no button, and the
  list of all five files stands open in the part. It is one list: a `popover` that the styles lay out in the
  page where no system is named, as the page's own menu is on a wide screen. The menu hangs from its button
  by CSS anchor positioning, and follows it; a browser without that shows it in the middle of the screen.
- **A phone.** unimo for Android is installed with Obtainium, and the part says in a few words what that is:
  a free, open-source app that gets apps from their makers and keeps them up to date. Then two steps. On a
  computer each step is a QR code to scan with the phone, and under each code stands the address it leads
  to, so a visitor sees where a code goes before pointing a camera at it. On an Android phone there are no
  codes, and each step is a row to press.
  - The first step leads to Obtainium's own site.
  - The second hands Obtainium unimo: `obtainium://app/` and, encoded, the app as Obtainium keeps one: its id
    (the Android app's `applicationId`), the forge's address, and `overrideSource`, which names the kind of
    source. Obtainium does not know a Forgejo of our own by its address, and `obtainium://add/` with the bare
    address leaves the visitor to pick the source by hand. The fields are read off Obtainium's own source
    (`App.fromJson`, which also wants `additionalSettings`; the Forgejo source is the class `Codeberg`).
    Obtainium shows what it is about to add and asks first. It has not been tried on a phone: try it before
    publishing.
  - Not every camera opens an address that begins `obtainium://`, so the second code leads to this part of
    this page instead (`https://unimo.app/#install`, by the page's own address, its `canonical`). There the
    phone, known as an Android phone by the script in the head, has the step as a link to press. It ticks the
    box first, like anyone: nothing is done for a visitor who arrives by a code. (The page does not open
    Obtainium by itself on arrival. Where Obtainium is missing, or in a browser that is a plain web view, an
    address nothing can open may replace the page with an error.)
  - Without scripts a phone is not known to be one: it is shown the codes, and has the first step's link and
    the APK.
  - Under the steps is the APK itself, for a phone without Obtainium.
- The codes are drawn into the page by `tools/qr.mjs`, each from the address in its `data-qr`: change the
  address, run the tool. The check draws them again and compares, and holds the second code to the page's
  `canonical`. Their look is the page's: rings for the three corner marks, round-cornered squares for the
  rest. Both were read back by a decoder (the browser's `BarcodeDetector`) at 80 to 333 pixels across.
- Last in the phone's part are the stores unimo is not in: Google Play, F-Droid and the App Store, dimmed,
  after the words "Coming soon"; under a pointer a name says it too, in place of itself (`data-soon`, drawn
  by the styles and marked as not to be read out, so a reader hears the words once). They are names in the
  page's own lettering and not the stores' badges, which Apple and Google allow only for an app that is in
  the store.
- The box and the two parts are sheets of the bar's glass (`.glass` in the page's own styles, which the bar's
  frame is made of too). Behind them lies the opening's aura (`.aura`), at half strength until the tick, when
  it also moves down behind the parts as they open. The part lies over the one after it (`.made` has the
  lower `z-index`), so the light runs out over that part's empty head instead of ending on a line.
- With room for it (52rem), a part is laid out across: a computer's words to the left and its button to the
  right, a phone's words to the left and its steps to the right. On an Android phone the phone's part is the
  first of the two.

## The foot

`<footer class="foot">`, on the same white: the company as thinking.tools names itself on its own site (name,
address, company and VAT numbers), and four short lists: where to go on this page and to the code and the
status page; the policies; where to write; where to follow. Every address is one thinking.tools publishes in
its own footer (`thinking/web/index.html`), and the policies are its policies, published with this site
(below, "The policies"): unimo has none of its own yet.

- "This page set no cookies and loaded nothing from anyone but us." is the old page's line and is true of this
  one: it sets no cookies, and every file it loads is its own.
- The last line carries the credit Ubuntu's wallpaper asks for (CC BY-SA 4.0), which the desk shows to
  Firefox on Ubuntu.
- The foot links only to parts that exist.

## Publishing

The files run as they are (above, "Look at it"). What a server has to serve is built from them into `dist/`,
which is not kept in git:

```bash
bun install      # once: the tools' two dependencies (esbuild makes the files small)
bun run build    # which builds the policies' page, then runs: node tools/dist.mjs
```

Before a build that is to be published, point the downloads at the newest releases: `node tools/release.mjs`
(above, "Install").

The build (`tools/dist.mjs`) starts at the page and follows the names: every file the page names is published,
and every file those name. A file nothing leads to, like those of the page before the rebuild, stays behind.
On the way:

- **Each file is made small.** Scripts and styles by esbuild, the language files by writing them without their
  spaces, the page by taking out its comments and making its own styles and script small. The whitespace
  between the page's tags stays: the memo's key and what the bars hold are drawn with it (`white-space: pre`),
  and compressed it is about one part in fifty of the page.
- **A file under `assets/` is published under a name that carries a hash of what is in it**
  (`assets/bar.3d1cc0b0.js`), and every mention of it is rewritten to that name: in the page, in the scripts
  that import each other, in the share picture's address. The names a file mentions are part of what is in it,
  so a change to `road.js` also renames the five scripts that import it, and the page's preloads follow.
- **The languages' folder carries the hash itself**, over all its files (`assets/lang.c8c567f0/cs.json`): the
  page puts a language file's address together while it runs, from the folder's name and the language's code.
- **What stands at the site's root keeps its name**: the page, the icons and the manifest, which browsers ask
  for by those names.

The build finds a name by how it is written: in quotes or in a sheet's `url(…)`, beginning beside the file
that names it (`./assets/…` in the page, `./road.js` in a script). Every name on the site is written so, and
none from the site's root (`/assets/…`): the site then runs from a folder as well as from the root of a
domain, and GitHub's pages serve it from the folder `/web.unimo/`. Only the share picture's address is whole
(`https://unimo.app/assets/og.jpg`), because the services that fetch it want it so. A name that ends at a
folder's slash, as the languages' does, takes the whole folder. The build fails, and leaves `dist/` as it was:

- if a named file is not there;
- if files that carry a hash name each other in a circle;
- if esbuild warns about a script or a sheet (it says where);
- if what would be published still names a file in a way the build did not read: two addresses in one
  `srcset`, a name without quotes, one with nothing in front (`url(apps/x.png)`), one with `?…` or `#…` behind,
  one put together from parts while the page runs. Such a name works unbuilt and would lead nowhere built, so
  it is refused rather than published. So is a name from the site's root (`/assets/x.png`, `/favicon.ico`, a
  link to `/` or `/#install`), which leads nowhere once the site is served from a folder.

To look at what was built: `python3 tools/serve.py 5175 dist`. The build moves and restyles nothing: compared
in a browser, element by element along the whole page, the built page stood and was styled as the unbuilt one,
at a laptop's size and a phone's.

Why not a bundler: Vite, which the apps are built with, was tried on this page. It wrote the preloaded scripts
into the page itself, shipped the late stylesheet unminified and once more as one the first paint waits for,
and left out the files the page names in ways it does not read (the castle's drawings, the share picture). A
bundler re-cuts the scripts, and this page's order of loading is placed by hand ("What loads when"). So the
files stay one to one, and esbuild only makes them small.

`dist/` then goes to the server, into the folder Caddy serves:

```bash
rsync -az dist/assets/ user@host:/srv/unimo.app/assets/
rsync -az --delete-after dist/ user@host:/srv/unimo.app/
```

Two steps, in this order. The first puts the new files beside the old ones, and nothing names them yet. The
second replaces the page, which from then on names the new files, and takes away the old ones last. In one
step rsync sends the page first, and for a moment the page would name files that have not arrived.

And Caddy serves that folder as it is:

```
unimo.app {
	root * /srv/unimo.app
	encode zstd gzip
	file_server

	@named path /assets/*
	@rest not path /assets/*
	header @named Cache-Control "public, max-age=31536000, immutable" {
		match status 2xx
	}
	header @rest Cache-Control "no-cache"
}

www.unimo.app {
	redir https://unimo.app{uri} permanent
}
```

- No `try_files … /index.html`: this is one page, and an address that names no file must be answered "not
  found", not with the page.
- A file under `/assets/` never changes: what changes is published under another name. So a browser may keep
  it for good and never ask again, and a returning visitor fetches only what is new.
- `match status 2xx`: only a file that was found is kept for good. Without it, "not found" under `/assets/`
  would carry the same header, and a browser could go on believing for a year that a file is missing: one that
  comes back under its old name when a change is undone.
- The page and the icons keep their names, so for them it is `no-cache`. That does not mean "keep no copy": the
  browser keeps one and asks each time whether it is still current, which is answered in a few bytes. The page
  is what names all the rest, so a new page is what brings a visitor the new files.
- Someone reading the page while a new one goes up may ask for a file that has just gone: a picture further
  down, another language. They get it after a reload.
- Caddy gets and renews the certificate itself once the name points at the server. Where Caddy runs in
  Docker, the folder is one more volume of its service (`/srv/unimo.app:/srv/unimo.app:ro`).
- This configuration has not been run: there was no Caddy on the machine it was written on. `caddy validate`
  says whether it reads.

### The policies

The privacy policy, the terms and the cookie policy are thinking.tools', written in a repository of their own
(`policies.web.thinking.tools` on the forge) and held here as the git submodule `policies/`, at the commit this
site publishes. After a clone, fetch it once: `git submodule update --init`.

`bun run build` first runs the submodule's own build (`policies/build.mjs`, which needs bun), which writes the
three policies as one page, `policies/index.html`. The text and the page's layout are the submodule's; the
colours and the type are unimo's: the build is handed `tools/policies.css`, which holds this page's colours
under the names the policies' sheet reads, and sets the headings as this page sets its own.
`tools/dist.mjs` then publishes that page, which the foot
links to, and `terms/index.html` and `privacy/index.html`: the apps open `unimo.app/terms` and
`unimo.app/privacy` where an account is made, and each of the two sends its reader on to that policy in the one
page. A build without the submodule fails: a site without its terms is not published.

A change to the policies reaches the site in two steps: it is pushed in its own repository, and then the
submodule here is moved to it (`git submodule update --remote policies`), committed and pushed like any other
change.

### On GitHub

`.github/workflows/site.yml` builds the site on every push to `dev` and to `main`: it checks out the site with
its submodule (over https, which the forge serves without a login), installs the tools by the lockfile, runs
`tools/check-i18n.mjs` and `tools/check-install.mjs`, and builds.

- **`dev` is the preview.** What it builds is deployed to GitHub Pages, at
  <https://thinking-tools.github.io/web.unimo/>, and nothing else is served there.
- **`main` is the public release**, which another script makes. Its build is kept with the workflow's run, as
  the artifact `dist`.

Two things are set in the repository for this, once, under Settings:

- Pages, "Build and deployment", Source: **GitHub Actions**. Until then Pages serves a branch's files as they
  are, unbuilt.
- Environments, `github-pages`, "Deployment branches and tags": allow `dev`, and take `main` out. Otherwise
  GitHub lets only the default branch deploy there, and the preview's job is refused.

The page's `canonical`, the share picture's address and the second code of the install part all say
`https://unimo.app/`. On the preview they point at the public site, not at the preview.

## Colours and icons

The colours are the apps' own tokens (`unimo-ui-lib`, `tokens.css`), written with `light-dark()`: light or dark
follows the visitor's system. The only other colours are the nine stops of the logo's gradient, which also make
the wallpaper on the laptop's screen where the page has no picture for the visitor's system, and the greys of
the drawn keys over the desk's caption about copying.
The favicon files are the logo (`desktop-app/public/o-logo.png`) on white: a disc for browser tabs, a square for
home screens.

The logo on the page is drawn by the styles: four rings (a mask of four circles) cut out of the gradient. It is
drawn two ways, as the logo file has it (`.mark`, in the top bar) and as the apps draw it small (`.rings`, in the
bar, the tray, the laptop's message and the request to join).

The Mac's wallpapers are macOS's own default, cut to the screen's shape. On a Mac:

```bash
sips -c 3760 6016 "/System/Library/ExtensionKit/Extensions/NeptuneOneWallpaper.appex/Contents/Resources/TahoeLight.heic" --out crop.heic
sips -z 800 1280 crop.heic -s format png --out crop.png
sips -s format avif -s formatOptions 55 crop.png --out assets/wallpapers/mac-light.avif
```

and the same with `TahoeDark.heic` for `mac-dark.avif`.

The app icons are each app's own, as that Mac shows it, at 128 pixels. `tools/app-icons.swift` writes them:

```bash
swiftc -O tools/app-icons.swift -o /tmp/app-icons && /tmp/app-icons assets/apps
```

They are PNG and not AVIF like the other pictures: an icon is a shape on nothing, and not every browser reads the
transparency of an AVIF that macOS has written. One that does not draws the icon on black.

The other wallpapers were cut the same way (the middle of the picture, 16 by 10) from:

- Windows 11's "Bloom", light and dark: the two "Windows 11 Bloom Screensaver" pictures Microsoft offers for
  download on its Windows 11 launch page (<https://news.microsoft.com/windows11-general-availability/>).
- Ubuntu 26.10's default, light and dark: `warty-final-ubuntu.png` and `ubuntu-wallpaper-d.png` from Ubuntu's own
  package `ubuntu-wallpapers_26.10.1_all.deb` (<http://archive.ubuntu.com/ubuntu/pool/main/u/ubuntu-wallpapers/>).

When a system gets a new default, replace its two files.

The faces in `assets/people/` are cut from pictures the owner of this site supplied. `mom` is from a still of a
film or television production: whose it is, and whether the page may show it, is open as well. `miska` and
`mert` are photographs of people the owner knows, shown under their first names: the page needs their say-so.

The five pictures in `assets/found/` are plates from A. H. Layard's books on Nineveh (1849 to 1853), taken from
Wikimedia Commons, where each is marked as in the public domain. They need no credit. Cut to the tiles' shapes:
`hall` and `palaces` are "Artist’s impression of a hall in an Assyrian palace" and "Artist’s impression of
Assyrian palaces" (The Monuments of Nineveh, 1853); `bowl` is "Layard Nimrud Phoenician metal bowl - Plate 67";
`relief` is "Plate 6 fish god (A second series of the monuments of Nineveh)"; `windows` is "Stylised Phoenician
windows from a relief in Nineveh".

The fingerprint under "No password." follows Lucide's (<https://lucide.dev>, ISC licence, which asks that its
notice travel with copies), stroked with four of the logo's colours. Its paths were written out from memory:
compare them with the original before the page is published. The video's mark that travels with the sealed memo is YouTube's, which is Google's trade
mark: the memo links to a video there, and whether the page may show the mark is open like the rest.

The icons in `assets/sites/` are the three sites' own, as each serves them: Wikipedia's
(`en.wikipedia.org/static/apple-touch/wikipedia.png`), Britannica's (`britannica.com/favicon.png`) and World
History Encyclopedia's (`worldhistory.org/apple-touch-icon.png`). They are those sites' marks, shown beside
their own pages in a list of search results; whether the page may show them is open like the rest.

None of the other pictures is unimo's. The Mac's wallpaper and the app icons belong to Apple (the icons of other
apps to their makers) and Bloom to Microsoft: whether the page may show them is a question that is still open.
Ubuntu's is Canonical's, under CC BY-SA 4.0, which allows it on two conditions: the page has to credit it
("Ubuntu wallpaper © Canonical Ltd, CC BY-SA 4.0", with a link to the licence), which it does not do yet, and the
two cut files in `assets/wallpapers/` stay under that same licence.

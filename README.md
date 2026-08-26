# लेटरपैड — ब्लॉक कांग्रेस कमेटी आमेट

बोलकर हिन्दी **या अंग्रेज़ी** में पत्र लिखें, और एक टैप में लेटरहेड सहित A4 PDF बनाएँ।

Voice-dictated letters — **Hindi or English** — on the official letterhead of
**ज्ञानेन्द्रसिंह चुण्डावत**, अध्यक्ष ब्लॉक कांग्रेस कमेटी आमेट, जिला राजसमन्द (313332),
rendered to a shareable A4 PDF.

**→ https://veerpatta.github.io/gyansinghletterpad/**

Phone-first. No account, no server, no cost. Everything stays on the device.

---

## उपयोग कैसे करें (for Gyan Singh ji)

1. ऊपर वाला लिंक फ़ोन के **Chrome** में खोलें।
2. मेनू (⋮) → **“Add to Home screen”** दबाएँ। अब यह ऐप की तरह खुलेगा — बिना इंटरनेट के भी।
3. **लिखें** में नीचे 🎤 बटन दबाकर हिन्दी में बोलें। बोलते‑बोलते ये आदेश भी दे सकते हैं:

   | बोलिए | होगा |
   |---|---|
   | नई लाइन | उसी अनुच्छेद में अगली पंक्ति |
   | नया पैराग्राफ | एक खाली लाइन छोड़कर नया अनुच्छेद |
   | अगला बिंदु | ①②③ वाली सूची में अगला नाम |
   | अगला नंबर | 1- 2- वाली गिनती में अगली पंक्ति |
   | पूर्ण विराम | । |
   | अल्पविराम | , |
   | पिछला हटाओ | आख़िरी वाक्य मिट जाएगा |
   | बंद करो | माइक बंद |

   लिखते‑लिखते नीचे **जैसा छपेगा** में पूरा पत्र वैसा ही दिखता रहेगा जैसा छपेगा —
   कहीं कुछ बदलकर नहीं छपता।

4. **देखें** में पूरा पत्र लेटरहेड पर दिखेगा → **PDF** दबाकर फ़ाइल सहेजें, या **भेजें** दबाकर सीधे WhatsApp पर भेजें।

5. **पत्र** में ऊपर की पट्टी से नाम, विषय या क्रमांक से पुराना पत्र खोजें, महीने से
   छाँटें, और ज़रूरी पत्र पर **☆** दबाकर उसे हमेशा सबसे ऊपर रखें।

> अगर 🎤 बटन न दिखे (iPhone / Firefox), तो कीबोर्ड के अपने 🎤 बटन से बोलकर लिखें — वह हर जगह चलता है।

---

## ⚠️ बाकी काम: असली लेटरहेड की स्कैन

फ़ोटो (`assets/photo.jpg`) और कांग्रेस चिह्न (`assets/logo.png`) लग चुके हैं।
हेडर का बाक़ी हिस्सा अभी **CSS से बनी नक़ल** है — देखने में असली जैसा, पर हूबहू नहीं।
असली लेटरपैड लगाने के लिए:

1. एक **कोरे लेटरपैड** का सीधा, साफ़ स्कैन लें — टेढ़ा नहीं, परछाईं नहीं, कम से कम **1800px चौड़ा**।
2. ऊपर से लेकर **हरी लाइन के ठीक नीचे तक** काटें (क्रमांक/दिनांक वाली लाइन शामिल न करें — वह ऐप ख़ुद छापता है)।
3. या तो फ़ाइल को `assets/header.jpg` नाम से repo में डालें,
   **या** ऐप में ⚙️ **सेटिंग → हेडर चुनें** से फ़ोन से ही चुन लें (कोई कोड बदलने की ज़रूरत नहीं)।

अगर प्रिंटर के पास मूल डिज़ाइन (PDF / CDR / AI) हो तो वह सबसे अच्छा रहेगा।

**हस्ताक्षर:** ⚙️ सेटिंग → **हस्ताक्षर चुनें** से हस्ताक्षर की साफ़ फ़ोटो चुन लें —
वह “अध्यक्ष” के ऊपर छप जाएगी और पत्र सीधे भेजने लायक बनेगा। फ़ोटो सिर्फ़ इसी फ़ोन में
रहती है (IndexedDB), बैकअप JSON में नहीं जाती।

`assets/header.*` मिलते ही CSS वाला हेडर अपने‑आप बंद हो जाएगा और स्कैन लग जाएगा।
फ़ोटो या चिह्न बदलना हो तो `assets/photo.jpg` / `assets/logo.png` को बदल दें —
`.jpg` और `.png` दोनों चलते हैं।

---

## Two languages, deliberately separate

| | Where it lives | Changes how often |
|---|---|---|
| **App language** — buttons, tabs, messages | Settings → ऐप की भाषा | Set once |
| **Letter language** — the letter itself | segmented control at the top of लिखें | Per letter |

Merging them into a single switch would mean a Hindi speaker has to read an
English interface just to send one English letter. Keeping them apart means the
common real case — Hindi interface, occasional English letter to a Collector or
a bank — costs one tap and nothing else.

The **letter language** drives the letter's furniture (`Ref. No. :` vs
`क्रमांक :-`, `To,` vs `सेवा में,`, `Copy to` vs `सूचनार्थ प्रेषित`,
`President` vs `अध्यक्ष`), the paragraph style (English official correspondence
is block style — no first-line indent), the templates and snippet chips, the
address book, the correction dictionary, the spoken commands, the sentence
terminator the mic inserts (`.` vs `।`), and the speech recogniser locale
(`en-IN` / `hi-IN` — Indian English, which handles local names far better than
`en-US`).

The **masthead stays Hindi in both**, because the printed pad is Hindi.

## Built for someone who does not use computers

- **First-run tour** — three cards, starting with the language choice, then how
  to dictate and how to send. Never shown again.
- **Voice command help** — a `?` on the mic bar lists every spoken command in
  the letter's language. Users do not discover these otherwise.
- **Undo** — a visible ↶ button. Phones have no Ctrl+Z, and dictation does go
  wrong.
- **Live preview** — *जैसा छपेगा* under the editor shows the real sheet as it is
  typed, so the printed result is never a surprise. It warns when the letter will
  spill to a second page, or when auto-fit has had to shrink the type.
- **Duplicate a letter** — ⧉ in the history list. "Same as last time" is how
  these letters actually get written.
- **Find an old letter** — search by name, subject or क्रमांक (either set of
  digits, and `पीसीसी` finds `पी.सी.सी.`), filter by month, ☆ to pin.
- **Install prompt** — a one-tap *फ़ोन में लगाएँ* button when the browser
  offers it, instead of hunting through the ⋮ menu.
- Destructive actions confirm; every message is plain language, never an error
  code; advanced settings stay folded away in one sheet.

## Design notes

### Why the PDF is a raster, not embedded-font vector

jsPDF / pdfmake / PDFKit do **no OpenType shaping**. Hand them Devanagari and
conjuncts and matras (क्ष, र्म, ि) come out broken or reordered — the text is
silently wrong, which is worse than ugly. So the page is laid out in the
browser, where shaping is correct, and rasterised at ~288 dpi
(`html2canvas` → `jsPDF.addImage`). A one-page letter is ~320 KB.

The **प्रिंट** button is the vector escape hatch: `window.print()` with
`@page { size: A4; margin: 0 }` gives sharp, selectable, searchable Hindi
through the phone's own *Save as PDF*.

### What you type is what prints

Every newline in मुख्य भाग is a line break on the page; a blank line is a
paragraph break. `parseBlocks()` turns a paragraph into a list of lines and
`render.js` gives each one its own `<span class="ln">`. They are block-level, so
justification ends at the writer's break instead of stretching the line in front
of it, and `white-space: pre-wrap` keeps the spaces they typed in front of a
line. The traditional 10 mm first-line indent goes to **one** line per paragraph
— the first, or the second when the first is a salutation like `महोदय,`, which
opens flush left — and never to a line the writer indented themselves.

A line beginning `• ` or `- ` is a list item, as before. So is a line the writer
numbered by hand (`1-`, `२.`, `3)`), which keeps the number they typed rather
than being renumbered. Two guards stop prose being mangled: a separator is
required, so `2 लाख रुपये` and `25/8/26` are never touched, and a numbered line
only counts inside a **run of two or more**, so a lone `3. मार्च को बैठक …` stays
prose. The live preview in लिखें is the backstop — a misread is visible while it
is still being typed.

This was not always so: single newlines used to be joined with a space, which
turned a list of six names into one justified paragraph. Old letters are not
rewritten — the editor had been showing those breaks all along — but a returning
user gets one toast saying Enter now means Enter.

### Why the editor is textareas, not contenteditable

Plain `<textarea>` means **Gboard's mic button works**, so Hindi dictation
still works on iPhone and Firefox where the Web Speech API doesn't. It also
means the Hindi keyboard, selection and autocorrect all behave natively, and
that pagination is ours to control rather than the browser's.

### Auto-fit

`js/render.js` **binary-searches** the largest body size from 19px down to 13px
that still fits one sheet — "fits" is monotone along a descending list, so ~5
passes replace up to 13, which matters now that the layout runs behind the live
preview on every keystroke. It then feeds part of the leftover height back as
inter-block padding (capped) so a short letter breathes instead of leaving a
dead slab above the signature. Only if 13px still overflows does it paginate —
continuation pages get a slim text header and `पृष्ठ 2`, and the signature and
सूचनार्थ प्रेषित blocks always land on the last page. A page break lands on a
line the writer typed; the only place text is ever re-cut is a single typed line
taller than a whole sheet, which falls back to breaking at sentence ends.

The लिखें tab's live preview costs nothing extra: this layout pass already ran,
whichever tab is showing, so the preview is one more `mirror()` clone of the
finished pages.

Everything is built and measured inside `#capture`, an offscreen host that is
always laid out; the visible preview receives finished clones. Measuring inside
a hidden tab would return zero heights.

### Storage

`localStorage` holds the letters, settings, address book and correction
dictionary. Images (the header scan and the signature) go to **IndexedDB** — a
data-URL in localStorage would blow the 5 MB quota and take the letters down
with it. That also means the JSON backup carries the letters but **not** the
images; the settings sheet says so.

क्रमांक auto-increments per month (`01/8/26` → `02/8/26`) from the existing letters.

---

## Layout

```
index.html              single page, 3 tabs, no router
css/page.css            the A4 letter — screen preview, PDF capture and @media print
css/app.css             the phone UI
js/i18n.js              app-chrome strings (hi/en), applied via data-i18n
js/render.js            model → pages, auto-fit, pagination, letter labels
js/pdf.js               capture → jsPDF → download / Web Share
js/voice.js             SpeechRecognition + spoken commands
js/format.js            text tidy, digits, dates, blocks   (pure, no DOM)
js/store.js             localStorage + IndexedDB
js/templates.js         letter templates, snippets, seed dictionary
vendor/                 html2canvas 1.4.1, jsPDF 2.5.2 — committed, not CDN
fonts/                  Noto Sans Devanagari (variable 400–700), self-hosted
sw.js                   cache-first shell → works with no signal
```

No build step and no dependencies to install — GitHub Pages serves the repo root as-is.

## Local development

```bash
npx --yes serve -l 8123 .
```

The service worker is cache-first, so **unregister it** (DevTools → Application →
Service Workers) or bump `CACHE` in `sw.js` after editing CSS/JS, otherwise you
will keep seeing the previous version.

The three `404`s for `assets/header.jpg`, `assets/photo.png` and
`assets/logo.png` on first load are expected — those assets are optional and the
app probes for them.

## Deploying

Push to `main`, then **Settings → Pages → Deploy from a branch → `main` / `/ (root)`**.
`.nojekyll` is present so paths are served untouched. Bump `CACHE` in `sw.js`
whenever you ship a change, or returning users keep the cached build.

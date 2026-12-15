# SongForge

**English** · [简体中文](README.zh-CN.md) | Windows x64 · 0.2.0 preview · Simplified Chinese interface

**Turn a few lines of writing into a song you can play, sing and keep editing.**

Try a different chord in the chorus. You can see the new fingering in the TAB, hear it on playback and take it into your DAW as MIDI. If the change catches you out, loop those four bars at half speed. Mute the guide when you’re ready to sing.

SongForge is a desktop songwriting studio for guitarists. Write, arrange, practice and export offline without an account or API key. For a second take on the lyrics, you can opt into DeepSeek with your own key.

**[Windows preview](https://github.com/Ouillon-Works/SongForge/releases/tag/v0.2.0-preview) · [Listen to the demo](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/mountain-letter/mountain-letter.wav) · [Full guitar TAB](examples/mountain-letter/mountain-letter.pdf)**

![SongForge studio with the song library, editable lyrics, chords and picking pattern](docs/images/studio.png)

## Hear three ways to play

In *A Letter on the Mountain Wind*, the line “等到月光照亮湖心” (“when moonlight lights the heart of the lake”) appears twice. The first chorus goes from **Am** to **C**. The second uses **G7** instead. Follow the four bars below at **00:12**, then jump to **00:37** to hear how that one substitution changes the ending.

[![Bars 5–8 with chords, lyrics, guitar TAB, subdivisions and picking fingers](docs/images/chorus.png)](examples/mountain-letter/mountain-letter.pdf)

| Song | Guitar part | Listen | TAB | Make it yours |
| --- | --- | --- | --- | --- |
| **A Letter on the Mountain Wind** | Arpeggios · 78 BPM | [WAV · 0:50](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/mountain-letter/mountain-letter.wav) | [PDF](examples/mountain-letter/mountain-letter.pdf) · [PNG](examples/mountain-letter/mountain-letter.png) | [Project](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/mountain-letter/mountain-letter.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/mountain-letter/mountain-letter.mid) |
| **The Last Blue Train** | Pop strumming · 94 BPM | [WAV · 0:21](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/last-train/last-train.wav) | [PDF](examples/last-train/last-train.pdf) · [PNG](examples/last-train/last-train.png) | [Project](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/last-train/last-train.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/last-train/last-train.mid) |
| **Moss on the Steps** | Alternating bass · 70 BPM | [WAV · 0:28](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/moss/moss.wav) | [PDF](examples/moss/moss.pdf) · [PNG](examples/moss/moss.png) | [Project](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/moss/moss.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/moss/moss.mid) |

All three songs are built in. The WAVs capture SongForge’s synthesized guitar and guide melody, without a human performance or AI vocals. We typeset the printable sheets from the in-app TAB for this collection. WAV and PDF are not in-app export options. To edit a copy, download a `.songforge` file and choose **新建作品 → 导入文件** (New song → Import file).

## Play your first draft

On Windows, use a machine with the WebView2 Runtime. Extract the entire portable folder and keep `SongForge.exe` next to `songforge-engine.exe`. Open **SongForge.exe**. You do not need a development toolchain or an API key. This preview is unsigned; only run a copy from a source you trust.

The interface is in Chinese. These steps include the labels you will see on screen.

1. Open **山风来信** (A Letter on the Mountain Wind) and press Space. Try changing **Fmaj7** to **F** in bar 4. Switch to **六线谱** to see how the fingering changes. Edits to the examples are saved, so export a copy first if you want to keep the original.
2. Select **新建作品** (New song). Paste the lines below or import a UTF-8 `.txt`, `.md` or `.markdown` file. The phrasing rules are designed for Chinese.

   > 街口的雨停了，屋檐还在响。<br>
   > 你说再走一站，就能看见江。

   *The rain has stopped at the corner, but I still hear it on the eaves. You said one more stop and we would see the river.*

3. Choose **保留原词** (Keep my words) → **民谣 · 分解** (Folk, fingerpicked) → **生成弹唱谱** (Create chart). Edit a lyric in place. Press Enter to insert a bar below it. Click the title to change the cover, title or source text.
4. Open **灵感库** (Inspiration), pick the same source text and try **流行 · 扫弦** (Pop, strummed). You now have two arrangements to compare. This library contains the source text of created projects, not unsaved notes in the input dialog.
5. Use **导出** (Export) to save a `.songforge` project. Export a separate `.mid` if you want to keep working in a DAW.

## Three ways to read the same song

| View | Use it to | Reading the score |
| --- | --- | --- |
| **弹唱谱** · Chord chart | Sing through a verse and try substitutions | One lyric line and one chord per 4/4 bar. Click a bar number to jump, a chord to replace it, or a section name to cycle through verse, chorus and bridge. |
| **六线谱** · Guitar TAB | Check the picking hand against the fretting hand | Standard tuning, high to low on screen: `e B G D A E`. Numbers indicate frets; `0` means open. Notes in one column share a rhythmic slot. |
| **旋律简谱** · Numbered melody | Find your starting note or recall the shape of a phrase | Fixed `1 = C`, eight slots per bar. Numbers show note onsets. This is a practice aid, not full engraved notation. |

Change the accompaniment from arpeggios to alternating bass. The displayed frets, the guitar you hear and the notes sent to MIDI change together. **MIDI contains two tracks, melody and guitar, for the complete song at its written tempo.** The metronome, temporary practice speed, track mutes and loop points stay out of the file. Your DAW may use different instrument sounds.

## A four-bar practice session

![Practice room showing six-string TAB, playback speed, loop range, individual tracks and chord diagrams](docs/images/practice.png)

In **练习室** (Practice), loop bars 5–8 of **山风来信**. Start at **0.5×** with the metronome on. Practice just the chord changes `Fmaj7 → G → Am → C` before adding the picking hand.

- **分解和弦 · Arpeggios:** `P` is the thumb; `i`, `m` and `a` are the index, middle and ring fingers. Land the thumb on beats 1 and 3 before filling in the treble notes.
- **交替低音 · Alternating bass:** isolate the bass line, then add the pinches. `Pm` and `Pa` mean pluck both strings together. This is fingerstyle accompaniment, not a solo chord-melody arrangement.
- **扫弦 · Strumming:** `↓` down, `↑` up, `–` skip. Brush the three treble strings on the upstroke.

At **0.75×**, mute **旋律提示** (guide melody) and sing the line yourself. At **1×**, mute **吉他伴奏** (guitar) and play along. **1.25×** is available for a faster pass. The writing tempo ranges from 40 to 180 BPM. In narrow windows, the sliders button in the header opens the settings panel.

**Shortcuts:** Space plays or pauses. `Ctrl+Z` undoes a project edit; `Ctrl+Shift+Z` redoes it. Global shortcuts are suspended inside form controls and dialogs so you can type normally. Move focus out of the lyric field before pressing Space to play.

## Local arranging vs. optional cloud lyrics

| | Keep my words (default) | DeepSeek lyrics (optional) |
| --- | --- | --- |
| Input | A verse, notes or prose | At least two characters of source text to rewrite |
| Text processing | Local rules split phrases at punctuation and wrap long lines at eight characters. Genre and keywords influence tempo and chord progression. | The provider analyzes mood, theme and imagery, then drafts lyrics using that analysis and your text. |
| Music | Local rules generate chords, a melodic sketch and TAB. | Chord assignment, melody, TAB and playback still run locally. |
| Cost | No API requests | Uses your own DeepSeek account. A draft may require multiple requests. |

Enter your key in **设置** (Settings) or in the new song dialog. The desktop app sends your words only when you choose **DeepSeek 写词** and click **发送并生成弹唱谱** (Send and create chart). Checking the balance does not send lyrics. Insufficient funds trigger a top-up prompt, not an automatic purchase. On a network or response-format error, your text stays in the dialog so you can try again or switch to offline mode.

The desktop key lives in the current window's session. It is not part of the project or saved library. Clear it in Settings or close the window. Never include a key in screenshots, issues or commits. Revoke any key that has already been shared.

## Storage, privacy and portability

- The WebView stores your song library and appearance locally. This is not a synced backup. Copying the portable app folder will not transfer your songs. Export each project before clearing app data, reinstalling or switching computers. If the status says **未保存** (not saved), export a backup immediately.
- A `.songforge` file is readable JSON with the **original source text**, lyrics, chords, sections, tempo and accompaniment settings. Review it before sharing. **新建作品 → 导入文件** imports it as a new copy and also accepts compatible legacy Song JSON files. MIDI is not a project backup.
- After successful cloud generation, the desktop engine also writes the initial JSON to `%LOCALAPPDATA%\com.songforge.desktop\songs`. Later edits do not update that copy. Removing a song from the library does not delete that file, previous exports or data held by the provider.
- Limits: 512 KiB per file, 2,000 input characters and 320 bars per project. Markdown is treated as plain text. Each bar has at most eight melody attacks. Long or edited lines may need to be split by hand; syllable alignment is approximate.

## Build from source

Windows x64 prerequisites: Node.js 22.23 with npm, Python 3.11, Rust MSVC (Rust ≥ 1.92), Visual Studio C++ Build Tools, Windows SDK and WebView2. Run PowerShell commands from the repository root. For the offline web UI alone, run the first two commands, open the URL printed by Vite and stop the server with `Ctrl+C` when finished.

```powershell
npm ci --prefix frontend
npm run dev:web
```

For desktop development, package the Python sidecar before starting Tauri. Rebuild the sidecar after editing Python code. The packaged app uses standard input/output, not an always-on HTTP server.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e './engine[dev]' pyinstaller
.\scripts\pack-engine.ps1
npm run app:dev
```

```powershell
# Compile without an installer
.\frontend\node_modules\.bin\tauri.cmd build --no-bundle
# Alternatively, build NSIS; the first run needs network access for bundling tools
npm run app:build
```

Find the binaries under `src-tauri/target/release/`. To assemble a portable folder, copy `app.exe` as `SongForge.exe` alongside `songforge-engine.exe`. A successful NSIS build writes to `bundle/nsis/` under the same release directory.

### Tests and contributions

```powershell
npm --prefix frontend test
npm --prefix frontend run build
.\.venv\Scripts\python.exe -m pytest engine/tests -q
# Optional: isolated Chromium layout, playback and import/export checks
.\.venv\Scripts\python.exe -m pip install playwright
.\.venv\Scripts\python.exe -m playwright install chromium
.\.venv\Scripts\python.exe scripts/smoke.py
```

- The [project model](frontend/src/project.ts) owns offline drafts, example songs and serialization. The [music module](frontend/src/music) handles voicings, melody, scheduled events and MIDI.
- The [Tauri host](src-tauri/src/lib.rs) connects WebView2 to the [on-demand Python engine](engine/songforge_engine/ipc.py). The optional HTTP development service is separate. The packaged app does not use a personal key from a development `.env` file.
- For layout reports, include window dimensions, display scaling and steps to reproduce. For musical issues, include the example song, bar number, chord and pattern. Use invented lyrics rather than posting an unreleased song or private credentials.

## Preview scope

Playback uses synthesized plucked strings and a monophonic guide tone. **There is no AI singing voice in this build.** Note-by-note editing, full solo fingerstyle arranging, vocal synthesis, pitch scoring, PDF and MP3 export are not implemented. Future work will explore note editing and lyric alignment before evaluating optional open-source and commercial singing engines. Other operating systems are unverified.

## Share SongForge

Scan to open SongForge on GitHub, listen to the demos, view the TAB or download the Windows app.

<a href="https://github.com/Ouillon-Works/SongForge"><img src="docs/images/songforge-qr.png" alt="QR code for SongForge on GitHub" width="200" height="200"></a>

[QR code (PNG)](docs/images/songforge-qr.png) · [Vector QR code (SVG)](docs/images/songforge-qr.svg) · [Share poster (PNG)](docs/images/songforge-share.png)

## License

SongForge’s original code, documentation, illustrations and example songs are licensed under [Apache 2.0](LICENSE). Third-party components retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md). Using SongForge does not put your writing or your songs under the repository’s license.

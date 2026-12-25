# Edit rules

Read before planning any edit. These come from making real paid ads, and from the notes that sent cuts back.

## 1. The line test (run it on every line before anyone sees a cut)
1. **Does the picture prove the line, right then?** Show it on or just before the words, never after.
2. **Is it the real thing?** A real screen, clip or review beats a drawn card or a tidy stand-in.
3. **Is it the smallest change that fixes the note?** If someone asks for a new number, change the number. Keep the shot.
4. **Is it true?** If the clip does not show what the line claims, change the line.

Give every number its scale: "$2.41" means little until you add "for eight seconds".

## 2. Hook (first 2 seconds)
- Frame 0 already shows something happening. Hook text is optional: not every video needs it.
- Two or three cuts in the first 2 seconds, unless it is one continuous take.
- For a person talking: their face, then the thing they are talking about, then back to them.
- Use plain words a stranger understands the first time.

## 3. Cut it like a TikTok
- Phone videos run one line almost straight into the next. No dead air.
- Generated people often pull a strange face before the first word and after the last. Cut it off.
- Use `tools/tighten.py` on talking clips. It cuts picture and sound together, so the lips stay in sync.
- Keep the one pause that matters: before a reveal, or on an honest line.
- For a talking ad, use one continuous take as the base and lay silent B-roll over the top. The voice never changes and the B-roll hides the joins.

## 4. Shots
- The picture shows what the line says at that moment. Watch each clip before using it.
- Over about 3.5 seconds a shot wants a cut-in, unless it is a presenter's take that is holding attention.
- Use each piece of footage once. No reversed clips and no visible repeats.
- A moving person should be real motion, never a still with a slow zoom.
- Do not add a push-in to a generated product shot by asking the video model for it: the label goes wrong. Keep the shot still and zoom in the edit.

## 5. Captions
- One style, one fixed place, the whole way through. If a face or product sits under them, re-crop the shot. Do not move the text.
- A caption never runs across a cut.
- Inside the safe area, off faces, off the product.

## 6. Sound
- Music about 17 to 18 dB under the voice. In the plan, start at `"volume": 0.13` and go lower if unsure.
- Stop the music only to let a moment be heard. Cutting it in and out sounds jarring.
- Real recorded effects on real actions. Never the same one twice within 20 seconds, never on every cut. The tool leaves a moment quiet rather than repeat a sound.
- Use music you have a licence for. "Free on TikTok" does not cover a paid ad.

## 7. Before you show it
Go through every cut, not only the contact sheet: `tools/check-cuts.sh video.mp4 qc-cuts edit.json` saves a frame either side of each one. Look for warped hands, extra fingers, garbled labels, jumps in framing, captions that move, and private details on screen.

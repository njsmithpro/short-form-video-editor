# Part 1: Make UGC clips with Muse

Use this when someone wants an AI person in the ad and has no footage. The editor works with clips from any source. This covers making them with an image model and a video model (Nick's ads used Nano Banana for pictures and Meta's Muse Video 2 for video, both through Higgsfield).

**You need:** a Higgsfield account (or another site with these models) with credits, connected to Claude or ChatGPT as a tool, or used by hand in the browser. That part costs money. **Always quote the credits and wait for a yes before generating.**

## The idea
Most AI UGC looks fake because of the shot, not the person. Ask: **how would this person actually film it?** Nobody crying on a bed set up a tripod first.

| Shot | How it is filmed | Good for |
|---|---|---|
| Selfie | Arm's length, front camera | Talking to the viewer |
| Propped | Phone leaning on something on the table, looking up | Talking with both hands free |
| POV | You see their hands | Showing the product |
| Low and walking | Phone held low, pointing up | Out and about, energy |

## Your camera angles
Four example shots come with this skill, in `examples/angles/`: `selfie.jpg`, `propped.jpg`, `pov-product.jpg` and `low-walking.jpg`. The person in them is AI. Use the selfie, propped and walking ones as the angle picture straight away. The POV one shows you the grip and angle to copy with your own product.

![Selfie](../examples/angles/selfie.jpg) ![Propped](../examples/angles/propped.jpg) ![POV with product](../examples/angles/pov-product.jpg) ![Low and walking](../examples/angles/low-walking.jpg)

**Want it closer to how you film? Take your own (2 minutes).** The AI copies only the angle, not your face, clothes or room. For POV, take your own photo, because it needs your product in your hand.

1. **Selfie:** front camera, arm's length, a little below eye level. Head and chest in frame.
2. **Propped:** lean the phone on a mug on the table, front camera, sit back and talk.
3. **POV:** back camera, held near your chin, pointing at your other hand holding the product.
4. **Low and walking:** front camera at waist height, pointing up at you.

Hold the phone upright. Put the photos in a folder called `my-angles`, with a clear photo of your product, and tell your AI where the folder is.

**No angle picture at all?** Attach only the character picture and use this:
> Photo of the person in image 1: same face, hair and clothes. Handheld front-camera phone selfie at arm's length, lens just below eye level and tilted slightly up, head and chest filling the frame. Setting: [room]. Mid-sentence, [mood], looking into the lens. No phone visible. Ordinary phone front camera look: natural skin texture and pores, slight noise, flat unedited colour, not retouched. No text, no captions, no logos.

For the other angles, swap the second sentence for the one you want, using the list above. Your own photo usually gets closer to a real phone angle.

## Steps
1. **Character.** One clear picture of a made-up person. Do not copy a real person's face or voice without their permission.
2. **Pictures first.** Put the character into each of your camera angles. Pictures are cheap, so be fussy here.
3. **Product in hand.** Make it as a picture first, using a real photo of the product. Check every word on the label at full size.
4. **Talking take.** One long continuous shot with the whole script.
5. **B-roll.** Short silent clips (about 5 seconds) from the approved pictures.
6. **Watch everything,** then edit: `tools/tighten.py` on the talking take, silent B-roll over the top.

## Prompts
Swap the parts in [brackets]. Attach the pictures in the order given.

**Picture: selfie** (image 1 = character, image 2 = your angle photo or one from `examples/angles/`)
> Photo of the person in image 1: same face, hair and clothes. Image 2 is ONLY a reference for camera angle and framing: handheld front-camera phone selfie at arm's length, lens just below eye level and tilted slightly up, head and chest filling the frame. Do not copy the person, clothes or location from image 2. Setting: [room]. Mid-sentence, [mood], looking into the lens. No phone visible. Ordinary phone front camera look: natural skin texture and pores, slight noise, flat unedited colour, not retouched. No text, no captions, no logos.

**Picture: product in hand** (image 1 = your photo of the product in a hand, image 2 = character)
> Recreate image 1 as a vertical phone photo: same first-person angle, same grip, same [product] at the same size and tilt. The [product] must be an exact copy of image 1: identical label artwork, colours, layout, typefaces and wording: [type out every word on the label]. Do not redraw, simplify or re-letter the label. Change only two things: the hand now belongs to the person in image 2, and the background is [place]. Label sharp and readable, fingers not covering the text. Ordinary phone rear camera look, natural daylight, unedited. No added text.

**Video: the talking take** (image 1 = approved selfie, image 2 = character, plus a short voice clip you have the right to use)
> One continuous unbroken handheld front-camera phone selfie, no cuts. Open on the framing, room, light and clothes of image 1; the person is the same as in image 2. They hold the phone at arm's length, tiny natural hand shake, and talk straight to the lens. The voice is the voice in the reference audio: [age, accent, energy], like telling a mate. They start speaking immediately and keep a brisk pace with only tiny breaths between sentences. They say exactly these words, once, in this order, nothing added or left out: "[script]" Small natural gestures, natural blinks, accurate lip sync. Real phone video look, plain room sound. No music, no sound effects, no captions, no on-screen text.

**Video: silent product B-roll** (image 1 = approved product picture, image 2 = real product photo)
> One continuous first-person phone shot matching image 1 exactly. They hold the [product] up to the camera and make one very small slow tilt of the wrist, then hold it still. The front label faces the camera the entire time, sharp and readable, and never changes. Fingers do not move over the label. Slight natural handheld movement. Nobody speaks. No music, no captions, no added text, no cuts.

**The edit** (say this to Claude or ChatGPT once the clips are in a folder)
> Use the short-form-video-editor skill. Use the talking clip as the base and lay the silent clips over the top where they match the words. Cut it really tight, as if it was recorded on TikTok, and trim any odd faces at the start and end of clips. Add captions. Show me the contact sheets before you say it is done.

## Common problems
| Problem | Fix |
|---|---|
| Label goes wrong once it moves | Attach the real product photo again for the video step. Keep the movement tiny |
| A weird wide-angle shot nobody could have filmed | Use one of the four angles above |
| Voice changes between clips | One long take for all the talking. B-roll stays silent |
| A word comes out wrong | Spell out how it sounds in the prompt, or change the word |
| It looks too clean | `python3 tools/phonepass.py in.mp4 out.mp4 soft` on generated clips, not on label close-ups |

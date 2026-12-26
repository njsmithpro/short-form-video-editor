---
name: ugc-creator-and-video-editor
description: Make a realistic AI UGC creator and edit the finished ad. Asks what your avatar looks and sounds like (age, gender, accent, where they film), builds them in Nano Banana 3, films them with your product in Muse Video 2, adds the B-roll, then edits it with captions. Use for "make a UGC ad", "make me a UGC creator", "make my avatar", "realistic AI person", "Muse", "talking to camera with my product", "make it look less AI", "what B-roll do I need", "edit my UGC", or "turn this script into UGC".
---

# UGC Creator and Video Editor

It helps the user build their perfect UGC creator: who they are, how they look and how they talk. Then it writes how they'd say it, films one phone-style take of them bringing the product into shot, makes the B-roll, then edits it all into a finished ad with captions.

`<skill>` means the folder that holds this file. All prompts are in `<skill>/references/prompts.md`. Look at the pictures in `<skill>/examples/` before writing any.

**Needs:** a Higgsfield account with credits, connected to Claude or ChatGPT (connector address: `https://mcp.higgsfield.ai/mcp`). Not connected? Write the prompts and tell the user which pictures to attach, and they paste them in on the website. Pictures use Nano Banana 3, video uses Muse Video 2. Check the names in the model list first, because they change.

**Credits:** quote the cost and wait for a yes before every paid step. As a guide, in December 2026 a picture was 0.75 credits and video was 1 credit a second, so an 8 second test was 8. Prices change, so get a live quote when you can. If you can't, give the guide price and say that's what it is.

**Stick to the job.** Only use facts about the product that the user gave you. If a line needs one you don't have, ask. Don't add legal or ad policy advice unless they ask for it.

## The one test
**Could this person have filmed it alone, with one phone?** If someone else had to hold the camera, change the shot.

Every shot is the person filming themselves, or filming their world. There are only three ways to do that:
- **Point it out (POV):** what they're looking at. The product in their hand, the mess on the side, the mugs in the sink.
- **Turn it round (selfie):** at arm's length, talking to it.
- **Prop it up:** leant on whatever was there, or on a tripod, so their hands are free.

**Count the hands.** If both hands are busy, they're not holding the phone, so they set it up first. Is that how this moment would really happen?
- **Setting the phone up is fine** when they planned to talk: explaining something, showing a product, a review.
- **Don't set it up** for anything candid, in the moment or off the cuff. Point the phone at it, or take a selfie. If someone's moaning about their coffee, film down at the coffee in their hand or on the side, and hear them talk over it.
- **Never set it up** for someone crying or in pain. They'd have had to set up a tripod first, so it looks made up. They talk about it afterwards, or point the phone at the thing that caused it.

## The steps
Do them in order. Show the user each result and wait for a yes before moving on.

**1. The avatar.** Ask if they've got one saved. If not, open with the question in "Your avatar" below. Then ask about the product: what is it, have you got a clear photo, what's the one thing to say, and do you have a script?

**2. Make the person.** Use the **Person** prompt with their answers.
- Don't ask for perfect. Ask for a normal phone photo: bad light, uneven skin, messy room.
- Words like "handsome", "studio" and "soft light" make people look like wax.
- Want a different face? Write a fresh prompt. Editing the old picture barely changes it.

**3. Write the script** the way that person talks. See "Scripts" below. Read it back out loud in your head: would they say this to a mate?

**4. Make the opening picture.** Pick a phone position and use the **Opening picture** prompt. This picture tells Muse where the camera is, so get it right before paying for video. Check hands, fingers, room and angle.

**5. Test for 8 seconds.** Use the first line or two only. Check the face, voice and accent. Keep going until it's them, then save the creator (see "Getting the creator right").

**6. Make the full take.** Use the **Talking take with product** prompt: one take, up to 30 seconds. They start talking, then reach for the product and bring it into shot.

**7. Check it.** Listen to every word against the script. Watch the label, the hands and the product for the whole clip. Fix one bad line with a short new clip, not a whole new take.

**8. Plan the B-roll.** Read `<skill>/references/b-roll.md`. Go through the script line by line, pick 3 to 5 shots that suit this product, and show the user the list. Ask which ones they can film themselves on their phone.

**9. Make the B-roll.** Picture first, then a silent 5 second clip. Real footage of the product beats AI footage of it.

**10. Edit it.** Read `<skill>/references/edit.md`. You run `<skill>/scripts/stitch.py`, on Higgsfield's cloud computer or the user's own. The voice runs the whole way through, each B-roll shot goes over its line, and the captions go on in the safe area. Look at the check sheet, fix any caption sitting on a face or a label, then give the user the finished ad.

## Your avatar
Always open with this:

> **Do you already know what your avatar looks and sounds like, or do you want me to take you through a few questions?**

**They know:** let them describe the person in their own words. Only ask for what's missing from the list below.

**They want the questions:** ask these, short and plain:
1. **Male or female?**
2. **How old?**
3. **Where are they from?** The town, if they can. That's the accent.
4. **How strong is the accent?** Light, clear or broad.
5. **Where are they filming?** Kitchen, bedroom, car, out on a walk.
6. **What are they like?** Dry, chatty, tired, excited.

Don't suggest a list of people. If they say "you choose" for a question, choose, and tell them what you picked.

**You do the rest.** Work out the hair, clothes, mess, light, phone position and the words they'd use, so it all fits that person. Don't ask about any of it. Then say it back in two lines and get a yes before paying for a picture:

> Donna, 52, from Leeds. Clear accent, not broad. Dry, bit tired. Filming in her kitchen, phone leaning on the worktop.

**Dialling in the accent:** a town beats a country ("Leeds", not "British"). Write the script in their words, because the words carry the accent as much as the voice does. Listen in the 8 second test. Too weak? Name the town again, go one step stronger and add a word or two they'd say. Too much? Go one step lighter.

## Getting the creator right
This is the main job. Don't rush to the ad. Go round this loop until the user says "that's them":

1. **Avatar.** Get the answers above.
2. **Face.** Make two pictures. Ask what's off: age, hair, clothes, room, too good-looking? Change that, then write a fresh prompt.
3. **Voice.** Do the 8 second test. Ask about one thing at a time: the accent, the speed, the mood. Change only that and test again.
4. **Save them.** Make a folder with their name: `avatar.md` (the answers), `face.jpg`, `voice.mp3` (the sound from the test they liked) and the exact voice line from the prompt that worked.

**Next time, start from that folder.** Same face, same voice, new script. Ask "use Donna again, or make someone new?" before making anybody.

Quote the credits for each round first, so the user decides when it's good enough.

## Where the phone is
| Position | How it happens | Example |
|---|---|---|
| **Put down** | Leaning on a mug or kettle, low, looking up, a bit crooked. Both hands free, so it's the best one for explaining something or bringing a product in. Not for in-the-moment stuff | `examples/propped.jpg` |
| **Selfie** | Arm's length, a bit below the face, off-centre | `examples/selfie.jpg` |
| **Low walk** | Held at stomach height, pointing up, swaying with their steps | `examples/low-walking.jpg` |
| **Product in hand** | Back camera, looking down at their own hand | `examples/pov-product.jpg` |

The person in the examples is AI. Use the pictures to copy the camera position only. The user can use their own phone photos instead.

**Never:** face height, dead centre, standing still, staring at the lens. That's what makes a set-up shot look fake.

## What makes them look real
1. **They're doing something.** Packing a bag, making tea. The talking happens on top.
2. **They look away.** At what they're talking about, then back to the lens.
3. **Off-centre, a bit of mess, that day's light.**
4. **Enough words.** About 2.3 to 2.9 a second, with sentences running into each other.
5. **One simple action at a time.** Things get picked up once and stay picked up. Nothing reopens, refills or vanishes.

## How the product arrives
The product turns up after the problem, not in the first second.
- They walk off, grab it and bring it back to the phone.
- It's beside them on the sofa and they pull it into shot.
- They reach to the side of the worktop and pick it up.

Ask for it at chest height, tilted, not covering the face, and nearly still. Labels bend when the pack moves fast.

## Scripts
Written lines sound like ads. Talking wanders, moans and leaves things half said.

| Sounds like an ad | Sounds like a person |
|---|---|
| "Cold coffee ruins your morning." | "Third time I've microwaved this. Third time. And I'll forget it again, watch." |
| "Stay organised with one simple bag." | "I've got a bag for my bags. That's where we're at. And I still can't find my keys." |

A shape that works: something's annoying them, what they've tried, "so, these", what it is in plain words, one good reason, then a joke or a callback to the start.

- About 35 words for 15 seconds, 70 for 30.
- **Accent:** comes from the avatar answers.
- **Tricky names:** spell them how they sound in the prompt, then listen.

**Making more than one?** Change the person, the room, the phone position, what they're doing and how the product arrives. The same set-up looks fake by the third video.

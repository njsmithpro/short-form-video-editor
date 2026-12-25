---
name: muse-ugc-creator
description: Make a realistic AI UGC creator and film a phone-style video of them with their product - build a believable person in Nano Banana 3, write the script the way that person talks, then make one talking take in Muse Video 2 where they bring the product into shot, plus the right B-roll for the product. Use for "make a UGC ad", "make me a UGC creator", "realistic AI person", "Muse", "talking to camera with my product", "make it look less AI", "what B-roll do I need", or "turn this script into UGC".
---

# Muse UGC creator

Give it a product and an idea. It makes a person, writes how they'd say it, films one phone-style take of them bringing the product into shot, then plans the B-roll to cut over the top.

`<skill>` means the folder that holds this file. All prompts are in `<skill>/references/prompts.md`. Look at the pictures in `<skill>/examples/` before writing any.

**Needs:** a Higgsfield account with credits, connected to Claude or ChatGPT (connector address: `https://mcp.higgsfield.ai/mcp`). Not connected? Write the prompts and tell the user which pictures to attach, and they paste them in on the website. Pictures use Nano Banana 3, video uses Muse Video 2. Check the names in the model list first, because they change.

**Credits:** quote the cost and wait for a yes before every paid step.

## The one test
**Could this person have filmed it alone, with one phone?** If someone else had to hold the camera, change the shot.

## The steps
Do them in order. Show the user each result and wait for a yes before moving on.

**1. Ask four things.** What's the product, and do you have a clear photo of it? Who would really buy it? What's the one thing to say? Do you have a script already?

**2. Make the person.** Suggest three different people who fit the buyer: age, town, hair, clothes they'd really own, the room behind them. The user picks one. Then use the **Person** prompt.
- Don't ask for perfect. Ask for a normal phone photo: bad light, uneven skin, messy room.
- Words like "handsome", "studio" and "soft light" make people look like wax.
- Want a different face? Write a fresh prompt. Editing the old picture barely changes it.

**3. Write the script** the way that person talks. See "Scripts" below. Read it back out loud in your head: would they say this to a mate?

**4. Make the opening picture.** Pick a phone position and use the **Opening picture** prompt. This picture tells Muse where the camera is, so get it right before paying for video. Check hands, fingers, room and angle.

**5. Test for 8 seconds.** Use the first line or two only. Check the face, voice and accent. If you like the voice, save its sound and use it as the voice reference from now on.

**6. Make the full take.** Use the **Talking take with product** prompt: one take, up to 30 seconds. They start talking, then reach for the product and bring it into shot.

**7. Check it.** Listen to every word against the script. Watch the label, the hands and the product for the whole clip. Fix one bad line with a short new clip, not a whole new take.

**8. Plan the B-roll.** Read `<skill>/references/b-roll.md`. Go through the script line by line, pick 3 to 5 shots that suit this product, and show the user the list. Ask which ones they can film themselves on their phone.

**9. Make the B-roll.** Picture first, then a silent 5 second clip. Real footage of the product beats AI footage of it.

**10. Edit.** Put everything in one folder: `talking.mp4` plus the B-roll, each named after what it shows, like `broll-pour.mp4`. Save the shot list there too, as `shot-list.md`. Then hand it to the `short-form-video-editor` skill: the talking take is the main track, and each B-roll shot goes over its line while the voice carries on.

## Where the phone is
| Position | How it happens | Example |
|---|---|---|
| **Put down** | Leaning on a mug or kettle, low, looking up, a bit crooked. Both hands free, so it's the best one for bringing a product in | `examples/propped.jpg` |
| **Selfie** | Arm's length, a bit below the face, off-centre | `examples/selfie.jpg` |
| **Low walk** | Held at stomach height, pointing up, swaying with their steps | `examples/low-walking.jpg` |
| **Product in hand** | Back camera, looking down at their own hand | `examples/pov-product.jpg` |

The person in the examples is AI. Use the pictures to copy the camera position only. The user can use their own phone photos instead.

**Never:** face height, dead centre, standing still, staring at the lens. That's a tripod.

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
- **Accent:** name a town or region and a mood, like "natural Yorkshire accent, dry and warm". The words carry the accent as much as the voice does.
- **Tricky names:** spell them how they sound in the prompt, then listen.

**Making more than one?** Change the person, the room, the phone position, what they're doing and how the product arrives. The same set-up looks fake by the third video.

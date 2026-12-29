---
name: ugc-creator-and-video-editor
description: Make a realistic AI UGC creator and edit the finished ad. Asks what your avatar looks and sounds like (age, gender, accent, where they film), builds them in Nano Banana 3, films them with your product in Muse Video 2, adds the B-roll, then edits it with captions. Use for "make a UGC ad", "make me a UGC creator", "make my avatar", "realistic AI person", "Muse", "talking to camera with my product", "make it look less AI", "what B-roll do I need", "edit my UGC", or "turn this script into UGC".
---

# UGC Creator and Video Editor

It helps the user build their perfect UGC creator: who they are, how they look and how they talk. Then it writes how they'd say it, films them in **one unbroken take**, picking the product up as they talk, lays a little B-roll over the top and adds captions.

`<skill>` means the folder that holds this file. All prompts are in `<skill>/references/prompts.md`. Look at the pictures in `<skill>/examples/` before writing any.

**Needs:** a Higgsfield account with credits, connected to Claude or ChatGPT (connector address: `https://mcp.higgsfield.ai/mcp`). Not connected? Write the prompts and tell the user which pictures to attach, and they paste them in on the website. Pictures use Nano Banana 3, video uses Muse Video 2. Check the names in the model list first, because they change.

**Credits:** quote the cost and wait for a yes before every paid step. As a guide, in December 2026 a picture was 0.75 credits and video was 1 credit a second, so an 8 second test was 8. Prices change, so get a live quote when you can. If you can't, give the guide price and say that's what it is.

**Stick to the job.** Only use facts about the product that the user gave you. If a line needs one you don't have, ask. Don't add legal or ad policy advice unless they ask for it.

## One shot, start to finish
**The talking is one continuous shot. It never cuts, jumps or zooms while they're on screen.** This rule makes or breaks the ad.
- **The phone is already in place in the first frame,** held the whole way or propped the whole way. Nobody walks up to it or reaches for it. If their arm moves the phone, the picture has to move too.
- **The product is on the side from the start, or just out of shot beside them.** They pick it up once, in that same shot, and you see their face and the product together.
- **B-roll only goes over the top,** while the voice carries on. When it ends, we're back in the same shot.
- **Take not right? Film it again.** Never drop in a line filmed on its own. The only join allowed is prompt 8.

## The one test
**Could this person have filmed it alone, with one phone?** If not, change the shot. UGC is about the person, so nobody else holds the phone. (TikTok Shop videos are different. If you have the `tiktok-shop-videos` add-on, use it on top of this skill.)

Every shot is the person filming themselves, or filming their world. There are only three ways to do that:
- **Point it out (POV):** what they're looking at. The product in their hand, the mess on the side, the mugs in the sink.
- **Turn it round (selfie):** at arm's length, talking to it.
- **Prop it up:** leant on whatever was there, or on a tripod, so their hands are free.

**Count the hands.** If both hands are busy, they're not holding the phone, so they set it up first. Is that how this moment would really happen?
- **Setting the phone up is fine** when they planned to talk: explaining something, showing a product, a review, telling the story afterwards.
- **Don't set it up** for anything candid, in the moment or off the cuff. Point the phone at it, or take a selfie. If someone's moaning about their coffee as it happens, film down at the coffee in their hand or on the side, and hear them talk over it. Telling us about it afterwards, to explain a product, is planned talk, so propping the phone is fine.
- **Never set it up** for someone crying or in pain. They'd have had to set up a tripod first, so it looks made up. They talk about it afterwards, or point the phone at the thing that caused it.

## One phone position while they talk
**Pick one position and keep it for all the talking in that ad.** They're just talking to their phone, so they wouldn't say one line in the kitchen, then the next from somewhere else. That's what makes it look made up.

**B-roll can mix it up.** Point it out, turn it round or prop it up, whatever suits the line, with their voice carrying on over it.

## The steps
Do them in order. Show the user each result and wait for a yes before moving on.

**1. The avatar.** Ask if they've got one saved. If not, open with the question in "Your avatar" below. Then ask about the product: what is it, have you got a clear photo, what's the one thing to say, and do you have a script? If they've already said "you choose", pick everything else and tell them what you picked, but still ask for the photo and any product facts you need.

**2. Make the person.** Use the **Person** prompt with their answers.
- Don't ask for perfect. Ask for a normal phone photo: bad light, uneven skin, messy room.
- Words like "handsome", "studio" and "soft light" make people look like wax.
- Want a different face? Write a fresh prompt. Editing the old picture barely changes it.

**3. Write the script** the way that person talks. See "Scripts" below. Read it back out loud in your head: would they say this to a mate?

**4. Make the opening picture.** Pick a phone position and use the **Opening picture** prompt. This picture tells Muse where the camera is, so get it right before paying for video. Check hands, fingers, room and angle.

**5. Test for 8 seconds.** Use the first line or two only, about 20 words. Check the face, voice and accent. Keep going until it's them, then save the creator (see "Getting the creator right").

**6. Make the full take.** Use the **Talking take with product** prompt: one take, up to 30 seconds. They talk, pick the product up, and keep it in shot while they explain it.

**7. Watch the take on its own, before any editing.** Use "Check the take" below. It has to work as an ad by itself. If it doesn't, film it again: **B-roll and cuts can't save a bad take.** One bad line near the end? See prompt 8.

**8. Plan the B-roll.** Read `<skill>/references/b-roll.md`. Go through the script line by line, pick the shots that suit this product, and show the user the list. Two or three in 30 seconds is plenty, and none is fine. Ask which ones they can film themselves on their phone.

**9. Make the B-roll.** Picture first, then a silent 5 second clip. Real footage of the product beats AI footage of it.

**10. Edit it.** Read `<skill>/references/edit.md`. You run `<skill>/scripts/stitch.py`, on Higgsfield's cloud computer or the user's own. The voice runs the whole way through, each B-roll shot goes over its line, and the captions go on in the safe area. Look at the check sheet, fix any caption sitting on a face or a label, then give the user the finished ad.

## Your avatar
Open with this, unless they've already told you or said "you choose":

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
4. **Save them.** Make a folder at `avatars/<name>/` in the user's project: `avatar.md` (the answers, plus their hair and clothes), `face.jpg`, `voice.mp3` (the sound from the test they liked) and the exact voice line from the prompt that worked.

**Next time, start from that folder.** Same face, same voice, new script. Ask "use Donna again, or make someone new?" before making anybody.

Quote the credits for each round first, so the user decides when it's good enough.

## Where the phone is
| Position | How it happens | Example |
|---|---|---|
| **Put down** | Leaning on some books or the kettle, low, looking up, a bit crooked. Both hands free and in shot. **Use this one unless there's a reason not to.** Not for in-the-moment stuff. | `examples/propped.jpg` (copy the height, but sit them off to one side) |
| **Selfie** | Arm's length, a bit below the face, off-centre. The picture moves when the arm moves. Only one hand is free | `examples/selfie.jpg` |
| **Low walk** | Held at stomach height, pointing up, swaying with their steps. They stop walking to pick the product up | `examples/low-walking.jpg` |
| **Product in hand** | Back camera, looking down at their own hand. B-roll only | `examples/pov-product.jpg` |

The person in the examples is AI. Use the pictures to copy the camera position only. The user can use their own phone photos instead.

**Never:** face height, dead centre, square on, stood to attention. That's what makes a set-up shot look fake.

## What makes them look real
1. **They were in the middle of something.** One small job, finished in the first few seconds. Then their hands are free and they talk to us. No drink or prop held all the way through, or they keep looking at it. (The product is different: once it's picked up, they keep hold of it.)
2. **They look at us.** Eyes on the lens for most of it, like a video call with a mate. A quick glance at the thing they're on about, then straight back. (On a low walk they look where they're going until they stop.)
3. **Off-centre, that day's light, their own things around them.** Name the ordinary things ("post on the side, a drying rack") instead of just "messy".
4. **Enough words.** About 2.3 to 2.9 a second, with sentences running into each other.
5. **One simple action at a time.** Things get picked up once and stay picked up. Nothing reopens, refills or vanishes.
6. **Phone propped up? Both hands are free.** No arm running out of the bottom of the picture towards the phone, or it looks like a selfie.

## How the product arrives
It can sit on the side from the first frame, but they don't mention it until after the problem. Then, **all in the one shot**:
1. They reach **beside them**: the worktop, the cushion, the bag.
2. They lift it once, with one hand, and hold it up by their shoulder, clear of the face and the captions.
3. **It stays there, nearly still, while they say what it is and why.** Labels bend when a pack moves fast.

**If you never see the person and the product in the same frame, the take has failed.** A close-up of a hand holding it doesn't count. That's B-roll.

**Can't hold it up?** Do it in the same shot another way:
- **Big (a chair, a hoover):** it's next to them from the start. They turn to it and put a hand on it.
- **Worn (clothes, jewellery):** they've got it on. They lean back or step back once and show it.
- **An app, website or service:** nothing to hold, because their phone is filming. They just talk to us, and the B-roll shows it: a real screen recording, or the real result. A screen recording can stay up as long as it needs. Never let AI make the screen.

Never send them off to fetch it (the walk comes out sped up), and never bring it right up to the lens.

## Check the take
Watch it with no editing. Any "no" means film it again.
- [ ] It's one shot: no cut, zoom or change of angle
- [ ] The phone is held the whole way or propped the whole way. No arm reaching for a phone that isn't moving
- [ ] You see them pick the product up (or turn to it, or show it on them). Skip this and the next one for an app or service
- [ ] Their face and the product are in the same frame while they explain it
- [ ] They mostly look at us. More than three or four looks away in 30 seconds is too many
- [ ] Apart from the product, there's nothing in their hand that they keep looking at
- [ ] Every word matches the script. The label, hands and size are right all the way through
- [ ] It would work as an ad with no B-roll at all

## Scripts
Written lines sound like ads. Talking wanders, moans and leaves things half said.

| Sounds like an ad | Sounds like a person |
|---|---|
| "Cold coffee ruins your morning." | "Third time I've microwaved this. Third time. And I'll forget it again, watch." |
| "Stay organised with one simple bag." | "I've got a bag for my bags. That's where we're at. And I still can't find my keys." |

A shape that works: something's annoying them, what they've tried, "so, these", what it is in plain words, one good reason, then a joke or a callback to the start.

- **Test the first line on its own.** Can you tell who it's for and what's wrong? "Nothing ever works." What doesn't? "If your coffee's cold before you've had two sips, watch this" says it straight away.
- **Same script, different person? Reword it for them.** A gran in Leeds and a lad in London wouldn't moan about cold coffee in the same words.
- About 35 words for 15 seconds, 70 for 30.
- **Accent:** comes from the avatar answers.
- **Tricky names:** spell them how they sound in the prompt, then listen.

**Making more than one?** Change the person, the room, the phone position, the small job they've just finished and how the product arrives. The same set-up looks fake by the third video.

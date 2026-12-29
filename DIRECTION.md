# Find the Arkenstone: direction

1. **Type and goal:** first-person incremental game. Dig, sell, gear up, find the stone.
2. **Thesis:** the hoard is the game. One real mountain of gold that you move, and it slides back.
3. **Signature moment:** the last coins slide off the Arkenstone and its light runs across every coin in the hall. Trigger: digging. About 5s. Reduced motion: a plain light change.
4. **Skeleton:** title over the live hall, the dig, the scale with a short shop, the full shop (E), the fused gold, the finding, the next hoard.
5. **Type:** wordmark drawn from straight chisel strokes only (O is the stone). Alegreya Sans for all reading.
6. **Colour:** gold is the ground, indigo stone around it, cold daylight from the gate. White belongs to the stone.
7. **Headline object:** the gem set as the O of ARKENSTONE.
8. **Motion kit:** weight everywhere: swings wind up, hit and settle; gold slumps; numbers roll.
9. **Moves:** live object in the headline; one accent used as an event.
10. Choices: frame = open · footer = bookend · voice = physical · hover = nudge · headings = set
11. **Handovers:** title to game is one camera move; the wordmark falls as slabs.
12. **Audience:** players. Quick response, heavy objects.
13. **Finding it:** no distance and no arrow. The only clue is the stone's colours showing through fused gold.
14. **Secrets:** twenty, told only as riddles in the ledger (L). All are things you do in the hall; nothing is typed. Each has its own show and a lasting gift.
15. **Models:** all made in Blender by `blender/build.sh`; open `blender/hoard.blend` to look at them.
16. **Refusing:** fantasy serif, parchment panels, boxed cards, bloom, loading screen, game-menu home page.
17. **Fused gold:** locked and dark until the tool is strong enough: Stonebreaker for bulges, Ram drill, Dragon drill, then Megacook at the bottom. A bulge breaks as one lump and sinks round. Plates leave a smooth hollow, never an edge.
18. **Powers:** F keg, R slam, G throw Greg, C gold rush, H war horn. Secrets only: V dragonfire, X black arrow, Z gold rain, T the dance.
19. **Greg and friends:** one crew, one set of upgrades. Every upgrade counts for all of them. They break fused gold with War hammers.
20. **Progress:** the bar shows how much of the hoard is dug. Its notches are the points where all gold pays more.
21. **Checks:** `node test/bot.mjs 1 100` plays a whole game; `test/walls.mjs`, `test/settle.mjs` and `test/secrets.mjs` take a seed. `test/walk.mjs` measures how much walking shakes the view; `test/skills.mjs up|powers|secrets|all` uses everything at its lowest and highest level.
22. **Shop:** E opens and closes it. Pictures on the left, one item up close on the right with what it does and the change in numbers.
23. **Secret gifts:** toys that gold cannot buy.
24. **Debug menu:** the key under Escape, then a number from 1 to 9.
25. **Halls:** the main hall plus two side halls behind open arches: the forge (east) and the well with the gongs (west). Sizes live in `src/world.js`, models in `blender/sides.py`.
26. **Walking:** the view never snaps. Gold that vanishes under you makes you fall into the hole, and the feet look a moment ahead.
27. **Hitboxes:** `src/solid.js` holds the one true shape of everything solid. Walking, digging, throwing and looking all ask it. `src/flight.js` finds the arc that really hits what you look at. A secret counts only on a real hit; the well only at the bottom.
28. **100%:** every square of gold has a place to stand that sees it. Near the end the crew hunts leftovers. `test/clear.mjs` digs a whole hall by hand or with `crew`.
29. **Names:** `src/names.js`, 437 different ones. The name shows over the dwarf you look at.
30. **Light:** `src/light.js`. A sun shadow map along the gate beam, ground shade redone only where gold moved, soft shadows at the feet, walls that hold back firelight (baked), the hall mirrored in the gold (taken once per hall), daylight shafts by formula. Only pixels inside the beam pay for sun shadows.
31. **Looking and measuring:** `node tools/look/look.mjs dist <folder> hall,gate` takes the same pictures of any build and prints the cost; `LOW=1` uses the built-in graphics chip. `bash test/all.sh` runs every rule test at once.
32. **Settings:** `src/settings.js`, opened with Esc (or O). Sound, mouse speed, field of view and all graphics. The new shadows and light shafts are only in Ultra or as a switch: they double the cost on a weak chip. Auto starts at Medium, goes down when a picture takes too long and up once if there is a lot to spare. Shaders for a new set are built on the side (`view.reshade`).
33. **Which chip:** on the laptop it was made on browsers use the slow built-in AMD chip, not the GTX 1650. Always measure with `LOW=1`, and only when no other window plays the game. `node tools/look/play.mjs dist <folder> late` plays by itself and names the slow frames; `menu.mjs` clicks through the menu.
34. **Full bag:** you can keep digging; the coins are lost and the game says so. Treasure pays 8% with the first tool and all of it from the Megacook on (`FIND_PAY`).
35. **Shop:** opens only at the scale. Elsewhere E points the way to it.
36. **Roof:** `roofAt` in `src/world.js`, checked against the models by `test/roof.mjs`.
37. **The stone:** always in the last layer of fused gold (Megacook), in a random part of the whole map. Ten equal hard lumps lie under the front dunes, so no lump gives it away. `test/stone.mjs` checks many rounds.
38. **Two builds:** `npm run build` is the live game. `npm start` builds with `--mode test`, which adds the debug menu, `window.ark` and `?seed=`. Never publish a test build.
39. **Checking the live game:** `tools/look/live.mjs <address> <folder>` plays it like a stranger, `tools/look/oldsave.mjs` checks that old saves still open.
40. **Visits:** Vercel Web Analytics counts page visits, only on the live site.
41. **When it cannot start:** `src/welcome.js`. Phones get a still picture (`public/hall.jpg`) and the address; nothing heavy loads until a mouse or a key shows up. No 3D and a failed download each say so.
42. **Sharing:** `public/og.jpg` is the picture shown with a shared link. The end screen copies the result as text.
43. **Checking the doors:** `node tools/look/doors.mjs dist <folder>` tries the phone, no 3D, a failed download, New hoard and the result button on the clean build.

## Trailer
39 seconds, 1080p, 60 frames a second, filmed in Ultra. Videos stay out of git. Every throw, power and secret shown must be possible in the game (one throw is six dwarves at most). Shots look towards the gate, where the sun comes in. The tools are in `tools/trailer/`:
- `shots.js`: what every shot shows. `edl.json`: their order, lengths and captions.
- `go.sh build`, then `go.sh film open,ducks` films shots, and `go.sh cut out 0 2400` adds titles.
- `sound.py` writes the music and mixes in the game's own sounds.
- `join.py` (run inside Blender) and `front.py` make the final mp4.

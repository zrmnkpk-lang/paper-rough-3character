# Sound design V1

# Ambience V1 · Traveler’s Book
Four original deterministic sound beds, synthesized for this project. No stock
audio, music, recordings, identifiable voices, or third-party assets are used.
The tavern bed's chatter consists of formant-synthesized, unintelligible syllables.

| Asset | Layers | Decoded peak / RMS |
|---|---|---|
| desk.ogg | low room warmth, close fire snaps, wooden creaks, clock ticks | −10.9 / −31.6 dBFS |
| forest.ogg | layered wind, leaf movements, insects, distant bird calls | −14.3 / −29.2 dBFS |
| tavern.ogg | stereo crowd murmur, nonverbal laughs, cups, fire, chairs, room reflections | −7.2 / −24.2 dBFS |
| battle.ogg | wind, distant rushes, subdued skirmish impacts; space for foreground actions | −14.5 / −28.7 dBFS |

All four are 24.000-second 32 kHz stereo Ogg Vorbis loops. Both ffprobe
and an FFmpeg float decode confirmed exactly 768,000 frames per track.
Each decoded stereo channel's wraparound sample step is below that track's
95th percentile adjacent sample step. This checks numerical loop continuity;
it is not a subjective listening test.

Source: `render_ambience.py`, Python 3 + NumPy + SciPy + FFmpeg/libvorbis.
Rebuild with `OPENBLAS_NUM_THREADS=1 python render_ambience.py`.

# Traveler’s Book · battle + interaction one-shots, v1

Source: original procedural audio rendered for this game (deterministic DSP). No third-party samples, speech, music recordings or licensed references are embedded in the one-shots. The synthesizer source is `render-cues.py`. Runtime imports only .ogg files.

63 mono 24 kHz Ogg Vorbis cues: 18 role signatures × three cast tiers, and nine shared feedback sounds. Sword has a steel edge and short ring, heavy weapons emphasize low knock and plate, bow begins with gut string and fletching, firearm uses a compact crack/tail, Ember a rush and ember ticks, Frost a bright stressed shard, wind moving filtered noise, nature brittle stems and roots, poison bubbles, potion glass and fizz, mechanic ratchet and low bearing, Bard struck strings, Shadow air suction and hidden strike. Shared sources get independent sound colors for Paladin/Cleric, Axeman/Nightwatch, Swordsman/Captain and Druid/Blossom. Skills have a second motion; ultimates are staged impacts rather than the same basic sound turned louder.
 
Engine use: play one role cue at its actual cast/launch onset. Use shared hit/shield for delayed impact; gate clustered hits. Play heal/evade as discrete feedback. Victory/defeat once per outcome. Page/select/door are dry interface timbres designed to sit above ambience. Audio is mono for spatial panning by the game. `cues/manifest.json` contains the exact hero → signature map and render metadata.

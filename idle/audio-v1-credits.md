# 《旅者之书》声音制作说明

## 战斗外：旅人小调（当前版本）

封面、序章、酒馆、出发、载入、布阵、奖励与结局共用一段原创的 61.44 秒立体声循环。D 调式十六小节，以两股羊肠弦的轻微拍频、疏落的拨弦问答、低音弓弦和三处轻敲的扬琴泛音表现冒险故事。微弱的窗边气流衔接乐句；进入酒馆只给同一次演奏加入木墙的低频短反射，不换曲、不重播。没有人声、拟人声、笑声、杯碟、椅响、钟摆、柴火爆裂或随机脆响。实际开战才切换原战斗底噪。

合成与乐谱：`adventure-bed.js`。首次交互后在本地浏览器生成，没有下载录音、外部素材或服务依赖。原有音量和静音设置继续生效。审计与浏览器回归：`adventure-bed-test.cjs`。

## 原 V1 环境音素材的归档状态

| 仓库文件（MP3） | 状态 |
|---|---|
| `assets/audio-v1/ambience/desk.mp3` | 已退役；旧火苗、钟摆、木板声。游戏不会请求此文件。 |
| `assets/audio-v1/ambience/forest.mp3` | 已退役；旧林地风声、昆虫、鸟鸣。游戏不会请求此文件。 |
| `assets/audio-v1/ambience/tavern.mp3` | 已退役；旧合成人群、笑声和桌椅。游戏不会请求此文件。 |
| `assets/audio-v1/ambience/battle.mp3` | 仍用于实际战斗，保持原始混音。 |

历史四段环境音为本项目原创的程序合成素材，原始母带各 24 秒，32 kHz 双声道。
当前三个退役文件保留在仓库供版本追溯，并非现役声音。

# Traveler’s Book · battle + interaction one-shots, v1

Source: original procedural audio rendered for this game (deterministic DSP). No third-party samples, speech, music recordings or licensed references are embedded in the one-shots. The original one-shots are packed into the runtime MP3 sprite (`assets/audio-v1/cues/sprite.mp3`) and indexed by `audio-v1-sprite.js`.

63 mono 24 kHz Ogg Vorbis cues: 18 role signatures × three cast tiers, and nine shared feedback sounds. Sword has a steel edge and short ring, heavy weapons emphasize low knock and plate, bow begins with gut string and fletching, firearm uses a compact crack/tail, Ember a rush and ember ticks, Frost a bright stressed shard, wind moving filtered noise, nature brittle stems and roots, poison bubbles, potion glass and fizz, mechanic ratchet and low bearing, Bard struck strings, Shadow air suction and hidden strike. Shared sources get independent sound colors for Paladin/Cleric, Axeman/Nightwatch, Swordsman/Captain and Druid/Blossom. Skills have a second motion; ultimates are staged impacts rather than the same basic sound turned louder.
 
Engine use: play one role cue at its actual cast/launch onset. Use shared hit/shield for delayed impact; gate clustered hits. Play heal/evade as discrete feedback. Victory/defeat once per outcome. Page/select/door are dry interface timbres designed to sit above ambience. Audio is mono for spatial panning by the game. The current sprite index and `game-audio.js` contain the hero mappings, timbres and levels.

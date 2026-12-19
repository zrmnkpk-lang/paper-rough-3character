// 18 heroes × 4 skills. Canonical live mechanics are resolved from the battle budget; art copy and phase descriptions are independent.
const PaperHeroSkills = {
  "hero:warden": {
    "main": {
      "name": "弯月斩",
      "copy": "以双匕切出一道贴身的新月。",
      "mechanic": "近战单体，100%攻击伤害。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e3a9cd",
        "#965a90",
        "#442748"
      ],
      "phases": [
        "交叉藏刃",
        "拉出紫粉月牙",
        "刀尖碎成星屑"
      ]
    },
    "passive": {
      "name": "闪避",
      "copy": "不移脚步，让来势穿过残影。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#e3a9cd",
        "#965a90",
        "#442748"
      ],
      "phases": [
        "来势逼近，双刀收紧",
        "实际闪避时侧身留下紫灰纸影",
        "残影碎散，真身仍在原位"
      ]
    },
    "skill": {
      "name": "影步",
      "copy": "从纸缝中消失，在敌后展开。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "shadow",
      "palette": [
        "#e3a9cd",
        "#965a90",
        "#442748"
      ],
      "phases": [
        "低身收刀，起点折进纸缝",
        "敌后落位；不会造成伤害",
        "自身掠过一瞬冷紫急速纹"
      ]
    },
    "ult": {
      "name": "影袭处决",
      "copy": "夜色合拢，双刃在残月中落下。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e3a9cd",
        "#965a90",
        "#442748"
      ],
      "phases": [
        "双刀交叉，身影内折",
        "敌后现身，重斩落下",
        "击杀才出断羽并转向另一敌人一次"
      ]
    }
  },
  "hero:hunter": {
    "main": {
      "name": "星矢",
      "copy": "引弦如引星，箭锋穿过林隙。",
      "mechanic": "远程单体，造成 100% 攻击力伤害；触发暴击时额外增伤。",
      "status": "live",
      "motif": "arrow",
      "palette": [
        "#d9ffc1",
        "#91ba68",
        "#376142"
      ],
      "phases": [
        "弓弦缩出星点",
        "绿羽箭水平破空",
        "叶尖在命中点弹散"
      ]
    },
    "passive": {
      "name": "暴击强化",
      "copy": "箭锋击中要害才迸出锐光。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "arrow",
      "palette": [
        "#d9ffc1",
        "#91ba68",
        "#376142"
      ],
      "phases": [
        "沿用普攻起势",
        "同样松弦，不强制闪光",
        "仅实际暴击时出现琥珀锐星"
      ]
    },
    "skill": {
      "name": "贯穿",
      "copy": "让一束星光穿过前路。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "arrow",
      "palette": [
        "#d9ffc1",
        "#91ba68",
        "#376142"
      ],
      "phases": [
        "长弓拉满，箭尖亮起",
        "一支长箭平射贯穿",
        "沿途各目标独立显示命中"
      ]
    },
    "ult": {
      "name": "箭雨",
      "copy": "斜向天空松弦，八支箭先后落下。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "arrow",
      "palette": [
        "#d9ffc1",
        "#91ba68",
        "#376142"
      ],
      "phases": [
        "抬弓约 45°，短停后释放",
        "八支箭沿各自弧线落下",
        "分别结算命中与暴击"
      ]
    }
  },
  "hero:ember": {
    "main": {
      "name": "孤焰",
      "copy": "将灯火收藏在一枚小小的火弹里。",
      "mechanic": "远程单体，100%攻击伤害；蓄火额外回怒。",
      "status": "live",
      "motif": "fire",
      "palette": [
        "#ffe6a7",
        "#ff8743",
        "#872e35"
      ],
      "phases": [
        "杖头摇亮橙焰",
        "拳大的孤焰离杖",
        "落点爆开两圈火纸"
      ]
    },
    "passive": {
      "name": "蓄火",
      "copy": "每掷出一团火，炉心就更烫一分。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "fire",
      "palette": [
        "#ffe6a7",
        "#ff8743",
        "#872e35"
      ],
      "phases": [
        "袖口积一星火",
        "余火回绕身体",
        "满级火星飞向友军"
      ]
    },
    "skill": {
      "name": "弹焰",
      "copy": "火球着地后，会找到新的引火处。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "fire",
      "palette": [
        "#ffe6a7",
        "#ff8743",
        "#872e35"
      ],
      "phases": [
        "将火球压成紧实一团",
        "目标脚下火纸爆开",
        "满级余焰折向另一敌人"
      ]
    },
    "ult": {
      "name": "焚天",
      "copy": "抬杖引火，让天幕一同燃烧。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "fire",
      "palette": [
        "#ffe6a7",
        "#ff8743",
        "#872e35"
      ],
      "phases": [
        "火冠从双肩升起",
        "全场红纸火柱同升",
        "余烬收紧后再爆燃"
      ]
    }
  },
  "hero:paladin": {
    "main": {
      "name": "盾锋",
      "copy": "先立盾，再从盾缘送出剑锋。",
      "mechanic": "近战单体，100%攻击伤害。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#fff1bb",
        "#d7af60",
        "#765a32"
      ],
      "phases": [
        "抬盾藏剑",
        "金弧贴着盾沿斩出",
        "两枚短芒落地"
      ]
    },
    "passive": {
      "name": "铁誓",
      "copy": "伤害先撞上誓言，再撞上铠甲。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#fff1bb",
        "#d7af60",
        "#765a32"
      ],
      "phases": [
        "甲片遭击",
        "铁金盾纹短亮",
        "满级友军与骑士间拉出护线"
      ]
    },
    "skill": {
      "name": "裂日",
      "copy": "以盾为支点，劈出一线白昼。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "light",
      "palette": [
        "#fff1bb",
        "#d7af60",
        "#765a32"
      ],
      "phases": [
        "盾心积成圆日",
        "短剑衔着裂光击落",
        "日纹在被击敌人头顶熄灭"
      ]
    },
    "ult": {
      "name": "晨誓壁垒",
      "copy": "把黎明举成全队的盾墙。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#fff1bb",
        "#d7af60",
        "#765a32"
      ],
      "phases": [
        "盾上刻纹依次发亮",
        "每名友军前竖起金盾",
        "无敌时保留明亮外轮"
      ]
    }
  },
  "hero:gunslinger": {
    "main": {
      "name": "普通弹",
      "copy": "准星咬住目标，火光只闪一下。",
      "mechanic": "普通弹造成 100% 攻击力伤害，每次增加 15 点热量。",
      "status": "live",
      "motif": "shot",
      "palette": [
        "#f9d7a6",
        "#d28b50",
        "#6b4637"
      ],
      "phases": [
        "抬枪抵肩",
        "短促枪光与弹迹",
        "枪口留一缕淡烟"
      ]
    },
    "passive": {
      "name": "枪管过热",
      "copy": "枪管炽热时放慢节奏，等热气散去再开火。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "fire",
      "palette": [
        "#f9d7a6",
        "#d28b50",
        "#6b4637"
      ],
      "phases": [
        "枪管升温",
        "过热时枪口逸出热气",
        "冷却后恢复射速"
      ]
    },
    "skill": {
      "name": "快速飞弹",
      "copy": "银制弹头迎着护盾打出。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "shot",
      "palette": [
        "#f9d7a6",
        "#d28b50",
        "#6b4637"
      ],
      "phases": [
        "装上银制弹",
        "蓄力射出一发银制弹",
        "破盾弹迹消散"
      ]
    },
    "ult": {
      "name": "穿甲狙击",
      "copy": "瞄向最虚弱的敌人，一发穿甲弹留下重伤。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "shot",
      "palette": [
        "#f9d7a6",
        "#d28b50",
        "#6b4637"
      ],
      "phases": [
        "瞄准最虚弱的敌人",
        "单发穿甲弹射出",
        "目标留下重伤"
      ]
    }
  },
  "hero:frostmage": {
    "main": {
      "name": "冰棱",
      "copy": "从杖尖折下薄冰，送向敌人。",
      "mechanic": "远程单体，100%攻击伤害。",
      "status": "live",
      "motif": "ice",
      "palette": [
        "#e0f9ff",
        "#83cce8",
        "#406280"
      ],
      "phases": [
        "水汽绕杖尖凝白",
        "狭长冰棱飞出",
        "命中崩成冷蓝碎角"
      ]
    },
    "passive": {
      "name": "冰脉",
      "copy": "缩短霜术之间的空隙。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ice",
      "palette": [
        "#e0f9ff",
        "#83cce8",
        "#406280"
      ],
      "phases": [
        "杖柄浮出细霜纹",
        "冷却纹快速收紧",
        "满级入场杖尖立刻亮起"
      ]
    },
    "skill": {
      "name": "霜锁",
      "copy": "优先冻住最危险的锋刃。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ice",
      "palette": [
        "#e0f9ff",
        "#83cce8",
        "#406280"
      ],
      "phases": [
        "对危险目标投下霜点",
        "冰晶锁住目标",
        "冰纹退去后散成碎屑"
      ]
    },
    "ult": {
      "name": "永冬",
      "copy": "冬天同时落在每一名敌人脚下。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ice",
      "palette": [
        "#e0f9ff",
        "#83cce8",
        "#406280"
      ],
      "phases": [
        "杖下聚出霜环",
        "全场冰花同时爆开",
        "满级怒气光由冰壳中流尽"
      ]
    }
  },
  "hero:cleric": {
    "main": {
      "name": "圣言",
      "copy": "书页翻过一角，光便有了去处。",
      "mechanic": "远程单体，100%攻击伤害；滋养附带友军治疗。",
      "status": "live",
      "motif": "light",
      "palette": [
        "#fff4c6",
        "#c8c987",
        "#678a69"
      ],
      "phases": [
        "翻开书页",
        "手掌送出金白光羽",
        "目标身侧散落纸絮"
      ]
    },
    "passive": {
      "name": "滋养",
      "copy": "每一句圣言，也落在受伤的同伴身上。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#fff4c6",
        "#c8c987",
        "#678a69"
      ],
      "phases": [
        "书上系住一缕绿光",
        "细光落向最虚弱友军",
        "满级光丝同时散给全队"
      ]
    },
    "skill": {
      "name": "祷告",
      "copy": "捧起一页祈愿，交给最需要的人。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#fff4c6",
        "#c8c987",
        "#678a69"
      ],
      "phases": [
        "双掌合在书脊上",
        "一束暖光落向友军",
        "满级书页合成护盾"
      ]
    },
    "ult": {
      "name": "春日回响",
      "copy": "春日传遍全队，也接住一位倒下的人。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#fff4c6",
        "#c8c987",
        "#678a69"
      ],
      "phases": [
        "书页舒展成环",
        "新芽光纹依次落到友军",
        "满级复苏时一束光托起倒地角色"
      ]
    }
  },
  "hero:axeman": {
    "main": {
      "name": "劈斩",
      "copy": "重斧慢半拍，落势却不留空。",
      "mechanic": "近战单体，100%攻击伤害；凿痕施加易伤。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#f4c697",
        "#c87c51",
        "#754638"
      ],
      "phases": [
        "举斧蓄势",
        "赭色宽弧劈过",
        "碎纸落向脚边"
      ]
    },
    "passive": {
      "name": "凿痕",
      "copy": "斧头留下的不只是伤口，也是下一击的准线。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "mark",
      "palette": [
        "#f4c697",
        "#c87c51",
        "#754638"
      ],
      "phases": [
        "斧刃钉入",
        "裂痕在敌人身上分叉",
        "满级裂纹向相邻敌人爬开"
      ]
    },
    "skill": {
      "name": "山崩",
      "copy": "斧口砸进地面，连目标脚下也一并松动。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "quake",
      "palette": [
        "#f4c697",
        "#c87c51",
        "#754638"
      ],
      "phases": [
        "斧柄向后压低",
        "赭石裂缝沿地击中目标",
        "碎片与眩晕印落下"
      ]
    },
    "ult": {
      "name": "碎城",
      "copy": "用刃破墙，以墙的碎片护住自己。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "quake",
      "palette": [
        "#f4c697",
        "#c87c51",
        "#754638"
      ],
      "phases": [
        "抬斧露出暗红刃腹",
        "冲击从目标中心扩散",
        "满级残片在自身周围拼成甲"
      ]
    }
  },
  "hero:swordsman": {
    "main": {
      "name": "斜切",
      "copy": "剑口斜落，留一条干净的淡青折痕。",
      "mechanic": "近战单体，100%攻击伤害；剑意叠层会强化这次伤害。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e2f4ff",
        "#9cb5c9",
        "#455b76"
      ],
      "phases": [
        "横腕立刃",
        "淡蓝斜线割开",
        "刃痕折返消散"
      ]
    },
    "passive": {
      "name": "剑意",
      "copy": "每过一招，剑锋更知道往哪去。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e2f4ff",
        "#9cb5c9",
        "#455b76"
      ],
      "phases": [
        "剑柄浮一枚层纹",
        "叠层沿剑脊推进",
        "满层时白线贯通剑尖"
      ]
    },
    "skill": {
      "name": "飞白",
      "copy": "剑光一过，留白便成了第二道锋。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e2f4ff",
        "#9cb5c9",
        "#455b76"
      ],
      "phases": [
        "剑尖骤然定住",
        "白锋切开一道窄线",
        "满级第二线重合"
      ]
    },
    "ult": {
      "name": "归鞘",
      "copy": "斩声最轻时，剑已经归鞘。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#e2f4ff",
        "#9cb5c9",
        "#455b76"
      ],
      "phases": [
        "压剑入低位",
        "冷白一线掠过目标",
        "击杀后墨蓝剑纹回流"
      ]
    }
  },
  "hero:druid": {
    "main": {
      "name": "棘刺",
      "copy": "折下一枚木刺，随绿风送出。",
      "mechanic": "远程单体，100%攻击伤害；叶衣附带护盾。",
      "status": "live",
      "motif": "root",
      "palette": [
        "#e2f1ad",
        "#a8b966",
        "#536b43"
      ],
      "phases": [
        "杖头卷叶聚紧",
        "木刺沿绿线飞出",
        "落点展开小刺瓣"
      ]
    },
    "passive": {
      "name": "叶衣",
      "copy": "每发出一枚棘刺，便有一层叶片替你挡风。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#e2f1ad",
        "#a8b966",
        "#536b43"
      ],
      "phases": [
        "杖尾生叶",
        "叶片沿身侧合衣",
        "满级多一片叶飞向友军"
      ]
    },
    "skill": {
      "name": "藤缚",
      "copy": "脚下的藤比抬起的刃更快。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "root",
      "palette": [
        "#e2f1ad",
        "#a8b966",
        "#536b43"
      ],
      "phases": [
        "杖尖向敌方下点",
        "根须从地面扣住目标",
        "束缚松开时藤梢散去"
      ]
    },
    "ult": {
      "name": "常青",
      "copy": "不求一瞬痊愈，只让四息绿意仍在。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#e2f1ad",
        "#a8b966",
        "#536b43"
      ],
      "phases": [
        "树冠由杖顶展开",
        "友军依次泛四次绿光",
        "满级每跳落下一片盾叶"
      ]
    }
  },
  "hero:bard": {
    "main": {
      "name": "拨弦",
      "copy": "拨过一根弦，送走一个清亮的音。",
      "mechanic": "远程单体，100%攻击伤害；余音每两次普攻触发。",
      "status": "live",
      "motif": "music",
      "palette": [
        "#ede5fa",
        "#ba9ad0",
        "#634e89"
      ],
      "phases": [
        "指尖提弦",
        "音符沿细曲线飞出",
        "小音点在命中处散开"
      ]
    },
    "passive": {
      "name": "余音",
      "copy": "第二拍不消散，专落到最疲惫的人身上。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#ede5fa",
        "#ba9ad0",
        "#634e89"
      ],
      "phases": [
        "留住第一拍淡紫余光",
        "第二拍折向虚弱友军",
        "满级亮金音点回转"
      ]
    },
    "skill": {
      "name": "鼓舞",
      "copy": "把主旋律交给全队最锋利的一人。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "music",
      "palette": [
        "#ede5fa",
        "#ba9ad0",
        "#634e89"
      ],
      "phases": [
        "双弦一同拉紧",
        "高音飞向最强队友",
        "满级和声扩向全队"
      ]
    },
    "ult": {
      "name": "群星和声",
      "copy": "群星合奏时，每个人都能接回自己的节拍。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "music",
      "palette": [
        "#ede5fa",
        "#ba9ad0",
        "#634e89"
      ],
      "phases": [
        "以三枚星音铺出曲谱",
        "和弦笼住全体友军",
        "光谱在增益期尾部淡去"
      ]
    }
  },
  "hero:nightwatch": {
    "main": {
      "name": "灯杖击",
      "copy": "让长灯不只是照路，也能击退近身者。",
      "mechanic": "近战单体，100%攻击伤害。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#fbeab2",
        "#cc955f",
        "#674b47"
      ],
      "phases": [
        "收灯杖在肩侧",
        "暖光与杖头一同扫出",
        "灯后拖出短烟纸"
      ]
    },
    "passive": {
      "name": "不眠",
      "copy": "第三次杖响之后，灯火立成护障。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#fbeab2",
        "#cc955f",
        "#674b47"
      ],
      "phases": [
        "两次灯影先后浮起",
        "第三拍灯火铺成一圈盾",
        "满级头顶震出眩晕音环"
      ]
    },
    "skill": {
      "name": "鸣钟",
      "copy": "一声警钟，叫敌人的目光转过来。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "totem",
      "palette": [
        "#fbeab2",
        "#cc955f",
        "#674b47"
      ],
      "phases": [
        "灯砸出一声钟",
        "橙金声纹锁定敌人",
        "满级第二圈向全体扩散"
      ]
    },
    "ult": {
      "name": "长夜禁行",
      "copy": "举灯画一道线，近处的敌人不得再进。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "quake",
      "palette": [
        "#fbeab2",
        "#cc955f",
        "#674b47"
      ],
      "phases": [
        "提灯压入暗地",
        "橙光环由自身震开",
        "满级边光转为持续护盾"
      ]
    }
  },
  "hero:captain": {
    "main": {
      "name": "浪斩",
      "copy": "短刀落下，像侧浪拍过船舷。",
      "mechanic": "近战单体，100%攻击伤害。",
      "status": "live",
      "motif": "blade",
      "palette": [
        "#d4f7e5",
        "#75b9b6",
        "#40566d"
      ],
      "phases": [
        "刀收在腰际",
        "青灰潮弧扫出",
        "边沿化作两片水沫纸"
      ]
    },
    "passive": {
      "name": "稳舵",
      "copy": "船身再斜，掌舵的人也不退。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#d4f7e5",
        "#75b9b6",
        "#40566d"
      ],
      "phases": [
        "敌招近身",
        "脚下亮稳舵水印",
        "半血时舵环收得更紧"
      ]
    },
    "skill": {
      "name": "抛锚",
      "copy": "把锚抛向敌人，让整片近处都为之一沉。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "quake",
      "palette": [
        "#d4f7e5",
        "#75b9b6",
        "#40566d"
      ],
      "phases": [
        "收紧锚索",
        "锚头落地溅起青浪",
        "锚环扣住眩晕目标"
      ]
    },
    "ult": {
      "name": "破浪号令",
      "copy": "一句号令，让全队站得比潮水更稳。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#d4f7e5",
        "#75b9b6",
        "#40566d"
      ],
      "phases": [
        "举刀发令",
        "青蓝浪墙沿友方展开",
        "满级反向一浪压向敌方"
      ]
    }
  },
  "hero:alchemist": {
    "main": {
      "name": "试剂弹",
      "copy": "试剂瓶离手的一瞬，开始变色。",
      "mechanic": "短距远程单体，100%攻击伤害；回流另向友军回怒。",
      "status": "live",
      "motif": "vial",
      "palette": [
        "#f4e9a2",
        "#b8a75e",
        "#4a725c"
      ],
      "phases": [
        "掂起小瓶",
        "瓶身沿浅弧旋转",
        "落处绽出草黄溅点"
      ]
    },
    "passive": {
      "name": "回流",
      "copy": "把反应里多出来的一股力交给同伴。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "vial",
      "palette": [
        "#f4e9a2",
        "#b8a75e",
        "#4a725c"
      ],
      "phases": [
        "瓶口剩一缕黄绿液滴",
        "液滴逆流到缺怒友军",
        "满级金边短闪"
      ]
    },
    "skill": {
      "name": "凝胶瓶",
      "copy": "打碎一瓶凝胶，敌人的动作也随之变钝。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "vial",
      "palette": [
        "#f4e9a2",
        "#b8a75e",
        "#4a725c"
      ],
      "phases": [
        "拔塞摇瓶",
        "凝胶溅开后包裹目标",
        "满级溅圈裹住相邻敌人"
      ]
    },
    "ult": {
      "name": "金色蒸馏",
      "copy": "把反应提炼成一阵可借给全队的金雾。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "vial",
      "palette": [
        "#f4e9a2",
        "#b8a75e",
        "#4a725c"
      ],
      "phases": [
        "两瓶液体汇入一只金瓶",
        "金色蒸气散开至全队",
        "满级蒸雾外圈掠向敌方"
      ]
    }
  },
  "hero:blossom": {
    "main": {
      "name": "花针",
      "copy": "花苞向前一点，细针便从粉雾里穿出。",
      "mechanic": "远程单体，100%攻击伤害；萎香追加易伤。",
      "status": "live",
      "motif": "petal",
      "palette": [
        "#ffe2ec",
        "#d991b4",
        "#794e75"
      ],
      "phases": [
        "花梗前摇",
        "一枚花针越过粉雾",
        "针尾碎瓣落地"
      ]
    },
    "passive": {
      "name": "萎香",
      "copy": "香气留得比花针更久。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "mark",
      "palette": [
        "#ffe2ec",
        "#d991b4",
        "#794e75"
      ],
      "phases": [
        "花针命中后留一点色",
        "花粉印在目标身上绽开",
        "满级清亮花瓣回落友方"
      ]
    },
    "skill": {
      "name": "荆花",
      "copy": "让荆花去找血量最饱满的敌人。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "petal",
      "palette": [
        "#ffe2ec",
        "#d991b4",
        "#794e75"
      ],
      "phases": [
        "花中长出细刺",
        "刺瓣弹向指定敌人",
        "满级场上敌人同时留印"
      ]
    },
    "ult": {
      "name": "百花归梦",
      "copy": "一场梦让友军复苏生机，让敌人更脆弱。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#ffe2ec",
        "#d991b4",
        "#794e75"
      ],
      "phases": [
        "合拢翼尖抱住花蕊",
        "两股花潮分开治疗与易伤",
        "满级一枚大花落向最虚弱友军"
      ]
    }
  },
  "hero:witchdoctor": {
    "main": {
      "name": "灵火",
      "copy": "杖中藏着一盏只认灵魂的冷火。",
      "mechanic": "远程单体，100%攻击伤害；汲魂将实际伤害转为治疗。",
      "status": "live",
      "motif": "totem",
      "palette": [
        "#d7f8db",
        "#78b7a7",
        "#426660"
      ],
      "phases": [
        "杖头捻出蓝绿火芯",
        "冷焰沿短尾飞行",
        "碎图腾点在落处"
      ]
    },
    "passive": {
      "name": "汲魂",
      "copy": "留下伤口，再从伤口里取回一缕生机。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#d7f8db",
        "#78b7a7",
        "#426660"
      ],
      "phases": [
        "命中点亮细魂线",
        "魂线折返友方",
        "满级分出第二缕"
      ]
    },
    "skill": {
      "name": "缄魂",
      "copy": "先封住怒气最盛的那一张嘴。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "totem",
      "palette": [
        "#d7f8db",
        "#78b7a7",
        "#426660"
      ],
      "phases": [
        "图腾标出怒气最高者",
        "灵火扣住目标",
        "满级怒气火被图腾吞回"
      ]
    },
    "ult": {
      "name": "回魂鼓",
      "copy": "低鼓唤回同伴，也盖过敌人的怒火。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "heal",
      "palette": [
        "#d7f8db",
        "#78b7a7",
        "#426660"
      ],
      "phases": [
        "铜绿鼓纹蓄气",
        "两束回魂火投向友军",
        "最后一圈鼓声晕眩敌人"
      ]
    }
  },
  "hero:tinkerer": {
    "main": {
      "name": "铆钉",
      "copy": "用手边的工具，砸中没来得及闪开的人。",
      "mechanic": "远程单体，100%攻击伤害；当前出手立绘为掷扳手。",
      "status": "live",
      "motif": "tool",
      "palette": [
        "#f2d59e",
        "#bc9168",
        "#6a6054"
      ],
      "phases": [
        "调转手中扳手",
        "工具沿短弧旋转",
        "命中震落铜色小铆片"
      ]
    },
    "passive": {
      "name": "补片",
      "copy": "每两次出击，就能腾出一片材料补给友军。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#f2d59e",
        "#bc9168",
        "#6a6054"
      ],
      "phases": [
        "零件在腰包中对齐",
        "铜片拼向虚弱友军",
        "满级回片护住巧匠"
      ]
    },
    "skill": {
      "name": "棘轮夹",
      "copy": "地面上一合一响，就是一只锁足的机关。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "tool",
      "palette": [
        "#f2d59e",
        "#bc9168",
        "#6a6054"
      ],
      "phases": [
        "齿轮张开棘齿",
        "扳机咬合目标",
        "满级副轮卡住另一人"
      ]
    },
    "ult": {
      "name": "折叠城垒",
      "copy": "一叠薄板展开，转眼立成护城墙。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "ward",
      "palette": [
        "#f2d59e",
        "#bc9168",
        "#6a6054"
      ],
      "phases": [
        "放下紧扣的折板",
        "多块护板逐格展开",
        "满级榫点亮起减伤外框"
      ]
    }
  },
  "hero:stormcaller": {
    "main": {
      "name": "风刃",
      "copy": "杖头卷风成线，抛一片薄刃过去。",
      "mechanic": "远程单体，100%攻击伤害；第三击由积风强化。",
      "status": "live",
      "motif": "wind",
      "palette": [
        "#e9f3ff",
        "#a6c9e7",
        "#626b99"
      ],
      "phases": [
        "金螺旋收拢气流",
        "薄刃沿细半弧飞出",
        "风线掠过目标散开"
      ]
    },
    "passive": {
      "name": "积风",
      "copy": "两道风留在杖头，第三道一起推出去。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "wind",
      "palette": [
        "#e9f3ff",
        "#a6c9e7",
        "#626b99"
      ],
      "phases": [
        "首次细纹在杖端转动",
        "第三拍风刃突然加厚",
        "满级余风扣住敌人"
      ]
    },
    "skill": {
      "name": "逆卷",
      "copy": "一股回卷的风，把目标周边也拖进来。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "storm",
      "palette": [
        "#e9f3ff",
        "#a6c9e7",
        "#626b99"
      ],
      "phases": [
        "杖尖反向拧风",
        "近处敌人一同被逆风卷住",
        "满级怒气光随风抽离"
      ]
    },
    "ult": {
      "name": "暴风之眼",
      "copy": "风眼越安静，外沿掀起的风就越急。",
      "mechanic": "现役机制与倍率从战斗规则读取。",
      "status": "live",
      "motif": "storm",
      "palette": [
        "#e9f3ff",
        "#a6c9e7",
        "#626b99"
      ],
      "phases": [
        "淡蓝风眼旋开留白",
        "外沿风浪越过全体敌人",
        "满级凝为一束劈向最强存活敌人"
      ]
    }
  }
};
if(typeof module!=='undefined')module.exports=PaperHeroSkills;

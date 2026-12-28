# 引擎、库与框架

下面是一份游戏引擎、库与框架的清单，让你在挑平台时能有依据地做决定，或者干脆试一试。

对每一个候选的引擎或框架，除了简短介绍，你还会看到下面这几个小节：

- **官网：** 这里给出引擎／框架／库官方网站的链接；
- **许可证：** 这里说明产品是可以免费使用、需要付费，还是处在两者之间的某种状况；
- **语言绑定：** 这张表告诉你该产品是否支持那些常见编程语言中的某一种，另外还有：
    - **专用语言：** 这类引擎／框架使用自己的脚本语言，通常比通用语言好学。你可能需要先学它；
    - **可视化编程：** 这类产品使用「可视化脚本」（无代码）范式，你通常靠有向图和节点，不写代码就能给自己的游戏编程。
- **平台兼容性：** 这一项告诉你该产品能不能打到你的目标上，也就是能把游戏发布到哪些平台，比如 Linux、Windows，甚至通过 HTML5 发到网页上；

## 通用

通用引擎是基础型的框架，让你能做出任何想做的游戏，不被某个特定类型捆住。这些工具给你最大的自由度，但掌握起来也会难一点。

* * * * * * * * * *

### Axys

**官网：** <https://github.com/axys1/axys>

**许可证：** 开源

在 Cocos2d-x 的生产方决定转去做更新的产品之后，Axys 立志成为这个引擎一次彻底的 fork 与重构。它的目标是在所有平台上支持 OpenAL，并使用更现代的 C++ 特性。

**语言绑定：** C++、Lua。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### Cocos2d-x / Cocos Creator 引擎

**官网：** <https://www.cocos.com/>

**许可证：** 混合：代码是开源的，但涉及多种不同的许可证

Cocos 是一套工具与引擎，让你能编写自己的游戏。它同时支持 2D 与 3D 游戏，并提供了做游戏所需的所有基础功能，比如渲染、音频、物理和用户输入。

生产方目前在开发新的迭代版本 Cocos Creator，但 Cocos2d-x 仍然可用，并且被认为是一个很成熟的项目。如果你担心它会被放弃，可以看看 Axys

**语言绑定：** C++、Lua、Javascript。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### ENIGMA

**官网：** <https://enigma-dev.org/docs/Wiki/ENIGMA>

**许可证：** 开源

ENIGMA（Extensible Non-Interpreted Game Maker Augmentation）是一个从 Game Maker 派生出来的环境，但随着时间推移，它走上了和对家不同的路线：它把自己那门语言（EDL）编译成 C++，也允许你接上 C++ 的模板和函数。

ENIGMA 的许可证是 GPL3，附带一项特别豁免，允许你销售用这套软件做出的产品。

**语言绑定：** C++、专用语言（EDL）、可视化编程

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### Game Maker Studio 工具包

**官网：** <https://www.yoyogames.com/gamemaker>

**许可证：** 付费

Game Maker Studio 是市面上最简单的游戏制作工具包之一，但这不代表它不强大。事实上，近年最有名的游戏之一就是用它的：《Undertale》。

它使用自己的脚本语言，也用上了一些可视化工具包。

Game Maker Studio 是商业软件，受自己的 EULA 约束；这里列出来只是为了让清单完整。

**语言绑定：** 专用语言（GML）、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### GDevelop

**官网：** <https://gdevelop-app.com/>

**许可证：** 开源

GDevelop 是一个开源的游戏制作工具包，主要基于可视化编程；它还支持用 JavaScript 编写游戏中的部分逻辑，也支持 JSON 与 HTTP 请求。GDevelop 还能导出到 Android 与 Facebook Instant Games，也能导出到 iOS 和基于网页的平台。

GDevelop 以 MIT 许可证分发（不过名称和徽标受版权保护），而主许可证文件又会指向各个文件夹里其他的许可证文件。所以想看更多信息，最好去翻一翻 GitHub 仓库。

**语言绑定：** JavaScript、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### GLFW

**官网：** <https://www.glfw.org/>

**许可证：** 开源

GLFW 是一个面向 OpenGL、OpenGL ES 与 Vulkan 的开源库，可以创建窗口、上下文与绘图表面，也能接收输入和事件。它是用 C 写的。

GLFW 以 ZLib/png 许可证分发，商用与个人使用都允许，闭源和开源的情形也都允许。

**语言绑定：** C++、C、C#、Go、Java、Python、Ruby、Lua、Rust。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### Godot

**官网：** <https://godotengine.org/>

**许可证：** 开源

Godot 是一个功能齐备的引擎，采用基于节点的做法，支持用多种方式给自己的游戏编程，2D 与 3D 都涵盖，包括它自己的语言（GDScript）和可视化脚本。

Godot 目前以 MIT 许可证分发；至于你可能需要了解的其他各项许可证，应该去看 Godot 文档里的 Legal 一节。

**语言绑定：** C++、C#、专用语言（GDScript）、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### Gosu

**官网：** <https://www.libgosu.org/>

**许可证：** 开源

Gosu 是一个 2D 游戏开发库，专门面向短周期的游戏开发比赛（game jam）和原型制作。它很轻，依赖也少。

这个库以 MIT 许可证分发，那是一份非常宽松的许可证。

**语言绑定：** Ruby、C++。

**平台兼容性：** Windows、Linux、Mac OS、iOS。

* * * * * * * * * *

### Löve

**官网：** <http://love2d.org/>

**许可证：** 开源

Löve 是一个基于 Lua 的游戏制作框架，文档十分齐全，还提供了一些抽象层，能在游戏开发中帮上忙。

Löve 以 ZLib/png 许可证分发，商用与个人使用都允许，闭源和开源的情形也都允许。

**语言绑定：** Lua。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android。

* * * * * * * * * *

### microStudio

**官网：** <http://microstudio.dev/>

**许可证：** 开源

microStudio 是一个免费、开源的在线游戏引擎，也是一个学习和练习编程的平台。

**语言绑定：** Microscript、Lua、Javascript、Python。

**平台兼容性：** Windows、Linux、Mac OS、Android、Web。

* * * * * * * * * *

### MonoGame

**官网：** <http://www.monogame.net/>

**许可证：** 开源

MonoGame 是 XNA 4 的开源移植，让习惯微软 XNA 框架的人能把自己的游戏移植到其他平台，也能从零开始做新游戏。很多游戏都用这个框架，其中最出名的一个是《星露谷物语》。

MonoGame 采用混合许可证分发：Microsoft Public License + MIT License。许可证最好还是你自己去项目的 GitHub 页面上确认一遍。

**语言绑定：** C#。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### olcPixelGameEngine

**官网：** <https://github.com/OneLoneCoder/olcPixelGameEngine>

**许可证：** 开源

这是 javidx9（也叫 OneLoneCoder）写的小框架，用在像素绘制和用户界面上；它只有一个头文件，所以极轻，功能却又很丰富。

**语言绑定：** C++、C、C#、Java、Lua、Rust。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### SDL

**官网：** <https://www.libsdl.org/>

**许可证：** 开源

SDL（Simple DirectMedia Layer）是制作多媒体应用和电子游戏最有名的库之一。

SDL 以 ZLib 许可证分发，商用与个人使用都允许，闭源和开源的情形也都允许。上面列出的那些「可用」语言里，很多是通过扩展来兼容的。

至于 1.2 及更早的 SDL 版本，则改以 GNU LGPL 许可证分发，那份许可证更复杂，可能需要法律专家来分析。

**语言绑定：** C++、C、C#、Go、Python、Lua、Rust。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### SFML

**官网：** <https://www.sfml-dev.org/>

**许可证：** 开源

SFML（Simple Fast Multimedia Library）是一个专用于创建多媒体应用（不限于电子游戏）的库，为系统的各个组件提供简单的接口。

SFML 以 ZLib/png 许可证分发，商用与个人使用都允许，闭源和开源的情形也都允许。

**语言绑定：** C++、C、C#、Go、Java、Python、Ruby、Rust。

**平台兼容性：** Windows、Linux、Mac OS、iOS\*、Android\*。

\*：目前在开发中

* * * * * * * * * *

## 特定类型

有时候你不需要现有的全部工具才能做出自己的游戏；有时候你希望自己的冒险符合某些相当通行的标准，别偏离太远。特定类型的引擎让你既能扔掉通用引擎的复杂度，也能扔掉它的自由度，从而更轻松地做出自己的冒险。

这类引擎让你把精力更多放在游戏的内容上，而不是浪费时间死磕代码。

* * * * * * * * * *

### EasyRPG

**官网：** <https://easyrpg.org/>

**许可证：** 开源

EasyRPG 是一个专注角色扮演游戏（RPG）的开发环境，力求与更老的 RPG Maker 2000/2003 保持兼容。

**语言绑定：** 专用语言、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### O.H.R.RPG.C.E.

**官网：** <http://rpg.hamsterrepublic.com/ohrrpgce/About>

**许可证：** 开源

「Official Hamster Republic Role Playing Game Construction Engine」这个工具让你做出 NES/SNES/GBA 上《最终幻想》那种风格的 RPG。它主要以可视化编程为主，但也自带一门自定义脚本语言，供更进阶的用法。

**语言绑定：** 专用语言、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、Android。

* * * * * * * * * *

### OpenBOR

**官网：** <https://github.com/DCurrent/openbor>

**许可证：** 开源

OpenBOR 是一个横版卷轴引擎的开源实现（这类引擎最出名的是《怒之铁拳》或《快打旋风》那种清版格斗）。它的社区很活跃，尽管发布频率不高。

**语言绑定：** C

**平台兼容性：** Windows、Linux、Android。

* * * * * * * * * *

### Ren'Py

**官网：** <https://www.renpy.org/>

**许可证：** 开源

Ren'Py 是一个用来做视觉小说和生活模拟游戏的引擎。它有自己专用的脚本语言，也能在更进阶的场合使用 Python。

用这个引擎做出的视觉小说、游戏和其他作品已超过 4000 部。

**语言绑定：** 专用语言、Python。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### RPG Maker

**官网：** <https://www.rpgmakerweb.com/>

**许可证：** 付费

RPG Maker 大概是制作俯视 RPG 最有名的引擎，用它的游戏通常剧情分量很重。

**语言绑定：** Ruby（从 RPG Maker XP 到 RPG Maker Vx Ace）、JavaScript（从 RPG Maker MV 起）、专用语言、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### RPG Paper Maker 引擎

**官网：** <http://rpg-paper-maker.com/>

**许可证：** 开源。对非商业项目免费，商业使用需支付一次性费用。

RPG Paper Maker 是一个能用 2D 精灵做出 3D 角色扮演游戏的引擎，走的正是著名「纸片马里奥」系列的风格。

它既能做日式 RPG，也能做动作 RPG 和战术 RPG，还有其他种类；它支持可视化编程，并用 JavaScript 实现更进阶的功能。

**语言绑定：** 可视化编程、JavaScript。

**平台兼容性：** Windows、Linux、Mac OS 与 Web。

* * * * * * * * * *

### Stratagus

**官网：** <https://github.com/Wargus/stratagus>

**许可证：** 开源

Stratagus 是一个开源的即时战略引擎，《魔兽争霸 II》的 Wargus 模组就是靠它做的。它用 Lua 语言写脚本。

**语言绑定：** Lua。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

## 3D 引擎

有时候你可能想上点档次的，用 3D 引擎来做自己的 2D 游戏（比如《恶魔城：月下夜想曲》就用上了 PlayStation 的一些 3D 能力）。不管是想要 3D 背景、做 2.5D 游戏，还是做粒子效果，用 3D 引擎做 2D 游戏都没有任何问题。

* * * * * * * * * *

### IRRlicht

**官网：** <http://irrlicht.sourceforge.net/>

**许可证：** 开源

IRRlicht 是一个用 C++ 写的 3D 引擎（意思是它只做 3D 渲染），目标是高性能。

IRRlicht 以 ZLib/png 许可证分发，商用与个人使用都允许，闭源和开源的情形也都允许。

**语言绑定：** C++、C#、Java、Python、Ruby。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### Ogre3D

**官网：** <https://www.ogre3d.org/>

**许可证：** 开源

Ogre3D 是一个开源的 3D 图形引擎（它只用于渲染 3D 图形）。

Ogre3D 有两个版本：1.x 版以 GNU LGPL 许可证分发，更新的 2.x 版则以更宽松的 MIT 许可证分发。

**语言绑定：** C++、C#、Java、Python、Ruby。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### Panda3D

**官网：** <https://www.panda3d.org/>

**许可证：** 开源

Panda3D 是一个完整、开源的 3D 游戏引擎。

Panda3D 本身以修改版 BSD 许可证分发，非常宽松，但它把许多以不同许可证发布的第三方库聚在了一起。建议去手册的许可证一节查看更多信息。

**语言绑定：** C++、Python。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### Unity 3D

**官网：** <https://unity.com/>

**许可证：** 个人使用免费 + 商业项目需付费版本

Unity 大概是用得最多的 3D 引擎之一，既用来做电子游戏，也用来做其他利用其 3D 能力的项目（比如基于 VR/AR 的项目）。它使用 C# 编程语言。

Unity 是专有引擎，以专有许可证分发，另外提供免费版。

**相关语言绑定：** C#。

**平台兼容性：** Windows、Linux、Mac OS、iOS、Android 与 Web。

* * * * * * * * * *

### UPBGE

**官网：** <https://upbge.org/>

**许可证：** 开源

从 2018 年起，Blender 不再自带游戏引擎了。UPBGE 是一个把这个功能找回来的项目，它构建在较新的 Blender 版本之上，还多做了不少东西。

**语言绑定：** Python、专用语言、可视化编程。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

## 幻想主机

如果你想挑战自己，或者觉得「选择太多也是负担」（这确实是个真问题，「权力太大」会妨碍创造力），你可以在一台幻想主机上做点小游戏（或者不那么小的）：幻想主机是一种软件，它假装自己是某个年代的主机，并遵守一些人为设定的限制。

* * * * * * * * * *

### MEG4

**官网：** <https://gitlab.com/bztsrc/meg4>

**许可证：** 开源

幻想主机里的「Amiga」。它的功能比其他幻想主机更多：320x200（DOS）分辨率、256 色、4 声道音轨器音乐，以及 1024 个 8x8 像素的精灵。

它的程序存放在「软盘」里，而这些软盘可以就是一张附带额外数据的 PNG 图片。

**语言绑定：** ANSI C、Basic、汇编、Lua。

**平台兼容性：** Windows、Linux。

* * * * * * * * * *

### Pico-8

**官网：** <https://lexaloffle.itch.io/pico-8>

**许可证：** 商业

这大概是最有名的幻想主机：128x128 像素的分辨率、取自预定义色板的 16 种颜色、4 声道声音，以及 8x8 像素的精灵。

它自带代码编辑器、精灵编辑器、音轨器，甚至还有一个卡带浏览器（叫「Splore」），可以下载并游玩别人做的卡带。

**语言绑定：** Lua。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### Pyxel

**官网：** <https://github.com/kitao/pyxel>

**许可证：** 开源

一个稍微更强一点、用 Python 编程的 Pico-8。它有 256x256 像素的分辨率、取自预定义色板的 16 种颜色，以及 4 声道配乐。

它自带精灵编辑器和音乐编辑器。

**语言绑定：** Python。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### TIC-80

**官网：** <http://tic80.com/>

**许可证：** 开源

规格上与 Pico-8 相似，但采用 240x136 像素的宽屏分辨率；它自带代码编辑器、音乐编辑器／音轨器，以及精灵编辑器和地图编辑器。

**语言绑定：** Lua。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

### WASM4

**官网：** <https://wasm4.org/>

**许可证：** 开源

假如有一台主机，功能非常接近过去某台著名的掌机，却带着现代的多人联网代码，会怎么样？WASM4 大概就是那台主机。

它有 160x160 像素的分辨率、4 种颜色、4 声道音频（2 个脉冲波、1 个三角波、1 个噪声），以及对编程语言**极其庞大**的支持。

**语言绑定：** 任何能编译到 WebAssembly 的编程语言（C、C++、Go、Odin、Zig、Rust……）。

**平台兼容性：** Windows、Linux、Mac OS。

* * * * * * * * * *

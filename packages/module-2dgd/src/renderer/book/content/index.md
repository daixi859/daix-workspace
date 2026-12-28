# 2D 游戏开发：从零到一

《2D Game Development: From Zero to Hero》的中文全译，按原书顺序收录全部 153 节。它和本站的交互章节互补：
章节让你先在画布上看见现象，这里则是那本可以坐下来从头读到尾的书。

建议的读法是顺着往下读：每页页尾的「下一篇」会带你往下走，书末接上速查表。想按主题跳读，就看下面的分部目录。

> **注意**
> 
> 译文用于教学，代码清单按原书 JavaScript 版原样收录（含原书已有的伪代码写法与勘误），
> 需要可运行的实现请回到本站的交互章节。原书 © 2019–2026 The "2D Game Development: From Zero to Hero contributors"，CC BY-NC-SA 4.0。

## 前言

- 序1　[前言](#/book/p1-foreword)
- 序2　[引言](#/book/p1-introduction)

## 第一部分：基础

- 1.1　[游戏开发背后的数学](#/book/p2-maths-introduction)
- 1.2　[向量](#/book/p2-maths-vectors)
- 1.3　[几何](#/book/p2-maths-geometry)
- 1.4　[矩阵](#/book/p2-maths-matrices)
- 1.5　[三角学](#/book/p2-maths-trigonometry)
- 1.6　[变换矩阵](#/book/p2-maths-transformation-matrices)
- 1.7　[概率基础](#/book/p2-maths-probability)
- 1.8　[计算机科学基础](#/book/p2-computersciencefundamentals-introduction)
- 1.9　[数字表示法](#/book/p2-computersciencefundamentals-number-representations)
- 1.10　[逻辑基础](#/book/p2-computersciencefundamentals-logic)
- 1.11　[算法](#/book/p2-computersciencefundamentals-algorithms)
- 1.12　[编程语言](#/book/p2-computersciencefundamentals-programming-languages)
- 1.13　[计算机并不精确](#/book/p2-computersciencefundamentals-intrinsic-issues)
- 1.14　[估算算法的复杂度](#/book/p2-computersciencefundamentals-estimating-complexity)
- 1.15　[用卡诺图简化条件式](#/book/p2-computersciencefundamentals-karnaugh-maps)
- 1.16　[面向对象编程](#/book/p2-computersciencefundamentals-oop)
- 1.17　[阅读 UML 图](#/book/p2-computersciencefundamentals-uml)
- 1.18　[泛型编程](#/book/p2-computersciencefundamentals-data-structures-introduction)
- 1.19　[基本数据结构](#/book/p2-computersciencefundamentals-data-structures-basic-structures)
- 1.20　[高级数据结构](#/book/p2-computersciencefundamentals-data-structures-advanced-structures)
- 1.21　[等价与同一性](#/book/p2-computersciencefundamentals-extras)
- 1.22　[开发者体验（DX/DevEx）](#/book/p2-computersciencefundamentals-devex)
- 1.23　[游戏设计词典](#/book/p2-game-design-dictionary)

## 第二部分：项目管理

- 2.1　[项目管理入门与一些建议](#/book/p3-basics-introduction)
- 2.2　[游戏设计与开发中的角色](#/book/p3-basics-figures-of-gamedev)
- 2.3　[一些通用建议](#/book/p3-basics-general-tips)
- 2.4　[常见错误与陷阱](#/book/p3-basics-common-errors)
- 2.5　[软件生命周期模型](#/book/p3-basics-lifecycle-models)
- 2.6　[版本控制](#/book/p3-basics-version-control)
- 2.7　[度量指标与仪表盘](#/book/p3-basics-metrics-dashboards)
- 2.8　[怎么写游戏设计文档](#/book/p3-gdd)

## 第三部分：游戏开发基础

- 3.1　[游戏主循环](#/book/p4-gameloop)
- 3.2　[碰撞检测与碰撞响应](#/book/p4-collisiondetection-introduction)
- 3.3　[精筛阶段碰撞检测：真的撞上了吗？](#/book/p4-collisiondetection-narrow-phase-introduction)
- 3.4　[两个点之间的碰撞](#/book/p4-collisiondetection-narrow-phase-point-point)
- 3.5　[点与圆之间的碰撞](#/book/p4-collisiondetection-narrow-phase-point-circle)
- 3.6　[两个圆之间的碰撞](#/book/p4-collisiondetection-narrow-phase-circle-circle)
- 3.7　[两个轴对齐矩形之间的碰撞（AABB）](#/book/p4-collisiondetection-narrow-phase-aabb)
- 3.8　[直线／点碰撞](#/book/p4-collisiondetection-narrow-phase-line-point)
- 3.9　[直线／圆碰撞](#/book/p4-collisiondetection-narrow-phase-line-circle)
- 3.10　[点／矩形碰撞](#/book/p4-collisiondetection-narrow-phase-point-rectangle)
- 3.11　[点／三角形碰撞](#/book/p4-collisiondetection-narrow-phase-point-triangle)
- 3.12　[圆／矩形碰撞](#/book/p4-collisiondetection-narrow-phase-circle-rectangle)
- 3.13　[直线／直线碰撞](#/book/p4-collisiondetection-narrow-phase-line-line)
- 3.14　[直线／矩形碰撞](#/book/p4-collisiondetection-narrow-phase-line-rectangle)
- 3.15　[点／多边形碰撞](#/book/p4-collisiondetection-narrow-phase-point-polygon)
- 3.16　[圆／多边形碰撞](#/book/p4-collisiondetection-narrow-phase-circle-polygon)
- 3.17　[直线／多边形碰撞](#/book/p4-collisiondetection-narrow-phase-line-polygon)
- 3.18　[多边形／多边形碰撞](#/book/p4-collisiondetection-narrow-phase-polygon-polygon)
- 3.19　[非凸多边形碰撞](#/book/p4-collisiondetection-narrow-phase-non-convex)
- 3.20　[像素级精确碰撞](#/book/p4-collisiondetection-narrow-phase-pixel-perfect)
- 3.21　[粗筛阶段的碰撞检测：到底有没有可能相撞？](#/book/p4-collisiondetection-broad-phase)
- 3.22　[其他碰撞检测方法](#/book/p4-collisiondetection-other-detection)
- 3.23　[碰撞反应与修正](#/book/p4-collisiondetection-reaction)
- 3.24　[按时间步推进的碰撞检测的常见问题](#/book/p4-collisiondetection-issues)
- 3.25　[分离轴定理（SAT）](#/book/p4-collisiondetection-sat-raycasting)
- 3.26　[场景树](#/book/p4-scene-trees)
- 3.27　[摄像机](#/book/p4-camera)
- 3.28　[游戏设计技巧](#/book/p4-game-design-tips-introduction)
- 3.29　[教程](#/book/p4-game-design-tips-tutorials)
- 3.30　[巩固与重温游戏机制](#/book/p4-game-design-tips-consolidating-mechanics)
- 3.31　[奖励玩家](#/book/p4-game-design-tips-rewarding-players)
- 3.32　[加载画面](#/book/p4-game-design-tips-loading-screens)
- 3.33　[设计故事与玩法流程](#/book/p4-game-design-tips-gameplay-flow)
- 3.34　[一些游戏类型及其特点](#/book/p4-game-design-tips-genre-specific-characteristics)
- 3.35　[提示与技巧](#/book/p4-game-design-tips-tips)
- 3.36　[感知上的公平性](#/book/p4-game-design-tips-perceived-fairness)
- 3.37　[杂项](#/book/p4-game-design-tips-misc)
- 3.38　[世界构建](#/book/p4-worldbuilding-introduction)
- 3.39　[角色设计](#/book/p4-worldbuilding-character-design)
- 3.40　[关卡设计](#/book/p4-worldbuilding-level-design)
- 3.41　[任务设计](#/book/p4-worldbuilding-quest-design)
- 3.42　[故事设计](#/book/p4-worldbuilding-story-design)

## 第四部分：制作你的素材

- 4.1　[制作你的素材](#/book/p5-making-assets-introduction)
- 4.2　[图形](#/book/p5-making-assets-graphics-introduction)
- 4.3　[一些计算机图形学基础](#/book/p5-making-assets-graphics-basics)
- 4.4　[通用技巧](#/book/p5-making-assets-graphics-general-tips)
- 4.5　[精灵表](#/book/p5-making-assets-graphics-spritesheets)
- 4.6　[虚拟分辨率](#/book/p5-making-assets-graphics-virtual-resolution)
- 4.7　[使用有限的色板](#/book/p5-making-assets-graphics-palettes)
- 4.8　[分层与图形](#/book/p5-making-assets-graphics-layering)
- 4.9　[像素画](#/book/p5-making-assets-graphics-pixel-art)
- 4.10　[法线贴图](#/book/p5-making-assets-graphics-normal-mapping)
- 4.11　[混合表面](#/book/p5-making-assets-graphics-blending)
- 4.12　[技巧与窍门](#/book/p5-making-assets-graphics-tips)
- 4.13　[声音与音乐](#/book/p5-making-assets-sounds-music-introduction)
- 4.14　[一些音频基础](#/book/p5-making-assets-sounds-music-basics)
- 4.15　[声音合成](#/book/p5-making-assets-sounds-music-sound-synthesis)
- 4.16　[基本波形](#/book/p5-making-assets-sounds-music-wave-forms)
- 4.17　[ADSR 包络](#/book/p5-making-assets-sounds-music-adsr)
- 4.18　[数字声音处理（DSP）](#/book/p5-making-assets-sounds-music-dsp)
- 4.19　[模拟老主机的音频](#/book/p5-making-assets-sounds-music-simulating-old-audio)
- 4.20　[「可替换」的音效](#/book/p5-making-assets-sounds-music-swappable-sfx)
- 4.21　[一些音频处理技巧](#/book/p5-making-assets-sounds-music-tips)
- 4.22　[数字音频工作站基础](#/book/p5-making-assets-sounds-music-daw)
- 4.23　[音轨器基础](#/book/p5-making-assets-sounds-music-trackers)
- 4.24　[基本节奏](#/book/p5-making-assets-sounds-music-rhythms)
- 4.25　[自适应音乐](#/book/p5-making-assets-sounds-music-adaptive-music)
- 4.26　[字体](#/book/p5-making-assets-fonts)
- 4.27　[着色器](#/book/p5-making-assets-shaders)

## 第五部分：进阶主题

- 5.1　[设计模式](#/book/p6-design-patterns-introduction)
- 5.2　[创建型设计模式](#/book/p6-design-patterns-creational)
- 5.3　[结构型设计模式](#/book/p6-design-patterns-structural)
- 5.4　[行为型设计模式](#/book/p6-design-patterns-behavioural)
- 5.5　[架构型设计模式](#/book/p6-design-patterns-architectural)
- 5.6　[常用容器与类](#/book/p6-containers)
- 5.7　[电子游戏中的人工智能](#/book/p6-ai)
- 5.8　[其他有用的算法](#/book/p6-other-algorithms)
- 5.9　[程序化内容生成](#/book/p6-procedural)
- 5.10　[开发游戏机制](#/book/p6-developing-game-mechanics-introduction)
- 5.11　[通用机制](#/book/p6-developing-game-mechanics-general-purpose)
- 5.12　[2D 平台游戏](#/book/p6-developing-game-mechanics-2d-platformers)
- 5.13　[俯视 RPG 类游戏](#/book/p6-developing-game-mechanics-top-view-rpg)
- 5.14　[音游](#/book/p6-developing-game-mechanics-rhythm-games)
- 5.15　[「弹幕」类游戏](#/book/p6-developing-game-mechanics-bullet-hell)
- 5.16　[三消类游戏](#/book/p6-developing-game-mechanics-match-x)
- 5.17　[过场动画](#/book/p6-developing-game-mechanics-cutscenes)
- 5.18　[存档文件](#/book/p6-developing-game-mechanics-savefiles)
- 5.19　[应对盗版](#/book/p6-piracy)

## 第六部分：打磨你的游戏

- 6.1　[平衡你的游戏](#/book/p7-balancing-introduction)
- 6.2　[难度曲线](#/book/p7-balancing-difficulty-curves)
- 6.3　[经济](#/book/p7-balancing-economy)
- 6.4　[作弊入门](#/book/p7-balancing-cheating)
- 6.5　[电子游戏中的可访问性](#/book/p7-accessibility)
- 6.6　[测试你的游戏](#/book/p7-testing)
- 6.7　[性能剖析与优化](#/book/p7-optimization-profiling-introduction)
- 6.8　[为你的游戏做性能剖析](#/book/p7-optimization-profiling-profiling)
- 6.9　[优化你的游戏](#/book/p7-optimization-profiling-optimizing)
- 6.10　[提示与技巧](#/book/p7-optimization-profiling-tips)
- 6.11　[伪优化](#/book/p7-optimization-profiling-non-optimizations)

## 第七部分：营销与社区

- 7.1　[营销你的游戏](#/book/p8-marketing-introduction)
- 7.2　[定价](#/book/p8-marketing-price)
- 7.3　[管理造势](#/book/p8-marketing-hype)
- 7.4　[可下载内容](#/book/p8-marketing-dlc)
- 7.5　[数字版权管理（DRM）](#/book/p8-marketing-drm)
- 7.6　[免费游玩（F2P）的经济与战利品箱](#/book/p8-marketing-f2p)
- 7.7　[素材与素材倒卖](#/book/p8-marketing-assets)
- 7.8　[众筹](#/book/p8-marketing-crowdfunding)
- 7.9　[参与度与乐趣](#/book/p8-marketing-engagement-vs-fun)
- 7.10　[主播与内容创作者](#/book/p8-marketing-streaming)
- 7.11　[让玩家保持投入](#/book/p8-keep-players-engaged)
- 7.12　[当退役的时候到了](#/book/p8-retirement)

## 第八部分：向他人学习，把自己展示出去

- 8.1　[解剖游戏：三个研究案例](#/book/p9-dissecting-games)
- 8.2　[项目想法](#/book/p9-project-ideas)
- 8.3　[游戏创作活动](#/book/p9-gamejams)
- 8.4　[接下来往哪走](#/book/p9-where-to-go)

## 附录

- A.1　[术语表](#/book/p99-glossary)
- A.2　[引擎、库与框架](#/book/p99-engines-frameworks)
- A.3　[其他一些好用的工具](#/book/p99-tools)
- A.4　[免费素材与资源](#/book/p99-premade-assets)
- A.5　[贡献者](#/book/p99-contributors)


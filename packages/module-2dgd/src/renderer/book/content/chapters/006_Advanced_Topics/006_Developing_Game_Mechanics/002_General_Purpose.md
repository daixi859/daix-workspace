# 通用机制

## 无敌帧

无敌帧（I-Frames，也叫「invincibility frames」）指的是受到攻击之后的那段时间：角色会闪烁或者变成半透明，并且免疫伤害。

这个机制看起来像是「给玩家一点优势」，但它的根其实扎在「公平」而不是「难度管理」里，下面看为什么。

假设主角有 100 点生命，碰到敌人会掉 5 点血。没有无敌帧的话，这就意味着每一帧掉 5 点血，换算下来就是每秒 $5 \cdot 30 = 150$ 到 $5 \cdot 60 = 300$ 点伤害（分别对应 30fps 和 60fps）。

人类的平均反应时间大约是 1 秒，这也就意味着碰到敌人时，你还没意识到自己碰到了敌人，就已经死了。

「受伤之后再检查一次是否仍然和敌人重叠」并不是一个好策略：那样的话，玩家可以从 Boss 身上只吃 1 点伤害，然后小心翼翼地待在 Boss 的判定框里一直输出。这样玩家就利用了这个保护措施。

受击之后给一段短暂的无敌时间（通常在 0.5 到 2 秒之间），能让玩家看清局面、重新组织策略，然后再面对眼前的挑战。无敌时间过去之后，玩家会重新受到伤害，也就堵上了前面说的那个漏洞。

无敌帧用计时器就能轻松实现，大致如下：

```javascript
const INVINCIBILITY_TIME = 0.75;  // Seconds of invincibility
// ...
function update(dt){
    let inv_time = 0;
    // ...
    if (inv_time <= 0){
        // Check for collision
        // ...
        // Collision has been detected here, we have a hit
        inv_time = INVINCIBILITY_TIME;  // Start of the invincibility period
    }else{
        // We are currently invincible
        inv_time = inv_time - dt;  // We decrease the invincibility time
    }
}
```

*代码清单：无敌帧实现示例*

> **提示**
> 
> 记住：反馈很重要！你要让玩家知道自己正处在无敌状态。做法可以是让角色半透明、闪烁，或者其他任何能表示「状态不同」的方式。

## 瓦片地图

瓦片地图是一个很有意思的抽象：它让我们用预先做好的「瓦片」来画地图，而不必一个像素一个像素地画。

![一套瓦片集以及用它绘制的瓦片地图的例子 [^jawbreaker]](book/images/developing_mechanics/tilemap.png)

这也让我们多了一套「以瓦片为单位」的坐标系，有时比单个像素更可取（因为瓦片可以带上属性，比如用于碰撞检测的「实心」属性）。

瓦片地图的另一个优势是：可以用一张很小的纹理画出巨大的地图，而内存里不会增加多少数据（瓦片地图是「享元模式」的绝佳例子）。

### 矩形瓦片地图

矩形瓦片地图是游戏开发中最常用的瓦片地图：它在「屏幕像素」和「瓦片」之间来回换算很容易，而且只要瓦片集做得好，一切看起来都是无缝的。

它的好处是占内存更少（只需要保存瓦片集，再加上一些坐标和指针），于是游戏跑得更好。

> **趣闻**
> 
> 《超级马力欧兄弟》用的地图就是基于方形瓦片的。连水管也是瓦片：这样游戏就能做出长度不同的水管，而不必增加瓦片的数量。

*（本节内容仍在完善中。）*

### 六边形瓦片地图

有时你会想突出一种「桌面游戏」的感觉，这时候六边形瓦片地图（有时也叫「hexmap」）可能是个好主意（代价是算法更复杂）。

![六边形地图的简单结构](book/images/developing_mechanics/hexmap.svg)

六边形地图支持另一种移动方式（玩家最多可以往 6 个方向移动，而不是 4 个），这为经典的瓦片机制带来一种有趣的变奏。

要能处理瓦片地图，得先熟悉多边形「外接圆」的概念，也就是与多边形各边相交的那个圆。放到我们的六边形上：

![六边形的外接圆](book/images/developing_mechanics/hex_circle.svg)

现在可以用外接圆的半径算出它在笛卡尔坐标系里占多大空间。会得到下面这些结果：

$$size_1 = 2 \cdot radius$$

$$size_2 = \sqrt{3} \cdot radius$$

![算出来的六边形尺寸](book/images/developing_mechanics/hex_sizes.svg)

有了这些，就能算出各个外接圆圆心之间的距离，从而把六边形地图搭起来。

$$dist_1 = \frac{3}{4} \cdot size_1 = \frac{3}{4} \cdot 2 \cdot radius = \frac{3}{2} \cdot radius$$

$$dist_2 = size_2 = \sqrt{3} \cdot radius$$

![制作六边形地图](book/images/developing_mechanics/hexmap_done.svg)

> **注意**
> 
> 如果你想让六边形「尖头朝上」，把公式对调一下就行。

*（本节内容仍在完善中。）*

### 等距瓦片地图

有些情况下，你会想让游戏看起来更「高级」一点：等距地图能帮上忙。游戏在技术上是 2D 的，但瓦片的设计方式让它看起来像 3D 游戏！

![简单的等距瓦片以及用它绘制的瓦片地图](book/images/developing_mechanics/isometric_tiles.webp)

等距瓦片地图要用的算法更难，因为瓦片的形状很特别（通常是菱形）。

> **趣闻**
> 
> 《暗黑破坏神 2》其实是一款使用等距瓦片的 2D 游戏。每一件物品、每一个角色都是预渲染的精灵：也就是说每一次物品掉落也是预渲染的，并且以若干固定角度存了几份，好让画面更丰富。

*（本节内容仍在完善中。）*

## 滚动背景与视差滚动

### 无限滚动背景

做任何带滚动背景的游戏时，美术都该照着这个前提来做：既要有足够的变化让游戏有意思，又不要做出体积巨大、拖垮性能的图。

在带滚动背景的游戏里，所用的背景在滚动方向上至少要有屏幕的两倍大（[虚拟分辨率]在这种情况下会非常好用），并且图上要有所谓的「循环点」。

循环点是图像自我重复的位置，有了它就能做出在屏幕上滚动、实际上近乎无限的图像。要让图像有所谓的「循环点」，它至少在滚动方向上要有屏幕的两倍大。

下图展示了一个背景和它的循环点。

![带循环点的图像示范](book/images/developing_mechanics/Loop_Points.png)

要让一张图看起来在无限滚动，就得在屏幕经过循环点的时候，把图在循环点之间来回挪动。

为了方便解释，假设屏幕向右滚动：当我们到达一个循环点时，把图像位置重置回它一开始所在的位置；由于图像本来就是照着循环做的，玩家不会察觉背景被重置了。

```javascript
let background_x_offset = 0.0;  // The x offset of the background
const BACKGROUND_X_SIZE = 512;  // The horizontal size of the background
const LOOP_POINT = 256;  // The horizontal loop point of the image
const DISTANCE_FACTOR = 0.5;  // The background moves at half the player speed

function update(dt){
    // ...
    // In case we're moving right, the background scrolls left slightly
    if (player.speed_x > 0){
        // Update player's position and state
        // ...
        // Update the background position
        background_x_offset = background_x_offset - player.speed_x * DISTANCE_FACTOR * dt;
        // If we passed the image's loop point
        if (background_x_offset <= - LOOP_POINT){
            // We reset the coordinates, keeping note of the remainder
            background_x_offset = background_x_offset % LOOP_POINT;
        }
    }
    // In case we're moving left, the background scrolls right slightly
    if (player.speed_x < 0){
        // Update player's position and state
        // ...
        // Update the background position
        background_x_offset = background_x_offset - player.speed_x * DISTANCE_FACTOR * dt
        if (background_x_offset >= 0){
            // We reset the coordinates, keeping note of the remainder, just backwards
            background_x_offset = background_x_offset - BACKGROUND_X_SIZE;
        }
    }
}

function draw(){
    // ...
    // Draw the background
    screen.draw(background, (background_x_offset, 0));
    // ...
}
```

*代码清单：无限滚动背景实现示例*

### 视差滚动

视差是一种能给环境增加深度的效果：看起来远处的物体比近处的物体移动得慢得多。

这一点可以为我们所用，再配合[专门讲图形的那一章](#/book/p5-making-assets-graphics-introduction)里介绍的另外一些增强深度感的技巧。

做视差效果其实很容易：首先至少需要两层背景（不过三层似乎才是性能与深度效果之间最好的折中）：

- **精灵图层**：代表离我们最近的一层，它以某个在开发游戏时定下的速度移动；
- **移动背景**：它比精灵图层移动得慢，视差效果就来自这里；
- **固定背景**：代表地平线和最远的物体。

为了说清楚，这里复用前面讲「画家算法」时用过的那张图：

![我们可以怎样把游戏拆成图层](book/images/gameloop/painter_algorithm.webp)

如前所述，还可以再加一层可选的背景来加深视差效果，这层背景可以放在下面任一位置：

- **精灵图层之上**：这种情况下这个「前景层」要比精灵图层移动得**更快**，而且其中应当是很不显眼的图形，以免挡住重要的玩法元素（比如敌人）；
- **精灵图层与第一层移动背景之间**：这种情况下可选背景应当比精灵图层移动得**慢**，但比第一层移动背景**快**；
- **第一层移动背景与固定背景之间**：这种情况下可选背景要比第一层移动背景移动得**慢**。

所有背景都该朝同一个方向移动，方向由角色移动的方向决定：角色向右移动时，移动的背景应当向左移动。

下面是一个在两个矩形之间实现简单视差滚动的例子：

```javascript
let running = true;

class Rectangle{
    // ...
}

// We create a display surface of 640x480 pixels
let screen_surface = engine.set_display((640, 480));

// We keep the second rectangle a bit lower to be able to see both
let rectangle_1 = new Rectangle(x=245,
                                y=100,
                                width=150,
                                height=100,
                                fill_color=(0, 0, 255));
let rectangle_2 = new Rectangle(x=245,
                                y=120,
                                width=150,
                                height=100,
                                fill_color=(0, 255, 0));
let rectangle_1_speed = 7;
let rectangle_2_speed = 14;

// This will be 1 for right and -1 for left
let movement_direction = 0;

// For ease, we assume we have an event queue we can process and we won't
// take care of framerate limiting
while (running){
    // --------------- INPUT ---------------
    for (event of event_queue){
        if (event.type == QUIT){
            // We are quitting the game
            running = false;
        }
        if (event.type == KEYPRESS){
            // We are pressing a key
            if (event.key == RIGHT){
                // We are pressing the right key (moving the camera rightwards)
                movement_direction = -1;
            }
            if (event.key == LEFT){
                // We are pressing the left key (moving the camera leftwards)
                movement_direction = 1;
            }
        }
        if (event.type == KEYRELEASE){
            if (event.key == RIGHT or event.key == LEFT){
                movement_direction = 0;
            }
        }
    }
    // --------------- UPDATE ---------------
    if (movement_direction != 0){
        rectangle_1.x += rectangle_1_speed * movement_direction;
        rectangle_2.x += rectangle_2_speed * movement_direction;
    }
    // --------------- DRAW ---------------
    // Fill the display with black
    screen_surface.fill((0, 0, 0))
    // Draw the rectangles
    rectangle_1.draw_on(screen_surface);
    rectangle_2.draw_on(screen_surface);
    // Show the result on screen
    screen_surface.display();
}
```

*代码清单：视差滚动实现示例*

## 避免不同输入系统之间的相互干扰

这是菜单系统里可以做的一个小改进：如果玩家正在用键盘浏览菜单，鼠标就不该对菜单产生作用。

在很多框架里，当全屏的游戏窗口「捕获」鼠标光标时，光标会被放到屏幕中央，而那可能正好是某个菜单项所在的位置。

现在想象你正在菜单里熟练地「穿行」，想读取一个存档，而光标恰好指在「删除存档」选项上；你一路快步走过菜单，你以为的「你要读取这个文件吗？」对话框其实在问「你要**删除**这个存档吗？」。你用键盘按下回车选了「是」，存档就没了！

这是个极端的边缘情况，但确实可能发生。哪怕只是小麻烦，比如你想读取一个已有存档却新建了一个存档，也会拉低体验的质量。

## 精灵模板化／遮罩

*（本节内容仍在完善中。）*

## 加载画面

如果你在执行游戏主循环的同一条线程里加载资源，游戏会在加载时卡住，还可能触发系统弹窗问你要不要结束任务。这种情况下，最好先沾一点[多线程](#/book/p2-computersciencefundamentals-extras)的边，做一个像样的加载画面。

加载画面由两个主要部分构成：

- **图形化的加载画面**：向用户显示资源加载的进度，以及提示和动画；
- **真正加载资源的线程**：负责把资源加载到正确的容器里，并把全局加载状态告知主循环里的加载画面。

我们可以用下面的 UML 图表示这两个「循环」：

![多线程加载画面的粗略 UML 图](book/images/developing_mechanics/loading_multithread.svg)

*（本节内容仍在完善中。）*

## 模拟惯性

学会在屏幕上移动东西之后，下一步是引入惯性，让移动不那么「生硬」。先说清楚问题出在哪，再谈解法。

按下按钮时，如果没有惯性，角色会立刻以全速朝我们设定的方向移动，而一松手就立刻停住。这种行为可以用下面的图表示：

![没有惯性的移动看起来是什么样的示意图](book/images/developing_mechanics/inertia_0.svg)

这本身就挺生硬，但速度差越大，问题越明显：角色能从静止直接起跑并立刻停住，已经够呛；如果角色能在行进路线上原地掉头 180 度，连一点惯性的影子都没有，那就更难受了（这里假定正速度表示「向右走」，负速度表示「向左走」）：

![没有惯性的移动看起来是什么样的示意图：反向](book/images/developing_mechanics/inertia_1.svg)

如果这还配上[完全跟随的摄像机系统](#/book/p4-camera)，你的玩家就有得受了，刺激程度堪比世界上最致命的过山车。我们希望速度曲线更像下面这样（这里同样假定正速度表示「向右走」，负速度表示「向左走」）：

![带惯性的移动看起来是什么样的示意图](book/images/developing_mechanics/inertia_2.svg)

方向之间「软」一点的过渡，既能避免眩晕，也能让游戏表现得更真实；换向时还可以配上打滑的动画，让它更有说服力。

> **趣闻**
> 
> 惯性如此重要（也如此常见），以至于 NES 上那款著名的《超级马力欧兄弟》（1983）就已经有惯性了，还有一段「打滑动画」。

这一节我们看看怎么在一维空间里模拟惯性，也就是只能左右移动。

模拟惯性时，首先要弄清楚的是：

- 最高速度
- 加速度大小
- 减速度大小
- 当前移动方向
- 想要移动的方向

设想这样一个情形：角色正以速度 `v` 向右跑，单位是像素／帧：

![角色奔跑的例子](book/images/developing_mechanics/inertia_3.svg)

这意味着角色的 `x` 坐标每帧都按下面的公式变化：

$$x_{n+1} = x_n + v$$

现在我们要让玩家突然开始向左走：得在这个方向上施加一个加速度 `a`：

![给奔跑中的角色施加加速度](book/images/developing_mechanics/inertia_4.svg)

新的加速度会逐帧影响速度，公式是

$$v_{n+1} = v_n + a$$

由于速度和加速度方向相反，我们施加的加速度会一帧一帧地「吃掉」速度，直到角色开始向左移动。这个「吃掉」的过程，正是惯性感的来源。

![逐帧施加加速度，就有了惯性的感觉](book/images/developing_mechanics/inertia_5.svg)

加速度和速度都是向量，所以施加加速度既可以按一维来做（像 2D 平台游戏那样），也可以按二维来做（像太空射击游戏那样），公式都还成立。

减速是前面内容的一个特例，区别只在于：加速度的方向总是与速度相反，而且速度一旦归零就停止施加。

现在可以开始写代码了：

```javascript
// ...
class Player{
    constructor(){
        this.MAX_SPEED = 50.0;  // Maximum speed
        this.ACCEL = 15.0;  // The acceleration rate
        this.DECEL = 30.0;  // The deceleration rate
        this.input_accel = new Vector2();  // Defines the direction we are accelerating
        this.velocity = new Vector2();  // Defines the direction and magnitude of our speed
        this.position = new Vector2();  // Defines our current position, in (x,y) coordinates
        this.is_moving = False;  // Tells us if we're moving
    }

    handle_input(){
        // First of all, we need to zero the input_accel, or we'll be working on "residual data"
        input_accel = Vector2.ZERO;
        // Now we can handle movement
        if (KEYBOARD.Left_Arrow_Pressed){
            this.input_accel.x = this.input_accel.x - 1;
        }
        if (KEYBOARD.Right_Arrow_Pressed){
            this.input_accel.x = this.input_accel.x + 1;
        }
        if (KEYBOARD.Down_Arrow_Pressed){
            this.input_accel.y = this.input_accel.y + 1;
        }
        if (KEYBOARD.Right_Arrow_Pressed){
            this.input_accel.y = this.input_accel.y - 1;
        }
        // If any component of the acceleration vector is not zero, we are moving
        if (this.input_accel != Vector2.ZERO){
            this.is_moving = true;
        }
    }

    handle_movement(dt){
        if (this.is_moving){
            // Vectors will take care of summing forces
            this.velocity = this.velocity + ACCEL * dt * this.input_accel;
            // We need to clamp the speed, to avoid going too fast
            this.velocity.clamp(MAX_SPEED);
        }else{
            // We are stopping, let's subtract the deceleration
            let velocity_value = this.velocity.length() - DECEL * dt;
            if (velocity_value < 0){
                // If, After decelerating, we have a negative value, we need to make it zero or the object will start moving backwards
                velocity_value = 0;
            }
            // We are just changing the length of the vector, so we can just clamp its length
            this.velocity.clamp(velocity_value);
        }

        // Now it's time to move the object
        this.position = this.position + this.velocity;
    }
}
```

*代码清单：模拟惯性的代码*

## 转角修正

设想下面这个情形：角色正在跳，但由于玩家按键早了一点，碰撞盒还略微重叠着：

![这种情况应该有什么样的碰撞响应？](book/images/developing_mechanics/corner_correction_1.svg)

角色的头只是轻轻碰到了几何体的转角，但碰撞检测根本不「在乎」你在做哪种移动，于是这次跳跃就被拦下来了。

如果改成把角色稍微向右「推」一点、让这次跳跃完成，是不是更好？

![转角修正能带来更流畅的体验](book/images/developing_mechanics/corner_correction_2.svg)

这样一来，玩家就不会因为过细的碰撞检测而抓狂（还记得我说过「你并不**想要**精确的碰撞检测」吗？），游戏流程也会顺畅得多。

> **提示**
> 
> 这不仅仅对横版跑跳类游戏有用：如果你做的俯视游戏（比如 2D 角色扮演游戏）用了瓦片但移动不是按瓦片来的，这同样会让玩法更顺滑。

一个专门用来避开跳跃问题的转角修正算法，实现可能如下：

```javascript
function update(dt){
    // Using the brute force checking for simplicity
    for (const block in player.findCollisions(blocks)){
        // ...
        if (player.is_jumping){
            // We are jumping, we need to check if we are ascending
            // this way we will avoid "bonking our head" on a pixel
            if (player.velocity.y < 0){
                // We know we are ascending, let's check how far we are
                // from the borders and react accordingly
                if (player.position.x > block.rect.right - 5){
                    // The player's left side is penetrating the block by
                    // less than 5 pixels, let's correct it
                    player.position.x = block.rect.right;
                }else if (player.position.x + player.width < block.rect.left + 5){
                    // The player's right side is penetrating the block by
                    // less than 5 pixels, let's correct it
                    player.position.x = block.rect.left - player.width;
                }else{
                    // The player is totally colliding with (bonking its head on) the block,
                    // without need for corner correction, let's just act normally
                    player.velocity.y = 0;
                    player.position.y = block.rect.bottom;
                }
            }
        }
    }
    // ...
}
```

*代码清单：简单转角修正的一种可能实现*

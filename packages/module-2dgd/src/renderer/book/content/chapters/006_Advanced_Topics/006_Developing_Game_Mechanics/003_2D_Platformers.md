# 2D 平台游戏

## 模拟重力

在 2D 平台游戏里模拟重力相当容易：你只要朝重力牵引的方向施加一个恒定的加速度（它不一定非得指向屏幕下方！），再按这个加速度移动物体就行了。

你的加速度不必精确（比如物理常量 $9.81 m/s^2$），你不是要做物理引擎：你要的是对现实的一个大致可信（甚至更好：好玩）的近似。

这一步通常放在「用玩家移动来更新角色状态」之前（但在捕获玩家输入之后）。记得在处理碰撞检测之前就把这个加速度加上。

处理长时间下落时，有个有用的预防措施可以避开[子弹穿纸](#/book/p4-collisiondetection-issues)问题：给你的物体下落速度设一个上限（有点像空气阻力限制物体的下落速度）。给速度加一个硬上限之后，你的重力依然写实，却不会把仿真搞崩。

```javascript
const GRAVITY_ACCELERATION = 10;
const MAX_FALL_VELOCITY = 500;
// ...
// Apply Gravity
speed_y = speed_y + GRAVITY_ACCELERATION;
// Cap the fall speed
if (speed_y > MAX_FALL_VELOCITY){
    speed_y = MAX_FALL_VELOCITY;
}
// ...
```

*代码清单：给物体施加重力的代码*

## 避开「飘乎乎」的跳跃

前面那个技巧展示的是物理上准确的跳跃：如果把高度对时间画成图，我们会得到一条代表跳跃过程的曲线，如下：

![物理上准确的跳跃曲线](book/images/developing_mechanics/physics_accurate_jump_plot.svg)

不过这会让人感觉操控的角色很「飘」，而飘并不好玩。这种情况下更好的做法是在下落时加强重力，给角色多一点「重量」，画出来大致是下面这条曲线：

![加强重力后的跳跃曲线](book/images/developing_mechanics/enhanced_gravity_jump_plot.svg)

做到这一点只需要几行简单的代码，和前面的重力例子差别不大：

```javascript
const GRAVITY_ACCELERATION = 10;
const MAX_FALL_VELOCITY = 500;
const GRAVITY_FALL_MULTIPLIER = 1.5;
// ...
// Are we jumping?
if (speed_y < 0){
    // Apply Gravity Normally
    speed_y = speed_y + GRAVITY_ACCELERATION;
}else{
    // We're falling, enhance gravity
    speed_y = speed_y + GRAVITY_ACCELERATION * GRAVITY_FALL_MULTIPLIER;
}
// Cap the fall speed
if (speed_y > MAX_FALL_VELOCITY){
    speed_y = MAX_FALL_VELOCITY;
}
// ...
```

*代码清单：下落时加强重力的跳跃代码*

这个例子假设所用的框架使用屏幕坐标系，跳跃把玩家从屏幕下方送到上方。如果你想要不一样的行为（比如解谜游戏里的重力反转），恐怕就得写稍微复杂一点的东西了。

## 让跳跃「飘得不一样」

作为上一节的补充：你可以改变跳跃顶点处重力的施加方式，给玩家更多时间去修正自己的移动。

做法是在跳跃接近顶点时减小重力，于是得到大致下面这样的曲线：

![多次改变重力的跳跃曲线](book/images/developing_mechanics/multiple_gravity_jump_plot.svg)

下面是一个带有多次「重力变化」的跳跃示例：

```javascript
const GRAVITY_ACCELERATION = 10;
// We consider the jump "peaking" when the speed is between -50 and 50
const PEAKING_SPEED = 50
const MAX_FALL_VELOCITY = 500;
const GRAVITY_FALL_MULTIPLIER = 1.5;
const PEAKING_MULTIPLIER = 0.5;
// ...
// Are we jumping?
if (speed_y < - PEAKING_SPEED){
    // We're rising: apply Gravity Normally
    speed_y = speed_y + GRAVITY_ACCELERATION;
}else if (speed_y > PEAKING_SPEED){
    // We're falling, enhance gravity
    speed_y = speed_y + GRAVITY_ACCELERATION * GRAVITY_FALL_MULTIPLIER;
}else{
    // Our jump is peaking, lower gravity to give more time
    speed_y = speed_y + GRAVITY_ACCELERATION * PEAKING_MULTIPLIER;
}
// Cap the fall speed
if (speed_y > MAX_FALL_VELOCITY){
    speed_y = MAX_FALL_VELOCITY;
}
// ...
```

*代码清单：下落时重力更大、顶点时重力更小的跳跃代码*

## 梯子

*（本节内容仍在完善中。）*

## 在斜面上行走

*（本节内容仍在完善中。）*

## 楼梯

*（本节内容仍在完善中。）*

## 抓住边缘

*（本节内容仍在完善中。）*

## 跳跃缓冲

有一种主要用在 2D 平台游戏里、能让操作更顺的技巧叫「跳跃缓冲」（jump buffering），也叫「输入缓冲」（input buffering）。

通常角色在空中时，跳跃键是按不出任何效果的，写成代码是这样：

```javascript
function update(dt){
    // ...
    if (controls.jump.isPressed()){
        if (player.on_ground){
            // Jump
        }
    }
    // ...
}
```

*代码清单：不带缓冲的跳跃代码*

跳跃缓冲的做法是允许玩家在角色落地之前一点点就把一次跳跃「缓存」下来，让操作不那么僵硬，玩法也更流畅。

![跳跃缓冲大致如何工作的例子](book/images/developing_mechanics/jump_buffering.svg)

跳跃缓冲通常用一个计时器来实现，大致如下：

```javascript
// ...
const jumpBufferTime = 5.0;
// ...
function update(dt){
    // ...
    if (controls.jump.isPressed()){
        player.hasBufferedJump = true;
        player.jumpBufferCountdown = jumpBufferTime;
    }
    // Take note on how this piece is outside the "jump is pressed" section
    if (player.hasBufferedJump){
        player.jumpBufferCountdown = player.jumpBufferCountdown - dt;
    }
    if (player.on_ground){
        if (player.jumpBufferCountdown > 0.0){
            // Jump
            player.jumpBufferCountdown = 0.0;
            player.hasBufferedJump = false;
        }
    }
    // ...
}
```

*代码清单：跳跃缓冲示例*

## 土狼时间

土狼时间（coyote time，也叫「边缘宽容」）是一项让玩家在掉下平台之后还有几帧能起跳的技术，能让玩法更流畅。

![土狼时间大致如何工作的例子](book/images/developing_mechanics/coyote_time.svg)

诀窍在于：玩家没有起跳就离开平台的那一刻，就开始倒计时；如果玩家在这段时间还没走完时按下跳跃键，角色就会执行跳跃动作，就像还站在平台上一样。

```javascript
class Player{
    constructor(){
        this.coyote_time_started = False;
        this.coyote_time = 0;
        this.onground = False
        this.has_jumped = False
    }
    // ...
    update(dt){
        // ...
        if (this.onground){
            // Do stuff when player is on ground
            // ...
        }else{
            if (!this.has_jumped){
                // Player is not on ground and has not jumped, the player's falling
                if (!this.coyote_time_started){
                    this.coyote_time_started = true;
                    this.coyote_time = 5;
                }else{
                    this.coyote_time = this.coyote_time - dt;
                }
            }
        }
    }

    jump(){
        // This function takes care of jumping
        // ...
        if (this.coyote_time > 0){
            // Do Jump
        }
        // ...
    }
}
```

*代码清单：土狼时间代码示例*

## 计时跳跃

想要扩展 2D 平台游戏的机动性和挑战性，一种做法是让玩家按跳跃键按得越久跳得越高：这样角色可以毫不费力地做出小跳和大跳，而按下跳跃键的时机也就成了一个增加游戏挑战性的变量。

![计时跳跃大致如何工作的例子](book/images/developing_mechanics/timed_jumps.svg)

要让计时跳跃工作得好，实现时必须跟踪跳跃键的 `onPress` 与 `onRelease` 事件。跳跃键刚被按下时，设置角色的 `Y` 方向速度；键一松开，就把这个速度截断，从而缩短跳跃高度。

```javascript
class Player{
    constructor(){
        this.JUMP_VELOCITY = -12.0;
        this.y_speed = 0;
    }
    // ...
    onJumpKeyPressed(){
        /* The jump key has just been pressed (doesn't account the jump key being
        pressed from previous frames) */
        this.y_speed = JUMP_VELOCITY;
    }

    onJumpKeyReleased(){
        // The jump key was just released, cut the y_speed so the jump is lower
        if (this.y_speed < JUMP_VELOCITY / 2){
            // The speed is higher than the cutoff speed (in absolute value)
            this.y_speed = JUMP_VELOCITY / 2;
        }
    }
}
```

*代码清单：计时跳跃工作方式的示例代码*

## 蹬墙跳

*（本节内容仍在完善中。）*

## 屏幕环绕

*（本节内容仍在完善中。）*

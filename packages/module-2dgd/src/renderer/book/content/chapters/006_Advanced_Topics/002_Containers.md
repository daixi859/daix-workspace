# 常用容器与类

> *消除无关事物之间的相互影响。设计的组件要自成一体、彼此独立，并且只承担一个明确、单一的职责。*
> —— 佚名

本章介绍一些有用的数据容器和类，它们能帮你解决一些问题，或者提高游戏的可维护性与灵活性。

## 资源管理器

一个有用的容器是「资源管理器」，它可以方便、高效地存储和管理贴图、字体、声音与音乐。

资源管理器通常用泛型编程实现，这有助于写出 DRY 的代码，并使用哈希表这类查找高效的容器，因为我们可以在加载画面期间完成加载和删除。

首先，我们需要知道想怎样标识资源；可能性有很多：

- **枚举：** 这通常在语言层面实现为「带名字的整数」，它很轻量，但每次往游戏里加一个新资源，都得同时更新这个枚举；
- **文件路径：** 这种做法的目的是让资源「更透明」，但资源一换位置，引用它的代码也就都得改；
- **助记名：** 这让我们用一个特殊的字符串取到某个资源（例如 `skeleton_spritesheet`），资源文件夹变了，只需要更新加载流程（和枚举方案差不多）。

其次，要确保容器是**线程安全的**（多线程相关内容见[多线程一节](#/book/p2-computersciencefundamentals-extras)），因为我们多半需要实现一个带线程的加载画面（做法见[这里](#/book/p6-developing-game-mechanics-general-purpose)），免得游戏在加载资源时卡死。

*（本节内容仍在完善中。）*

## 动画器

这是个非常实用的组件：把与动画相关的所有事情都封装进一个简单、可复用的包里。

动画组件和其他组件一样，只需被更新，它就会根据内部计时器自动更新动画的帧，通常做法是更新那个决定精灵表哪一块被绘制的矩形坐标。

*（本节内容仍在完善中。）*

## 有限状态机

有限状态机是一种计算模型，它表示一台抽象机器：状态数量是有限的，而在任意时刻，其中有一个（或有限个）状态处于「执行中」。

我们可以用有限状态机来表示玩家角色的状态，如下图所示：

![角色状态机的示意图](book/images/containers/Character_SM.svg)

每台状态机都由两个主要元素构成：

- **状态**，它定义系统的某个状态（上图中的状态是：Idle、Crouching、Jumping 和 Stomping）；
- **转移**，它定义一个条件以及机器状态的改变（上图中「Press Down」转移有两个、「Release Down」一个、「Press Space」一个）。

状态机非常灵活，比如可以用它来表示菜单系统：

![菜单系统的状态机示意图](book/images/containers/Menu_SM.svg)

在这张更复杂的图里，可以看到按下某个按钮或点击某个选项是如何触发状态切换的。

每个状态都可以设计成拥有自己的成员变量和方法：在菜单系统里，让每个状态拥有自己的 `update(dt)` 和 `draw()` 函数、由游戏主循环来调用，会很有用——这提高了代码可读性，也更好地用上了 nutshell 编程原则。

```javascript
class FSM{
    /*
     * This class defines a Finite State Machine
     * The currently active state is represented by a function
     * pointer
     */
    constructor(){
        this.current_state = null;
    }

    setState(f){
        /*
         * Sets the state, from this point on, update will
         * change its strategy
         */
        this.current_state = f;
    }

    update(dt){
        // If there is a current state, execute it
        if (this.current_state != null){
            this.current_state(dt);
        }
    }
}
```

*代码清单：一个简单的有限状态机*

有限状态机可以当作任何东西的「大脑」，用函数来切换事物对外部事件的反应：

```javascript
class Enemy{
    /*
     * Represents a simple enemy
     */
    // ...

    constructor(x, y){
        this.position_x = x;
        this.position_y = y;
        PURSUETIME = 10.0;
        pursue_timer = new Timer();
        brain = new FSM();
        this.brain.setState(this.patrol);
    }

    sees(other){
        /*
         * Checks if the enemy sees an entity
         */
        // ...
    }

    patrol(dt){
        // Normal patrolling of the enemy
        // Move, turn, path find...
        if (this.sees(player)){
            // ...
            // Pursue for xx seconds
            this.pursue_timer.set(this.PURSUETIME);
            this.pursue_timer.start();
            // Change FSM State
            this.brain.setState(this.pursue);
        }
    }

    pursue(dt){
        // Tries to pursue the enemy
        if (this.sees(player)){
            // Continue Pursuing, by resetting the timer
            this.pursue_timer.set(this.PURSUETIME);
            // ...
        }
        // ...
        // If the enemy is not in sight for xx seconds
        if (this.pursue_timer.is_finished()){
            // go back to patrolling
            this.brain.setState(this.patrol);
        }
    }

    update(dt){
        // The enemy update function
        // ...
        this.pursue_timer.update(dt);
        this.brain.update(dt);
        // ...
    }
}
```

*代码清单：有限状态机的一个使用示例*

> **提示**
> 
> 如果出于某种原因你想要更多的抽象和分离，可以用策略模式的基本做法来实现有限状态机。

## 菜单栈

虽然菜单可以用有限状态机表示，但用户界面（UI）的结构更适合另一种数据模型：栈（或者说，类似栈的东西）。

栈让我们能更容易地写一些别的功能：例如只要把当前菜单从栈里弹出，就实现了「返回上一个菜单」；进入新菜单时，把它压入菜单栈，剩下的交给菜单栈处理。

与我们习惯的栈不同，菜单栈也可以像队列一样访问（先进先出），这样就能把菜单和对话框一层层叠起来绘制，而最上面的 UI 元素（栈顶）始终掌握着输入—更新—绘制循环的控制权。

![一个简单菜单栈的示例](book/images/containers/menu_stack.svg)

菜单栈里还有一些标准栈可能没有的功能，比如「清空」函数，它可以彻底清干净整个栈：这在进入主游戏时很有用，因为我们可能不想再渲染主游戏「下面」的菜单、白白浪费宝贵的 CPU 周期。

*（本节内容仍在完善中。）*

## 粒子系统

游戏里的很多特效（火焰、尘土甚至飘落的树叶）都是用粒子系统做的。粒子系统主要由两部分组成：粒子本身和发射器。这里重点讲这两部分。

### 粒子

粒子系统的基本积木是粒子：它可以是一粒尘点、一团烟，或一片树叶。

![一些粒子的示例](book/images/containers/particle_example.svg)

> **提示**
> 
> 粒子非常适合用[享元模式](#/book/p6-design-patterns-structural)实现。它们通常共享同一张贴图，而贴图是它们身上最重的部分。

看一个粒子类的例子：

```javascript
class Particle{
    /*
     * This is a simple particle class, it contains a reference to
     * its texture, as well as some state
     */
    constructor(texture, position, velocity, acceleration, lifespan = 2000){
        // We prepare the particle for usage
        this.texture = texture;
        this.position = position;
        this.velocity = velocity;
        this.acceleration = acceleration;
        this.lifespan = lifespan;  // About 2 seconds by default
    }

    update(dt){
        // We update the velocity (assuming dt is in milliseconds)
        this.velocity = this.velocity + this.acceleration;
        // Then the position
        this.position = this.position + this.velocity * dt;
        // Now we update the lifespan of the particle;
        this.lifespan = this.lifespan - dt;
    }

    is_dead(){
        // Returns a boolean representing if the particle is dead
        return this.lifespan <= 0;
    }

    setPosition(position){
        // Sets the particle position
        this.position = position;
    }
}
```

*代码清单：一个简单的粒子类*

粒子还可以更复杂：比如可以加一个变量来跟踪粒子的旋转（对飘落的树叶很有用）。另外，如果你想处理粒子状态的重置（为了回收复用），可能得用更多变量记住初始状态，并补充一些工具方法。

```javascript
class Particle{
    /*
     * This is a simple particle class, it contains a reference to
     * its texture, as well as some state
     */

    constructor(texture, position, velocity, acceleration, lifespan = 2000, rotation = 0, a_vel = 0, a_accel = 0){
        // We prepare the particle for usage
        // The particle texture
        this.texture = texture;
        // Position, velocity and acceleration on the 2D plane
        this.position = position;
        this.velocity = velocity;
        this.acceleration = acceleration;
        // Lifespan of the particle
        this.lifespan = lifespan;  // About 2 seconds by default
        // Current angle of rotation, and relative velocity and acceleration
        this.rotation = rotation;
        this.angular_velocity = a_vel;
        this.angular_acceleration = a_accel;
        // We also prepare the reset variables: the position will be set by the emitter
        this.initial_lifespan = lifespan;
        this.initial_velocity = velocity;
        this.initial_a_vel = a_vel;
        this.initial_rotation = rotation;
    }

    update(dt){
        // We update the velocity (assuming dt is in milliseconds)
        this.velocity = this.velocity + this.acceleration;
        // Then the position
        this.position = this.position + this.velocity * dt;
        // Then the rotation
        this.angular_velocity = this.angular_velocity + this.angular_acceleration ;
        this.rotation = (this.rotation  + this.angular_velocity * dt) % 360;  // Wrap to zero when at 360 degrees
        // Now we update the lifespan of the particle;
        this.lifespan = this.lifespan - dt;
    }

    is_dead(){
        // Returns a boolean representing if the particle is dead
        return this.lifespan <= 0;
    }

    reset(){
        // This function resets the initial status of the particle
        this.velocity = this.initial_velocity;
        this.rotation = this.initial_rotation;
        this.a_vel = this.initial_a_vel;
        this.lifespan = this.initial_lifespan;
    }
}
```

*代码清单：一个更复杂的粒子类*

> **提示**
> 
> 如果你想让粒子的表现更「随机」，可以少存一些「初始状态变量」，把更多「重置逻辑」交给粒子系统处理。

### 发射器

粒子发射器表示一个「发射粒子」的点，它实例化一串粒子并定义它们的初始设置。发射器通常负责忽略（不绘制）「死粒子」（寿命已经结束的那些），并顺手做完清理。

发射器既能连续发射一股粒子流，也能只发一束，甚至可以两者都做：这完全取决于你想让系统做什么。

> **提示**
> 
> 别以为要有大量粒子才能做出有说服力的效果：一个写得好的粒子发射器，每个发射器只用 5 到 10 个粒子就能做出有说服力（至少是让人愉快）的效果。

```javascript
class Emitter{
    /*
     * This is a simple particle emitter, it contains a list
     * of particles and it updates and manages them
     */

    constructor(location){
        this.origin = location;
        this.particles = new Array(8);  // We prepare 8 spaces for particles
    }

    update(dt){
        // Update the entire system, by updating each particle
        for (const particle of this.particles){
            if (!particle.is_dead()){
                particle.update(dt);
            }
        }
    }
}
```

*代码清单：一个简单的粒子发射器类*

> **陷阱**
> 
> 尽量不要每次都销毁「死粒子」再新建：不断创建和销毁类会让游戏明显变慢。更好的做法是一次性实例化所有需要的粒子，需要时把死粒子重置属性「回收」复用。

如果你想回收粒子，发射器会稍微复杂一点。

```javascript
class Emitter{
    /*
     * This is a simple particle emitter, it contains a list
     * of particles and it updates and manages them
     */

    constructor(location, one_shot = false){
        this.origin = location;
        this.particles = new Array(8);  // We prepare 8 spaces for particles
        // Defines if this emitter streams continuously or only a burst of particles
        this.one_shot = one_shot;
    }

    update(dt){
        // Update the entire system, by updating each particle
        for (const particle of this.particles){
            if (this.one_shot){
                if (particle.is_dead()){
                    continue;
                }else{
                    particle.update(dt);
                }
            }else{
                if (particle.is_dead()){
                    particle.reset();  // Resets the state of the particle
                    particle.setPosition(this.origin);
                }
                particle.update(dt);
            }
        }
    }
}
```

*代码清单：一个更复杂（也更完整）的粒子发射器类*

### 力的施加

到目前为止，我们给粒子施加的都是常量加速度，没有理会物理学最基本的原理之一：牛顿第二运动定律。

回顾一下公式：

$$
force = mass \cdot acceleration
$$

为了让它对我们有用，我们让「力」作为函数的输入，加速度作为输出，于是：

$$
acceleration = \frac{force}{mass}
$$

这样就能用一个力（用向量表示）来影响粒子的加速度，函数大致如下：

```javascript
class Particle{
    /*
     * This is a simple particle class, now it has some mass
     * and a force application function
     */
    // ...

    constructor(texture, position, velocity, acceleration, lifespan = 2000, rotation = 0, a_vel = 0, a_accel = 0, mass = 1){
        // We prepare the particle for usage the same way as earlier
        // ...
        this.mass = mass;
    }

    // ...

    applyForce(force){
        // This function influences the acceleration by applying force
        let da = force / this.mass;
        this.acceleration = this.acceleration + da;
    }
}
```

*代码清单：带质量和力的施加的粒子*

这样就能改变粒子的行为：比如给飘落的树叶施加一个横向的力来模拟风。这样落叶就不会显得无聊了。

## 计时器

计时器是许多游戏机制里不可或缺的组件：[土狼时间](#/book/p6-developing-game-mechanics-2d-platformers)和[跳跃缓冲](#/book/p6-developing-game-mechanics-2d-platformers)就是基于计时的机制的两个典型例子。

如果想每隔几秒执行一个函数，我们需要计时器。

如果需要限制一把武器能打出多少子弹，猜猜用什么？计时器。

制作计时器并没有看上去那么复杂，我们需要：

- 一个变量，记录已经过去的时间；
- 一个变量，记录函数执行前还需要过去多少时间；
- 一个指向该函数的指针；
- 一个布尔值，记录计时器当前是否启用；
- 一个布尔值，决定计时器是「一次性」还是「持续」。

```javascript
class Timer{
    /*
     * This is a simple timer class that executes a function after
     * a certain amount of time
     */
    constructor(){
        this.time = 0;
        this.set_time;
        function_to_execute = function(){};
        this.one_shot = false;
        this.active = true;
    }

    constructor(time, func, one_shot, active){
        // We prepare the timer and memorize the setting
        this.time = time;
        this.set_time = time;
        // The function pointer should already be prepared with the arguments
        this.function_to_execute = func;
        // Is this timer one-shot then disable?
        this.one_shot = one_shot;
        if (one_shot == undefined){
            this.one_shot = false;
        }
        // Does this timer need to be active when constructed?
        this.active = active;
        if (active == undefined){
            this.active = false;
        }
    }

    update(dt){
        if (!this.active){
            // We return directly if the timer is disabled
            return;
        }
        // Like any other entity, we update it
        this.time = this.time - dt;
        // When the timer "ticks", we execute the function
        if (this.time <= 0){
            this.function_to_execute();
            if (this.one_shot){
                // If this timer is a one-shot, we disable it
                this.active = False;
            }
            // We reset the timer (we may need to re-activate it manually later)
            this.time = this.set_time;
        }
    }
}
```

*代码清单：一个简单的计时器类*

### 处理「剩余时间」

这个计时器简单好用，但有个小缺陷：当计时器设为持续执行、函数被调用之后，它没有把「剩余时间」算进去。用一个例子来说明会更容易懂。

假设有一个每四分之一秒（250ms）发射一颗子弹的计时器，游戏稳定跑在 30fps（也就是每帧 33.33ms），计时器的内部计数会这样变化：

- **第 1 帧：** 250 - 33.33 = 216.67
- **第 2 帧：** 216.67 - 33.33 = 183.34
- ...
- **第 7 帧：** 50.20 - 33.33 = 16.87
- **第 8 帧：** 16.87 - 33.33 = -16.46（触发函数并重置计时器）
- **第 9 帧：** 250 - 33.33 = 216.67

我们的计时器没有算上第 8 帧到第 9 帧之间多出来的那 16ms 以上的时间，因此它的计时会不精确。这看起来一眼就能修好，其实不是。

#### 一个朴素的做法

第一个想到的解法，是把计时器的赋值改成加法，于是第 7、8、9 帧会变成这样：

- **第 7 帧：** 50.20 - 33.33 = 16.87
- **第 8 帧：** 16.87 - 33.33 = -16.46（触发函数并重置计时器，重置方式是加 250）
- **第 9 帧：** 233.54 - 33.33 = 200.21

代码如下：

```javascript
class Timer{
    /*
     * ...
     * This is the same as the older version
     * ...
     */

    update(dt){
        if (!this.active){
            // We return directly if the timer is disabled
            return;
        }
        // Like any other entity, we update it
        this.time = this.time - dt;
        // When the timer "ticks", we execute the function
        if (this.time <= 0){
            this.function_to_execute();
            if (this.one_shot){
                // If this timer is a one-shot, we disable it
                this.active = False;
            }
            // We reset the timer differently, by adding the "set time"
            this.time = this.time + this.set_time;
        }
    }
}
```

*代码清单：处理剩余时间的一种朴素做法*

但如果突然卡了一下，而且卡顿比计时器本身还长，会怎样？

在**第 7 帧**，由于卡顿，我们有 50.20 - 500 = -449.8：上一帧处理花的时间长得多，我们必须调用函数并重置计时器，加上 250。

在**第 8 帧**我们有 -199.8 - 33.33 = -233.13：计时器正试图追上这次卡顿，因为触发条件仍然成立，我们再次调用函数，并给计时器加上 250。

在**第 9 帧**我们有 16.87 - 33.33 = -16.46：我们几乎追上卡顿了，但还得第三次调用函数，并给计时器加上 250。

**第 10 帧**恢复正常，是 233.54 - 33.33 = 200.21。

由于这次卡顿，函数被调用了三次，从技术上讲，这确实是「追上」计时器本该触发的次数的方式。但这可能是个不想要的副作用。

如果游戏已经在变慢了，再多执行函数也帮不上忙，所以更好的做法显然是：不要超出严格需要的次数去调用函数。

#### 另一种做法

要避免这种「追帧」，办法有很多，这里写两种。第一种相当简单：在一个循环里不断加上设定时间，直到值大于零。

```javascript
class Timer{
    /*
     * ...
     * This is the same as the older version
     * ...
     */

    update(dt){
        if (!this.active){
            // We return directly if the timer is disabled
            return;
        }
        // Like any other entity, we update it
        this.time = this.time - dt;
        // When the timer "ticks", we execute the function
        if (this.time <= 0){
            this.function_to_execute();
            if (this.one_shot){
                // If this timer is a one-shot, we disable it
                this.active = False;
            }
            // We reset the timer differently, by adding the "set time" until we have a positive value
            while (this.time <= 0){
                this.time = this.time + this.set_time;
            }
        }
    }
}
```

*代码清单：处理剩余时间的一种可行解法*

这种做法有个很小的毛病：我们用了循环，所以偏离零越远，要加的次数就越多。第二种做法是算出一个「乘数」，直接乘到要加的值上，从而避开循环。

```javascript
class Timer{
    /*
     * ...
     * This is the same as the older version
     * ...
     */

    update(dt){
        if (!this.active){
            // We return directly if the timer is disabled
            return;
        }
        // Like any other entity, we update it
        this.time = this.time - dt;
        // When the timer "ticks", we execute the function
        if (this.time <= 0){
            this.function_to_execute();
            if (this.one_shot){
                // If this timer is a one-shot, we disable it
                this.active = False;
            }
            // We reset the timer differently, by adding the "set time" with a multiplier
            // this.time is guaranteed to be negative or zero, by dividing by a negative number
            // we have a positive multiplier
            let multiplier = ceil(this.time / -this.set_time);
            this.time = this.time + (multiplier * this.set_time);
        }
    }
}
```

*代码清单：处理剩余时间的另一种可行解法*

第二种做法也有问题：需要计算一个值的向上取整，这可能要多花一点 CPU 时间（不过大多数现代 CPU 做这件事用不了超过一个时钟周期）。

两种做法都成立，对较长的计时器来说，连「朴素」做法也是有效且快速的。选哪种取决于你个人的口味和感觉。

## 补间

补间（inbetweening），也叫「tweening」，是一种让数值随时间「平滑过渡」的方法，通常用在动画上：你设定某个对象的起始与结束位置，以及这段移动要花的时间，剩下的交给程序去完成动画。

这在给 UI 对象做动画时特别有用，能让游戏的手感更精致。

这里介绍几种可以自己编出来的简单补间，并解释它们。

先从*线性*补间开始，通常用下面这个函数：

```javascript
function linearTween(time, begin, change, duration){
    return change * (time / duration) + begin;
}
```

*代码清单：线性补间*

解释一下用到的变量：

- **time**：补间当前的时间。单位可以是任意的（帧、秒、步……），只要和「duration」用同一个单位即可；
- **begin**：被补间的属性的起始值；
- **change**：属性从起始值到目标值之间的变化量；
- **duration**：补间的持续时间。

> **注意**
> 
> 量 (time / duration) 表示补间的「完成百分比」。

某些情况下线性补间不够用，这时就轮到*缓动*出场。

在介绍缓动之前，再分析一遍这个函数：如果把一些数据代进去，你会发现结果永远是：

$$ (change\ in\ property) \cdot (factor) + (beginning\ value)$$

所以我们可以把 `begin` 换成 0、`change` 换成 1 来算出 `factor`，代码大致如下：

```javascript
// We calculate the tweening factor
let factor = linearTween(time, 0, 1, duration);
// Now we change the property we're tweening
object.property = property_original_value + (destination_value - property_original_value) * factor;
```

*代码清单：一个简单缓动函数的示例*

在线性补间下，这个函数退化成 $\frac{time}{duration}$，但现在我们可以把线性补间换成下面这个函数：

```javascript
function easeIn(time, duration, power){
    return (time/duration) ** power;
}
```

*代码清单：缓入（ease-in）*

通过改 `power` 参数，我们改变缓动的行为，让运动在开头慢一些，然后越来越快，直到抵达终点。这叫作「缓入」。

若要「缓出」——动画开始得快、接近结尾时慢下来——我们改用下面这个函数：

```javascript
function easeOut(time, duration, power){
    return 1 - (1 - (time / duration)) ** power;
}
```

*代码清单：缓出（ease-out）*

做点计算，再对已过去的时间加些 if 判断，就能把两者组合成一个「缓入缓出」函数。

```javascript
function easeInOut(time, duration, power){
    let threshold = duration / 2;
    if (time <= threshold){
        return easeIn(time, duration, power);
    }else{
        return easeOut(time,duration, power);
    }
}
```

*代码清单：缓入缓出（ease-in-out）*

显然这些函数有个问题：它们不把值钳制在 0 与 1 之间，这得在运动函数里做，或者加个检查，或者用点数学，例如 `min(calculated_value, 1)`。

```javascript
function clamp(value, min, max){
    // Clamps "value" so it is always between "min" and "max"
    if (value < min){
        return min;
    }
    if (value > max){
        return max;
    }
    return value;
}
```

*代码清单：钳制数值*

这种情况下，用 `0` 和 `1` 作为参数调用钳制函数就能解决问题。

有件事很多人容易忘，但非常重要：你可以给游戏里任何实体或对象的任何属性做补间，例如：

- UI 元素的位置；
- 生命条的宽度；
- 屏幕上地图或罗盘的旋转；
- 昼夜转换时天空的颜色。

一句话：任何能在一定时间内「平滑」地从一种值过渡到另一种值的数值，都可以做补间。

### 弹跳

缓动是让过渡看起来更「自然」的好办法，但自然界里没有什么是绝对精确的：我们可能想稍微冲过头一点再修正回来，让它看起来像一次「弹跳」。

背后的想法是这样：当大约 80% 的时间过去时，属性应该已经冲过它的最大值，超出量在 10% 到 20% 之间（再多就不自然了）。剩下的 20% 时间用来「缓回」最终值。这样就有我们想要的弹性感了。

下面是一个能帮我们做出弹跳效果的函数示例：其中 `t` 表示动画已经过去的时间，$0$ 是动画的起点，$1$ 是动画的终点。

```javascript
function bounce_tween(t){
    // This constant will allow us to overshoot the max value by around 10%
    const c = 1.70158;

    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}
```

*代码清单：一个弹跳补间函数*

## 链式补间

*（本节内容仍在完善中。）*

# 碰撞反应与修正

无论用哪种算法，一旦你确定碰撞确实发生了，接下来就要决定如何应对这次碰撞。你可能想销毁玩家或目标，也可能想修正行为，从而避免物体钻进墙里。

## 判定框与受击框

首先，我们需要说清「受击框」与「判定框」的区别。

这个区别重要到什么程度，取决于你所写的游戏；有时这两个概念会被混为一谈。

**判定框**是一个形状（通常是矩形，见[两个轴对齐矩形之间的碰撞（AABB）]），用来标出某个实体能够*打中*另一个实体的位置。对玩家来说，「判定框」可以是攻击时包住那把剑的区域。

**受击框**则是一个形状，用来标出某个实体能够被另一个实体*打伤*的位置。对玩家来说，「受击框」可以是他们的身体。

![判定框（红色）与受击框（蓝色）的示例](book/images/collision_detection/hithurt.png)

## 碰撞反应的方法

事情发生了：碰撞已经产生，现在两个物体互相重叠在一起。

要以有说服力（不必「真实」）且高效的方式对这件事作出反应，该怎么做？碰撞反应的方法很多，下面将介绍一些最常用的，也顺带介绍几个有意思的。

讲解每一种碰撞反应时，我们都以下面这张图作为参照：

![用作碰撞反应参照的图片](book/images/collision_detection/reaction_reference.svg)

我们会逐个分析每种情形，都取碰撞被检测到的那一刻（此时两个物体已经互相穿透），每种情形对应参照图里的一块。

### 朴素的做法

这是能想到的最简单的方法：物体一钻进墙里，就把它推回到方块的一条边上，同时留意它运动的方向。

#### 工作原理

做法是把 `x` 轴与 `y` 轴分开处理：先更新一个轴，检查由此产生的碰撞，再更新另一个轴，检查新的碰撞。

```javascript
// Naive collision reaction with rectangles
function update(dt){
    // ...
    player.position = player.position + player.speed * dt;
    // Refer to your favourite collision detection and broad/fine passes
    if (collision(player, object)){
        if (player.x_speed > 0){  // going right
            player.position.x = object.rectangle.left;  // reset position
            player.x_speed = 0;  // stop the player
        }
        if (player.x_speed < 0){  // going left
            player.position.x = object.rectangle.right; // reset position
            player.x_speed = 0;  // stop the player
        }
    }
    // Again, refer to your favourite collision detection and broad/fine passes
    if (collision(player, object)){
        if (player.y_speed > 0){  // going down
            player.position.y = object.rectangle.top;  // reset position
            player.y_speed = 0;  // stop the player
        }
        if (player.y_speed > 0){  // going up
            player.position.y = object.rectangle.bottom;  // reset position
            player.y_speed = 0;  // stop the player
        }
    }
    // ...
}
```

*代码清单：朴素碰撞反应的代码*

#### 分析

看看这个方法在每种情形下的表现。

当我们想撞上墙壁时，这个方法是这样工作的：

![朴素方法如何应对与墙壁的碰撞](book/images/collision_detection/naive_reaction_1.svg)

1. 我们把位置向量拆成 $x$ 与 $y$ 两个分量。
2. 我们检查碰撞，如果有，就在 $x$ 轴上朝速度的 $x$ 分量的反方向作出反应。
3. 我们再检查一次碰撞，如果还有，就在 $y$ 轴上朝速度的 $y$ 分量的反方向作出反应。

#### 问题

当我们要用同一套方法去应对水平面上的碰撞时，问题就来了。在这种情况下先处理 x 轴，会带来一些意想不到的意外。

![朴素方法如何应对与地面的碰撞](book/images/collision_detection/naive_reaction_2.svg)

我们需要找到一种办法，来决定应该先修正哪个轴。

### 基于最浅轴的反应方法

这个方法的做法与朴素方法相似，但它优先处理重叠最浅的那个轴。

这需要量出物体在每个轴上的重叠量，稍微麻烦一点，但并不真的昂贵。

![基于最浅轴的反应在水平面上的示例](book/images/collision_detection/shallow_axis_1.svg)

在上图中可以看到，算法选择先解决 $y$ 轴上的碰撞，之后才轮到 x 轴；但既然解决 $y$ 轴就已经解决了这次碰撞，$x$ 轴上就不再作出反应。

![基于最浅轴的反应在竖直面上的示例](book/images/collision_detection/shallow_axis_2.svg)

在这个新情形里，算法选择先解决 $x$ 轴上的碰撞；但既然解决 $x$ 轴就已经解决了这次碰撞，$y$ 轴上就不再作出反应。

```javascript
function solve_collision(player, object){
    /*
     * This algorithm solves a collision between the player
     * and an unmovable object
     * We are assuming the player is moving
     */
    // The overlap will help us decide how to react
    let overlap = get_overlap(player, object);
    if (overlap.x > overlap.y){
        // Y is the "shallow axis"
        if (player.speed.y > 0){
            // Player is going towards the bottom of screen
            player.rect.bottom = object.rect.top;
        }else{
            // Player is going towards the top of the screen
            player.rect.top = object.rect.bottom;
        }
    }else{
        // X is the "shallow axis"
        if (player.speed.x > 0){
            // Player is going right
            player.rect.right = object.rect.left;
        }else{
            // Player is going left
            player.rect.left = object.rect.left;
        }
    }
}
```

*代码清单：基于最浅轴的碰撞反应的一种可能实现*

### 交错进行单轴移动与碰撞检测

这个方法很好理解：把移动拆成 $x$ 与 $y$ 两个分量，先沿第一个分量移动，检查并作出反应，再沿另一个分量移动，再次检查并作出反应。

#### 工作原理

做法是把 $x$ 轴与 $y$ 轴分开处理：先更新一个轴，检查由此产生的碰撞，再更新另一个轴，检查新的碰撞。

```javascript
// Interleaving movement and collision reaction with rectangles
function update(dt){
    // ...
    player.position.x = player.position.x + player.x_speed * dt;
    // Refer to your favourite collision detection and broad/fine passes
    if (collision(player, object)){
        if (player.x_speed > 0){  // going right
            player.position.x = object.rectangle.left;  // reset position
            player.x_speed = 0;  // stop the player
        }
        if (player.x_speed < 0){  // going left
            player.position.x = object.rectangle.right; // reset position
            player.x_speed = 0;  // stop the player
        }
    }
    player.position.y = player.position.y + player.y_speed * dt;
    // Again, refer to your favourite collision detection and broad/fine passes
    if (collision(player, object)){
        if (player.y_speed > 0){  // going down
            player.position.y = object.rectangle.top;  // reset position
            player.y_speed = 0;  // stop the player
        }
        if (player.y_speed > 0){  // going up
            player.position.y = object.rectangle.bottom;  // reset position
            player.y_speed = 0;  // stop the player
        }
    }
    // ...
}
```

*代码清单：交错进行移动与碰撞反应的代码*

#### 分析

看看这个方法在每种情形下的表现。

当我们想落到地面上时，这个方法是这样工作的：

![交错方法如何应对水平面上的碰撞](book/images/collision_detection/interleaving_reference.svg)

1. 我们把移动向量拆成 $x$ 与 $y$ 两个分量。
2. 我们沿 $x$ 轴移动并检查碰撞，在这个例子里没有碰撞。
3. 我们沿 $y$ 轴移动，检查碰撞后发现撞到了地面。
4. 我们对这次碰撞作出反应：把精灵移到地面上方。

### 「快照」法

这个方法稍微复杂一些，但能让你对「如何穿过或撞上某些障碍物」有更细的控制。

这个方法的诀窍是在更新阶段之前给物体的位置拍一张「快照」，再把它与更新后的位置做一系列比较。

```javascript
// Snapshot collision reaction
// All the sprite origins are on the top-left corner of the entity
let snapshot = player_instance.copy();  // The "snapshot"

// Update the player_instance here
player_instance.position = player_instance.position + (velocity * dt);

// Now check for collisions
// ...
for (const block of player_instance.get_collision_list()){
    if ((snapshot.y >= block.y + block.height) && (player_instance.y < block.y + block.height)){
        // We are coming on the block from below, react accordingly
        // Ignoring this reaction will allow players to phase through blocks when coming from below
        player_instance.position.y = block.y + block.height;
    }

    if ((snapshot.y + snapshot.height <= block.y) && (player_instance.y + snapshot.height > block.y)){
        // We are coming on the block from above
        player_instance.position.y = block.y;
        player_instance.on_ground = true;
    }

    if ((snapshot.y + snapshot.width <= block.x) && (player_instance.x > block.x)){
        // We are coming on the block from left
        player_instance.position.x = block.x - player_instance.width;
    }

    if ((snapshot.y >= block.x + block.width) && (player_instance.x < block.x + block.width)){
        // We are coming on the block from right
        player_instance.position.x = block.x + block.width;
    }
}
```

*代码清单：「快照」碰撞反应方法的示例*

这个方法解决了单向可穿越平台带来的问题：与基于速度方向的方法不同，你多了一条信息——上一帧你有没有和这个物体发生碰撞。

*（本节内容仍在完善中。）*

## 两个移动的物体相撞时

到目前为止，我们看到的方法都是移动的物体撞上静止的物体；那如果想对两个都在移动的物体之间的碰撞作出反应呢？

这会需要更多的数学，但并不特别难做到。

首先，我们需要找到「碰撞向量」（记作 $u_{coll}$），它就是用两个物体位置的差算出来的向量。我们只需要方向，所以还要对它归一化（于是它成为 $\hat{u}_{coll}$）。

设想两个物体，位置分别是：$A(x_1, y_1)$ 与 $B(x_2, y_2)$

$$
u_{coll} = (x_2 - x_1, y_2 - y_1)
$$
$$
\hat{u}_{coll} = \frac{u}{||u||}
$$

现在我们需要知道两个物体相对彼此是怎么运动的，这样才能看出是否需要作出反应、以及怎么反应。来算一下物体的「相对速度」。

$$
v_{rel} = (v_{x2} - v_{x1}, v_{y2} - v_{y1})
$$

接着我们要看相对速度如何影响这次碰撞，也就是要把这个速度投影到碰撞向量上。这听起来正是点积的活。

$$
s = \hat{u}_{coll} \cdot v_{rel}
$$
$s$ 可以叫作「碰撞速度」（它是一个标量，不是向量），它给出的正是我们需要知道的东西：如果 $s > 0$，两个物体已经在互相远离，我们什么都不用做。如果 $s < 0$，两个物体正在互相靠近

要对互相靠近的物体作出反应，我们只需按 $s \cdot \hat{u}_{coll}$ 这个因子去改变它们的速度。

对两个移动物体之间的碰撞作出反应的代码大致如下：

```javascript
// First, we prepare some useful functions
function dot_product(u, v){
    return (u.x * v.x) + (u.y * v.y);
}

function scale_vector(factor, v){
    return Vector2D(
        x = factor * v.x,
        y = factor * v.y
    );
}

function magnitude(v){
    return Math.sqrt(dot_product(v, v));
}

// ...
if collides(obj1, obj2){
    // Here we know that obj1 and obj2 are colliding, and we assume
    // they are moving

    // Since the "position" field is a vector, we can easily calculate "ucoll"
    let ucoll = obj2.position - obj1.position;
    // Now we calculate its relative unit vector
    let unit_ucoll = ucoll / magnitude(ucoll);
    // Let's calculate the relative velocity of the objects, since
    // the "velocity" field is a vector, that's easy
    let vrel = obj2.velocity - obj1.velocity;
    // Now we calculate s
    let s = dot_product(unit_ucoll, vrel);
    // If s < 0, we need to change the velocity of the objects
    if (s < 0){
        obj2.velocity += scale_vector(s, unit_ucoll);
        obj1.velocity += scale_vector(s, unit_ucoll);
    }
    // ...
}
// ...
```

*代码清单：两个移动物体之间碰撞反应的代码*

这个简化过的例子有几点需要考虑：

- 假设移动的物体质量相同。如果质量不同，算法要改一点。
- 假设碰撞是「完全弹性」的，也就是说（用数学的说法）「恢复系数」永远是 1（撞击没有任何一部分被「吸收」）。

要做一个像样的物理引擎超出了本书的范围，所以这里就停在简化版。

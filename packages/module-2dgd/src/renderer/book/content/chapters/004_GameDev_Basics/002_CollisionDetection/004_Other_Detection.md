# 其他碰撞检测方法

## 计算瓦片的位置

当你用瓦片搭建关卡时，想靠四叉树或暴力穷举来限制游戏里的碰撞检测次数，可能反而比其他方法更难。

用一点数学，大概是找出发生了哪些碰撞最简单、也最高效的办法。

拿一个示例关卡来看：

![基于瓦片的示例关卡](book/images/collision_detection/Tile_Calc_Example_Level_1.png)

如果一个游戏实体正在下落，就像下面这个例子：

![基于瓦片的示例：下落](book/images/collision_detection/Tile_Calc_Falling.png)

用简单的轴对齐包围盒（AABB）碰撞检测，我们只需要检查精灵最低处的两个点有没有和关卡里的某个瓦片撞上。

首先，把关卡看成由瓦片组成的二维数组，且所有瓦片尺寸相同；那么显然有两个用不同尺度工作的游戏实体：角色逐像素移动，地面却以瓦片为单位。我们需要一个东西来做换算。

假设 `TILE_WIDTH` 与 `TILE_HEIGHT` 是单个瓦片的尺寸，就有了下面这个函数：

```javascript
const TILE_WIDTH = 32;
const TILE_HEIGHT = 32;

function convert_pixels_to_tile(x, y){
    // Converts a point into tile coordinates
    let tile_x = Math.floor(x / TILE_WIDTH);
    let tile_y = Math.floor(y / TILE_HEIGHT);
    let to_return = [tile_x, tile_y];
    return to_return;
}
```

*代码清单：把玩家坐标换算成瓦片坐标*

要知道该检查哪些瓦片会不会碰撞，只需检查那两个红点（见上图），用换算函数处理它们，然后对它们做一次简单的 AABB 检查。

```javascript
const TILE_WIDTH = 32;
const TILE_HEIGHT = 32;

class Rectangle{
    // A rectangle will represent the player
    constructor(){
        this.corner = new Point();
        this.width = 0;
        this.height = 0;
    }
}

function convert_pixels_to_tile(x, y){
    // Converts a point into tile coordinates
    let tile_x = Math.floor(x / TILE_WIDTH);
    let tile_y = Math.floor(y / TILE_HEIGHT);
    let to_return = [tile_x, tile_y];
    return to_return;
}

// We assume the player is falling, so no check will be shown here
let points_to_check = [
    Point(player.corner.x, player.corner.y + player.height),
    Point(player.corner.x + player.width, player.corner.y + player.height),
]
for (const point in points_to_check){
    let detected_tile_coordinates = convert_pixels_to_tile(point.x, point.y);
    let detected_tile = get_tile(detected_tile_coordinates[0], detected_tile_coordinates[1]);
    if (AABB(player, detected_tile.rectangle)){
        // React to the collision
        // ...
    }
}
```

*代码清单：基于瓦片的碰撞检测*

考虑到这个算法自己就算出了可能碰撞的瓦片，可以说它的复杂度是 `O(n)`，其中 `n` 等于算出来的、可能碰撞的瓦片数量。

如果物体比单个瓦片更大，就像下面这个例子：

![带一个更大物体的基于瓦片的示例关卡](book/images/collision_detection/Tile_Calc_Example_Level_2.png)

我们就需要先算出一系列中间点（用 `TILE_WIDTH` 与 `TILE_HEIGHT` 这两个尺寸来算），用它们来做检测

![带一个更大物体的基于瓦片的示例：下落](book/images/collision_detection/Tile_Calc_Falling_2.png)

再用同样的方法，就能找出发生碰撞的瓦片，计算量比上一个算法多不了多少；实际上完全可以拿一模一样的算法，只换一份待检测点的列表。

## 「瓦片 + 偏移」法

对于重度依赖网格的游戏，这是个非常好用的技巧：玩家只能朝四个正方向移动，移动也是基于瓦片的。

所谓「基于瓦片的移动」，意思是只要你朝某个方向按下，哪怕时间短到极致（哪怕只有一帧），玩家就会朝那个方向移动一整块瓦片（不管这块瓦片有多大）。

这类碰撞检测的思路非常简单：有些瓦片被标记为墙。当玩家想朝某个方向移动时，游戏会检查所选方向上的那块瓦片：如果是墙，移动就被挡住；如果可以通过，游戏就用补间（通常用一个偏移参数）让玩家在两块瓦片之间移动过去。

```javascript
class TiledPlayer{
    constructor(){
        this.offset = new Vector2D(0, 0);
        this.current_position = new Vector2D(10, 10);
        this.next_position = new Vector2D(10, 10);
    }

    update(dt){
        // ...
        // Check which direction is the player going
        if (KEYBOARD.Up_Arrow_Pressed){
            this.offset.y = -1;
        }
        if (KEYBOARD.Down_Arrow_Pressed){
            this.offset.y = 1;
        }
        if (KEYBOARD.Right_Arrow_Pressed){
            this.offset.x = 1;
        }
        if (KEYBOARD.Left_Arrow_Pressed){
            this.offset.x = -1;
        }
        // Get the destination tile
        this.next_position = this.current_position + this.offset;
        // Is the tile a wall?
        if (!MAP.get_tile(this.next_position).isWall()){
            // No, move the player to the new tile
            this.current_position = this.next_position;
        }
        // ...
    }
}
```

*代码清单：「瓦片 + 偏移」碰撞检测*

这段代码只展示了如何更新玩家的内部状态，而这正是我们关心的部分。可以看到代码极其简单，于是它成了一个不占多少资源的很好的碰撞检测算法。这个算法还可以扩展改进：把与墙以外的其他东西（也许是敌人单位？）的碰撞也一并处理。

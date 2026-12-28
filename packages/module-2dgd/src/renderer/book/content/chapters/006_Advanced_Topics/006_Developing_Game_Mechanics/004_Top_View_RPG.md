# 俯视 RPG 类游戏

## 处理高度

说到俯视 RPG 游戏，高度是让游戏在视觉上更有吸引力的一种手段。下面看看在游戏里怎么处理高度。

### 假装有高度

在俯视 RPG 游戏里处理高度最简单的办法，就是压根不处理。只要瓦片集足够好，玩家可能根本不会察觉。

看下面这个简单的例子：

![RPG 中伪高度的简单例子 [1]](book/images/developing_mechanics/fake_height_1.png)

这可以看成一块「压扁了的」屏幕：碰撞很少，效果全靠瓦片集「卖」出去。

![少量碰撞如何「卖」出高度效果 [1]](book/images/developing_mechanics/fake_height_2.png)

上一张图里红色的部分是带碰撞的瓦片：楼梯没有任何特殊之处，它们被当成和其他「平地」一样的瓦片，是贴图卖出了楼梯的效果。

想画多复杂都行：

![更复杂的伪高度例子 [1]](book/images/developing_mechanics/fake_height_3.webp)

而路径依然相对简单、平坦，从下到上。

![即使瓦片地图很复杂，高度效果还是靠贴图卖出来 [1]](book/images/developing_mechanics/fake_height_4.png)

如果你擅长做地图，这种简单的做法就足以做出可信的效果、让场景有变化，而不必去啃那些涉及图层交换之类操作的复杂算法。

### 真正处理高度

*（本节内容仍在完善中。）*

> **注**
>
> [1] Dungeon Tileset，在 [https://opengameart.org/content/dungeon-tileset](https://opengameart.org/content/dungeon-tileset) 上声明为公有领域

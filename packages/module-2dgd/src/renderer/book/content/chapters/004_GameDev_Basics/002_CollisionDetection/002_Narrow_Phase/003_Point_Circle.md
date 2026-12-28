# 点与圆之间的碰撞

现在把圆加进来。圆有两个主要特征：**圆心**和**半径**。

![点与圆碰撞检测的参考图](book/images/collision_detection/point_circle.svg)

可以看到，圆心到我们这个点的距离可以用下面的公式表示：

$$d = r + x$$

其中 `r` 是圆的半径，`x` 是圆心与该点之间距离的差值（可以是负数）：

$$x = d - r$$

当 $x \leq 0$ 时，点位于圆内，也就是说：

$$x \leq 0 \Leftrightarrow d - r \leq 0 \Leftrightarrow d \leq r$$

用几句话表述就是：

> 当一个点与圆心的距离*小于或等于*半径时，就认为这个点在圆内。

所以我们需要一个计算两点之间距离的函数，再用它来判断一个点是否在圆内。

一个例子如下：

```javascript
class Circle{
    // Let's define a circle class/structure
    constructor(){
        this.center = new Point();
        this.radius = 0;
    }
}

function distance(A, B){
    // Calculates the distance between two points
    return Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2);
}

function circle_point_collision(A, B){
    return distance(A.center, B) <= A.radius;
}
```

*代码清单：点与圆的碰撞检测*

虽然计算上稍重一些，这个算法仍然运行在 O(1)。

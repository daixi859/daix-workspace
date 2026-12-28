# 直线／点碰撞

我们可以用两个端点来表示一条线段，这是表示直线非常省事的一种方式（就两个点）。那么，怎么知道一个点是否与一条直线碰撞呢？

要知道一个点是否与一条直线碰撞，我们需要……三角形！

每个三角形都可以用 3 个点表示，而且有一个非常有用的定理可以拿来用：

> 任意两条边的长度之和，必须大于或等于剩下那条边的长度。

于是，给定三角形 ABC：

![三角形不等式定理的示例](book/images/collision_detection/triangle_ineq1.svg)

就得到下面 3 个不等式：

$$ \overline{AB} + \overline{BC} \geq \overline{AC} $$
$$ \overline{AC} + \overline{BC} \geq \overline{AB} $$
$$ \overline{AB} + \overline{AC} \geq \overline{BC} $$

对我们更有意思的是：当三角形的一个顶点**落在**它的对边上时，三角形退化了：

![退化三角形的示例](book/images/collision_detection/triangle_ineq2.svg)

定理也跟着退化，变成下面这样：

$$ \overline{AC} + \overline{BC} = \overline{AB}$$

所以，我们可以算出这个点到直线两个端点的距离，并且知道：当这两个距离之和等于直线的长度时，点就与直线碰撞了。

写成代码，大致是这样的：

```javascript
class Point{
    // Rewritten as a memo
    constructor(){
        this.x = null;
        this.y = null;
    }
}

class Line{
    constructor(){
        this.A = new Point();
        this.B = new Point();
    }
}

function distance(A, B){
    // Calculates the distance between two points
    return Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2);
}

function line_point_collision(pt, ln){
    // First, let's calculate the length of the line
    let length = distance(ln.A, ln.B);
    // Now let's calculate the distance between the point pt
    // and the point "A" of the line
    let pt_a = distance(ln.A, pt);
    // Same Goes for the distance between pt and "B"
    let pt_b = distance(ln.B, pt);
    // Now for the detection
    if (pt_a + pt_b == length){
        return true;
    }else{
        return false;
    }
}
```

*代码清单：直线与点的碰撞检测*

在这里加一个「缓冲区」也可能很有用，这样碰撞检测不至于过于生硬和精确。真到了那种情况，可以去看看[直线对圆](#/book/p4-collisiondetection-narrow-phase-line-circle)算法，那里的半径就是「点」的近似。

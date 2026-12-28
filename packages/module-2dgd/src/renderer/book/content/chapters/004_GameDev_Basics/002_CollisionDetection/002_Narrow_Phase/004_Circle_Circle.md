# 两个圆之间的碰撞

现在把另一个圆也加进来，用和前面差不多的方式思考：

![圆与圆碰撞检测的参考图](book/images/collision_detection/circle_circle.svg)

可以看到，两圆圆心之间的距离可以用下面的公式表示：

$$ d = r_1 + x + r_2 $$

其中 $r_1$ 与 $r_2$ 是半径，$x$ 定义如下：

$$ x = d - (r_1 + r_2) $$

和之前一样，我们的 $x$ 可以是负数；也就是说当 $x \leq 0$ 时两圆发生碰撞，即：

$$ x \leq 0 \Leftrightarrow d - (r_1 + r_2) \leq 0 \Leftrightarrow d \leq r_1 + r_2$$

再用文字把这个概念表述一遍：

> 当两个圆的圆心距离小于或等于它们的半径之和时，这两个圆发生碰撞

用伪代码表示就是：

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

function circle_circle_collision(A, B){
    return distance(A.center, B.center) <= A.radius + B.radius;
}
```

*代码清单：圆与圆的碰撞检测*

同样，这个算法执行的操作次数是常数，所以运行时间为 O(1)。

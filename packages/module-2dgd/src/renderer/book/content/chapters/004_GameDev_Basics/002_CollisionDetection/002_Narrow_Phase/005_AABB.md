# 两个轴对齐矩形之间的碰撞（AABB）

这是游戏里最常用的碰撞检测之一：它比其他几种碰撞检测稍微复杂一点，但计算上依然很容易实现。这种做法通常叫「轴对齐包围盒」碰撞检测，也就是 AABB。

先讲一点理论。我们有两个正方形：

![AABB 碰撞检测中使用的例子](book/images/collision_detection/AABB1.svg)

要判断是否可能发生碰撞，需要检查其中一个矩形的一条边是否位于另一个矩形的「内部」（也就是夹在它的上下两条边之间）：

![上下检查](book/images/collision_detection/AABB2.svg)

在这个例子里，我们知道第二个矩形的「上边」（蓝色高亮）的 `y` 坐标，落在第一个矩形上下两条边的 `y` 坐标（红色高亮）之间。

不过这只是必要条件，并不充分：有些情况下这个条件满足了，两个矩形却没有碰撞：

![只做上下检查还不够](book/images/collision_detection/AABB3.svg)

所以还需要用类似的方式检查其他几条边：

![一次左右检查的示例](book/images/collision_detection/AABB4.svg)

对其中一个矩形的四条边，都得做一遍这样的检查。

现在可以写点代码了。这里假设矩形用左上角（通常如此）加宽和高来定义：

```javascript
class Point{
    // Rewritten as a memo
    constructor(){
        this.x = null;
        this.y = null;
    }
}

class Rectangle{
    constructor(){
        this.corner = new Point();
        this.width = 0;
        this.height = 0;
    }
}

function rect_rect_collision(A, B){
    if ((A.corner.x < B.corner.x + B.width) &&
       (A.corner.x + A.width > B.corner.x) &&
       (A.corner.y < B.corner.y + B.height) &&
       (A.corner.y + A.height > A.corner.y)){
        return True;
    }else{
        return False;
    }
}
```

*代码清单：轴对齐包围盒碰撞检测*

这个复合条件检查四件事：

- 矩形 A 的左边在矩形 B 右边的**左侧**；
- 矩形 A 的右边在矩形 B 左边的**右侧**；
- 矩形 A 的上边在矩形 B 下边的**上方**；
- 矩形 A 的下边在矩形 B 上边的**下方**。

四项检查全为真，就发生了碰撞。

要真正弄懂这个算法，最好的办法是手算一遍，说服自己它是对的。

这个算法非常轻，但需要检查碰撞的对象一多，也会很快把 CPU 压得吃不消。后面会看到如何限制检查次数，让碰撞检测不再那么消耗宝贵的 CPU 周期。

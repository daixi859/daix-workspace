# 两个点之间的碰撞

这是最简单的情形：点是只有一维的对象，两个点能发生碰撞的唯一方式，就是它们拥有相同的坐标。

一个示例算法如下：

```javascript
function point_collision(A, B){
    return A.x == B.x && A.y == B.y;
}
```

*代码清单：点到点的碰撞检测*

这个算法包含常数次操作，所以运行时间为 O(1)。

由于计算机里的数字可以**非常**精确，两个点之间的碰撞可能精确得有点过头，所以在点周围留一段「缓冲区」也许有用：这样当两个点**大致在同一个位置**时，就可以说它们碰撞了。

这种情况里，做一次[点与圆](#/book/p4-collisiondetection-narrow-phase-point-circle)的检测可能有用得多，甚至可以做[圆与圆](#/book/p4-collisiondetection-narrow-phase-circle-circle)的碰撞检测；那种情况下，「半径」就是一个点的「近似」。

如果你改用另一种不涉及开平方的方法，可以用 epsilon 值来得到近似的碰撞。这种情况下碰撞区域不是圆的，而是方的。

```javascript
def point_collision(A, B):
    epsilon = 0.0001  # Let's take a sufficiently low value
    # If both coordinates are "close enough", we trigger a collision.
    # We take the absolute value, just in case some subtractions end up being negative.
    return abs(A.x - B.x) <= epsilon and abs(A.y - B.y) <= epsilon
```

*代码清单：带 epsilon 值的点到点碰撞检测*

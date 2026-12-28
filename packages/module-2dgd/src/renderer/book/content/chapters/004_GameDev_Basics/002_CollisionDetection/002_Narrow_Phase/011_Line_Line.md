# 直线／直线碰撞

只要弄懂了几何内部的运作方式，直线／直线碰撞实现起来相当简单；但我们得先讲清这个算法背后的思路，所以……**数学警告！！**

先看下面这张图：

![直线／直线碰撞的示例图](book/images/collision_detection/line_line.svg)

直线 A 上的任意一点 $P_a$ 可以用下面的公式表示：

$$ P_a = P_1 + u_a \cdot (P_2 - P_1) $$

换成基于坐标的方程组就是：

$$
\begin{cases}
x_a = x_1 + u_a \cdot (x_2 - x_1)\\
y_a = y_1 + u_a \cdot (x_2 - x_1)
\end{cases}
$$

这说明直线 A 上的任何一点，都可以用它的起点 $P_1$，加上一个比例（由 $u_a$ 表示）乘以向量 $P_2 - P_1$ 来表示。

这也意味着 $0 \leq u_a \leq 1$，否则这个点就不在线段上。

同理，直线 B 上的任意一点 $P_b$ 可以表示为：

$$ P_b = P_3 + u_b \cdot (P_4 - P_3) $$

即：

$$
\begin{cases}
x_b = x_3 + u_b \cdot (x_4 - x_3)\\
y_b = y_3 + u_b \cdot (x_4 - x_3)
\end{cases}
$$

当 $P_a = P_b$ 时两条直线碰撞，于是得到下面的方程组：

$$
\begin{cases}
x_1 + u_a \cdot (x_2 - x_1) = x_3 + u_b \cdot (x_4 - x_3)\\
y_1 + u_a \cdot (y_2 - y_1) = y_3 + u_b \cdot (y_4 - y_3)
\end{cases}
$$

需要在 $u_a$ 和 $u_b$ 两个变量上求解它。

结果是：

$$
\begin{cases}
u_a = \frac{(x_4 - x_3) \cdot (y_1 - y_3) - (y_4 - y_3) \cdot (x_1 - x_3)}{(y_4 - y_3) \cdot (x_2 - x_1) - (x_4 - x_3) \cdot (y_2 - y_1)}\\
u_b = \frac{(x_2 - x_1) \cdot (y_1 - y_3) - (y_2 - y_1) \cdot (x_1 - x_3)}{(y_4 - y_3) \cdot (x_2 - x_1) - (x_4 - x_3) \cdot (y_2 - y_1)}
\end{cases}
$$

把任一个结果代回对应的直线方程，就能得到交点（这在某些粒子效果里也许有用）。

关于这个解，还有几点要说明：

- 如果 $u_a$ 和 $u_b$ 方程的分母等于零，两条直线平行
- 如果 $u_a$ 与 $u_b$ 的分子和分母同时为零，两条直线重合
- 如果同时满足 $0 \leq u_a \leq 1$ 与 $0 \leq u_b \leq 1$，两条线段碰撞。

现在可以把这些数学翻成代码了：

```javascript
function lineLineCollision(x1, y1, x2, y2, x3, y3, x4, y4){
    // Let's calculate the denominator, this will allow us to avoid a
    // "divide by zero" error
    let den = ((y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1));

    if (den == 0){
        // The lines are parallel
        return false;
    }

    let uA = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / den;
    let uB = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / den;

    // Let's see if uA and uB tell us the lines are colliding
    if ((uA >= 0 && uA <= 1) && (uB >= 0 && uB <= 1)){
        return true;
    }

    // If not, they don't collide
    return false;
}
```

*代码清单：直线／直线碰撞检测的实现*

这种碰撞检测算法在基于线条的解谜游戏里很有用，比如解缠结（untangle）类谜题。

# 点／三角形碰撞

要判断一个点是否在三角形内部，有一个可行的做法：用一点几何知识。

我们可以用*海伦公式*算出原三角形的面积，再把它与 3 个小三角形的面积之和相比较——这 3 个小三角形，各由原三角形的两个顶点和我们要测试的那个点组成。

![点／三角形碰撞检测：划分成子三角形](book/images/collision_detection/point_triangle.svg)

如果这 3 个面积之和（图中用不同颜色表示）等于原先算出的面积，那么我们就知道这个点在三角形内部。

来看代码：

```javascript
function point_triangle_collision(px, py, x1, y1, x2, y2, x3, y3){
    let original_area = Math.abs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1));
    let area1 = Math.abs((x1-px)*(y2-py) - (x2-px)*(y1-py));
    let area2 = Math.abs((x2-px)*(y3-py) - (x3-px)*(y2-py));
    let area3 = Math.abs((x3-px)*(y1-py) - (x1-px)*(y3-py));
    if (area1 + area2 + area3 == original_area){
        return true;
    }else{
        return false;
    }
}
```

*代码清单：点／三角形碰撞检测*

接着看怎么修改这个算法，让它留出一点余量——因为我们可能对算法要求了过高的精度。做法是引入 epsilon 值。

我们的主要判据是：我们造出的 3 个三角形的面积之和（$A_1,A_2,A_3$）等于原三角形的面积（$A_0$）。用数学语言写就是：

$$ A_1 + A_2 + A_3 = A_0$$

这个等式也可以改写成这样：

$$ A_1 + A_2 + A_3 - A_0 = 0$$

由于可能存在精度问题，我们知道总有一些数值会让上面的等式不成立，所以我们挑一个愿意接受的「足够小的误差」，比如 $\epsilon = 0.0001$，改用下面这个判据：

$$ | A_1 + A_2 + A_3 - A_0 | < \epsilon$$

如果愿意，还可以把它展开成

$$ -\epsilon < A_1 + A_2 + A_3 - A_0 < \epsilon $$

代码改动不大，不过为了清楚起见，还是把完整的列在下面：

```javascript
function point_triangle_collision(px, py, x1, y1, x2, y2, x3, y3){
    // We accept anything that is closer than 1/1000th of unit
    const epsilon = 0.0001;
    let original_area = Math.abs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1));
    let area1 = Math.abs((x1-px)*(y2-py) - (x2-px)*(y1-py));
    let area2 = Math.abs((x2-px)*(y3-py) - (x3-px)*(y2-py));
    let area3 = Math.abs((x3-px)*(y1-py) - (x1-px)*(y3-py));
    if (Math.abs(area1 + area2 + area3 - original_area) < epsilon){
        return true;
    }else{
        return false;
    }
}
```

*代码清单：带 epsilon 的点／三角形碰撞检测*

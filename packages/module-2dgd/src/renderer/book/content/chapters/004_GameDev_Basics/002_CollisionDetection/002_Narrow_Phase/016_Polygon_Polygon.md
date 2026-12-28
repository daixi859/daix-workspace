# 多边形／多边形碰撞

走到这里，就是最后的边疆了：多边形与多边形的碰撞检测。我们翻过了好多页的概念与推理才抵达这里，现在手里的工具足以对付这些更复杂的碰撞检测方法之一。

记住：我们要检查的是两个**凸**多边形是否发生碰撞，先看一张示例图。

![多边形／多边形碰撞检测用到的示例图](book/images/collision_detection/polygon_polygon.svg)

这里能看到 4 种情况，从最简单到最困难：

- 正方形 **D** 在多边形外部；
- 五边形 **B** 完全在多边形内部
- 八边形 **E** 与七边形 **C** 碰撞，且 **C** 有一个顶点落在 **E** 内部；
- 七边形 **C** 与六边形 **A** 碰撞，但 **C** 没有任何一个顶点落在 **A** 内部；

涉及 **A** 与 **E** 的情况，可以用「多边形与直线」碰撞检测轻松解决；涉及 **B** 的情况，做一次「多边形与点」检查就能判断。

下面看算法：

```javascript
// ...
function polygon_polygon(p1, p2){
    // First we do a polygon vs line check for all the edges
    for (let i = 0; i < p2.vertices.length; i++){
        let j = i + 1;
        if (j == p2.vertices.length){
            // Wrap around in case we get to the end
            j = 0;
        }
        let temp_line = Line.fromPoints(p2.vertices[i], p2.vertices[j]);
        if (polygon_line(p1, temp_line)){
            // We have a hit
            return true;
        }
    }
    // Now we check in case one polygon contains the other, we can just check a single vertex
    if (polygon_point(p1, p2.vertices[0]) || polygon_point(p2, p1.vertices[0])){
        return true;
    }
    // None of the checks was triggered, there is no collision
    return false;
}
```

*代码清单：多边形与多边形碰撞检测*

如你所见，这个算法相当短，但它建立在许多我们已经学过的算法之上，所以这几行代码背后藏着大量「隐藏的复杂度」。

> **提示**
> 
> 先加一层（轴对齐）包围盒之间的检查，可以让算法跑得稍微快一些：这会大幅减少「直线与多边形」和「点与多边形」检查的次数，代价是发生碰撞时算法略微更重。

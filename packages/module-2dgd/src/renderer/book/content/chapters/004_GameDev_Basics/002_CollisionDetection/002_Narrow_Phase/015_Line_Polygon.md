# 直线／多边形碰撞

直线与多边形的碰撞检测算法，跟我们前面见过的那些其实没什么不同。先看一张图，上面画出了我们所能想到的所有情况：

![直线／多边形碰撞检测用到的示例图](book/images/collision_detection/line_poly.svg)

这里能看到 4 种情况（这次是真的四种）：

- **直线 $\overline{AB}$：** 线段完全在多边形内部（两端也算在内）；
- **直线 $\overline{CD}$：** 线段部分落在多边形内部（其中一个端点落在多边形里）；
- **直线 $\overline{EF}$：** 线段穿过多边形，但两个端点都在多边形外部；
- **直线 $\overline{GH}$：** 线段完全在多边形外部；

涉及直线 $\overline{AB}$ 与直线 $\overline{CD}$ 的情况，可以用点／多边形碰撞检查判断是否有端点落在多边形内部来解决。

涉及直线 $\overline{EF}$ 的情况，可以拿 $\overline{EF}$ 与多边形的每一条边做直线／直线碰撞检查来解决。

下面看完整算法：

```javascript
// ...
function line_polygon(line, poly){
    // First of all, let's check if either of the line ends are inside the polygon
    // This covers cases AB and CD
    if (polygon_point(poly, line.A)){
        // One of the ends is inside the polygon, we have a hit
        return true;
    }
    if (polygon_point(poly, line.B)){
        // One of the ends is inside the polygon, we have a hit
        return true;
    }
    // Now we check for case EF
    for (let i = 0; i < poly.vertices.length ; i++){
        // We iterate through all the vertices
        let j = i + 1;
        // If we get to the end, we wrap around j
        if (j == poly.vertices.length){
            j = 0;
        }
        let temp_line = Line.fromPoints(poly.vertices[i], poly.vertices[j]);
        if (line_line_collsion(temp_line, line)){
            return true;
        }
    }
    if (line_line_collision(temp_line, line)){
        return true;
    }
    // If none of the previous checks was triggered, we don't have a collision
    return false;
}
```

*代码清单：多边形与直线碰撞检测*

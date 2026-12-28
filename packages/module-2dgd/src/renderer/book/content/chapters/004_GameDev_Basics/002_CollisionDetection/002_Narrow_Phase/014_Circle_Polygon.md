# 圆／多边形碰撞

最难的话题之一已经解决了，现在可以看任意凸多边形之间其他类型的碰撞检测：其中之一就是所谓的「圆与多边形」碰撞检测。

先看一张示例图：

![圆／多边形碰撞检测用到的示例图](book/images/collision_detection/circle_polygon.svg)

这里能看到一个圆与一个多边形之间碰撞（以及不碰撞）的四种不同情况（如果你眼力足够尖，可能已经发现少算了第五种情况，不过我们很快就会说到它）：

- **情况 A：** 圆完全在多边形内部；
- **情况 B：** 圆部分落在多边形内部，圆心在多边形**内部**；
- **情况 C：** 圆部分落在多边形内部，圆心在多边形**外部**；
- **情况 D：** 圆完全在多边形外部。

情况 A 和情况 B 可以用点／多边形检查一起解决，其中的点取圆心；情况 C 则可以用圆与多边形每条边之间的直线／圆检查来解决。

那「缺失的第五种情况」呢？就是它：

![圆／多边形检查的一个边界情况](book/images/collision_detection/circle_polygon_2.svg)

这种情况里，圆把多边形整个包住，而圆心落在多边形区域之外，所以情况 A 和情况 B 用的检查不管用，情况 C 用的检查也一样不管用。

这是一个极其罕见的边界情况：通常游戏的检查跑得足够快，远在这个边界情况露面之前，你早就落进情况 C 了。万一真的碰上，只需要检查是否存在某个多边形顶点落在圆内。

完整算法如下：

```javascript
// ...
function circle_polygon(poly, circ){
    // Case C (and partly B) are less resource-intensive than
    // a point/polygon check, so let's do them first
    for (let i = 0; i < poly.vertices.length; i++){
        // We iterate through all the vertices
        let j = i + 1;
        // If we get to the end, we wrap around j
        if (j == poly.vertices.length){
            j = 0;
        }
        let temp_line = Line.fromPoints(poly.vertices[i], poly.vertices[j]);
        // In case we find a hit, we already know there is a collision
        if (line_circle_collision(circ, temp_line)){
            return true;
        }
    }
    // Now Let's check for cases "A" and "B"
    if (polygon_point(poly, circ.center)){
        // If the center is inside the polygon, we have a collision
        return true;
    }
    // Now let's check for the rare edge-case: if this case happens, all the vertices
    // are inside the circle, so we can only check one of them
    if (circle_point_collision(circ, poly.vertices[0])){
        // If any vertex is inside the circle, we have a collision, so we check the first
        return true;
    }
    // If none of the checks above returned, we don't have a collision (case D)
    return false;
}
```

*代码清单：多边形与圆碰撞检测*

# 点／矩形碰撞

想知道一个点是否与一个矩形碰撞非常简单：只要检查这个点的坐标是否在矩形内部就行。

```javascript
function pointRectCollision(x1, y1, rectx, recty, rectwidth, rectheight){
    // We check if the point is inside the rectangle
    return x1 >= rectx && x1 <= rectx + rectwidth && y1 >= recty && y1 <= recty + rectheight;
}
```

*代码清单：点／矩形碰撞检测*

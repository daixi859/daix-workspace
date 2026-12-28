# 直线／矩形碰撞

有了前面关于直线／直线碰撞检测的说明，搭一个直线／矩形算法就很容易了；只需要分清一种情形：线段完全落在矩形内部时，要不要把它算作碰撞。

```javascript
function lineLineCollision(x1, y1, x2, y2, x3, y3, x4, y4){
    // our previous implementation of the line/line collision detection
    // ...
}

function pointRectCollision(x1, y1, rectx, recty, rectwidth, rectheight){
    // our previous implementation of a point/rectangle collision detection
    // ...
}

function lineRectangleCollision(x1, y1, x2, y2, rectx, recty, rectwidth, rectheight){
    // If we want to test if a line is completely inside of a rect, we just need
    // to see if any of its endpoints is inside the rectangle
    if (pointRectCollision(x1, y1, rectx, recty, rectwidth, rectheight) || pointRectCollision(x2, y2, rectx, recty, rectwidth, rectheight)){
        // At least one of the ends of the segment is inside the rectangle
        return true;
    }
    // Now to test the rectangle against the line, if it's not completely inside
    let left = lineLineCollision(x1, y1, x2, y2, rectx, recty, rectx, recty + rectheight);
    let right = lineLineCollision(x1, y1, x2, y2, rectx + rectwidth, recty, rectx + rectwidth, recty + rectheight);
    let top = lineLineCollision(x1, y1, x2, y2, rectx, recty, rectx + rectwidth, recty);
    let bottom = lineLineCollision(x1, y1, x2, y2, rectx, recty + rectheight, rectx + rectwidth, recty + rectheight);

    if (left || right || top || bottom){
        // We hit one of the sides, we are colliding
        return true;
    }

    // In any other case, return false
    return false;
}
```

*代码清单：直线／矩形碰撞检测的实现*

在 AI 算法里检测「视线」时，这个算法会很有用。

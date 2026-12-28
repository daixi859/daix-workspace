# 像素级精确碰撞

像素级精确碰撞是精度最高的一种碰撞检测，但也是迄今为止最慢的一种。

做碰撞检测时，常用的办法是用**位掩码**，也就是精灵的「每像素 1 位」表示（白色通常算作「1」，黑色算作「0」）。

![用来讲解像素级精确碰撞的两张位掩码](book/images/collision_detection/bitmasks.png)

对两张位掩码逐像素执行逻辑「与」运算，并把精灵的位置算进去：只要第一次「与」运算返回「真」，就说明发生了碰撞。

![两张位掩码发生碰撞，返回「真」的「与」运算被高亮成白色](book/images/collision_detection/bitmasks2.png)

```javascript
class Color{
    constructor(){
        this.colorData = [];
    }

    isWhite(){
        // ...
    };
}

class Bitmask{
    constructor(){
        this.data = [];  // An array of Color() classes
    }
    getColor(x, y){
        // ...
    };
    // ...
}

class Sprite{
    constructor(){
        this.bitmask = new Bitmask();
        this.x = null;
        this.y = null;
        this.width = 0;
        this.height = 0;
    }
}

function pixel_perfect_collision(A, B){
    // Calculate the intersecting rectangle to limit checks
    let x1 = max(A.x, B.x);
    let x2 = min((A.x + A.width), (B.x + B.width));

    let y1 = max(A.y, B.y);
    let y2 = min((A.y + A.height), (B.y + B.height));

    // For each pixel in the intersecting rectangle, let's check
    for (let y = y1; y <= y2; y++){
        for (let x = x1; x <= x2; x++){
            // We're working in the intersecting triangle, so we'll need to
            // rework our coordinates
            let a = A.bitmask.getColor(x - A.x, y - A.y);
            let b = B.bitmask.getColor(x - B.x, y - B.y);

            if (a.isWhite() && b.isWhite()){
                return true;
            }
        }
    }

    // If no collision is occurred by the end of the checking, we're safe
    return false;
}
```

*代码清单：像素级精确碰撞检测的一种可能实现*

这个算法的时间复杂度是 $O(n \cdot m)$，其中 $n$ 是第一张位掩码的像素总数，$m$ 是第二张位掩码的像素总数。

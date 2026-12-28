# 点／多边形碰撞

到了这里，就是精筛阶段碰撞检测里最复杂的内容：检测任意凸多边形之间的碰撞。

> **注意**
> 
> 本书只讨论「不带洞」的凸多边形，这也是你最常遇到的情形。

先讲几个定理和前提，它们会在搭建「多边形对多边形」碰撞检测算法的路上帮到我们。

## 若尔当曲线定理

想象一个平面，比如我们的 2D 屏幕：在平面上画一条不自交的连续闭合曲线，就得到一条*若尔当曲线*。这条曲线把平面分成两个不同的区域：「内部」和「外部」。

![若尔当曲线的一个例子](book/images/collision_detection/jordan_curve_1.svg)

任何不自交的多边形（凸的、凹的都算）都可以看作一条若尔当曲线，也就是说我们可以（用程序）轻松判断一个点在多边形内部还是外部。至少「凸」的情形如此。

取一个凸多边形，再取它内部的一个点：可以看到，如果我们在多边形外部取一个点（不碰撞的点），在「内部点」和这个被选中的点之间连一条直线，这条直线必定会与多边形的某条边相交。这就给了我们判断「点对多边形」的思路。

![一个点在多边形外部的简单情形](book/images/collision_detection/jordan_curve_2.svg)

如果点在多边形内部，显然就不会出现这种情况：

![一个点在多边形内部的简单情形](book/images/collision_detection/jordan_curve_3.svg)

这办法挺好，但眼前有两个问题：

- 得在多边形内部找一个点；
- 多边形可能是凹的；

先把第一个问题放到一边（讨论它容易变成一团糊涂的空话——毕竟这本书是写出来的），专注第二个问题。

如果多边形是凹的，就可能出现这种情况：点明明碰撞，我们连出的直线却与多边形的边界相交：

![凹多边形如何把一切都变难](book/images/collision_detection/jordan_curve_4.svg)

这里我们把 $P$ 叫作「多边形内部的点」，而 $Q_1$ 和 $Q_2$ 是待测试的点：可以看到，$Q_2$ 明明在多边形内部，却触发了我们的「不碰撞」判定。

你能想到什么办法解决这个问题吗？我确信你脑子里已经有*好几个*主意了，我们会在[凹多边形碰撞检测一节](#/book/p4-collisiondetection-narrow-phase-non-convex)里聊它。

## 跳出框框思考：多边形三角剖分

可以看到，若尔当曲线定理再简单，也带来了几个眼下我们可能还够不着的问题，所以换个没那么理想、但更好懂的解法。

现在把范围限制在凸多边形上——（再说一次）这是最常见的情形。

这里可以向 3D 图形学取经：任何立体形状（以及构成它们的多边形）都会被拆成一堆三角形。没有什么阻止我们照做，把任意多边形拆成一组三角形，如下：

![把一个多边形拆成三角形](book/images/collision_detection/polygon_triangulation.svg)

这种具体的三角剖分叫「扇形三角剖分」，选它的原因是执行时间为 $\Theta(n)$（其中 n 是顶点数）。

## 包围盒

在让可怜的 CPU 上阵做大量计算之前，最好先用一个更简单的算法看看碰撞到底有没有可能。

游戏对象的绝大部分寿命都花在「什么也没撞上」上，所以如果能在启动复杂算法之前轻松排除碰撞，游戏只会因此受益。

我们可以给这个复杂多边形配一个「包围盒」：盒子内部的任何点都*有可能*与多边形碰撞，而包围盒*外部*的任何点*一定不会*碰撞。

![一个多边形及其包围盒的示例](book/images/collision_detection/bounding_box.svg)

包围盒怎么算？很简单，只要 4 个坐标：

- 最小的 x（记作 $x_{min}$）
- 最小的 y（$y_{min}$）
- 最大的 x（$x_{max}$）
- 最大的 y（$y_{max}$）

包围盒的顶点永远是：

$$ A(x_{min}, y_{min})\ B(x_{max}, y_{min})\ C(x_{max},y_{max})\ D(x_{min}, y_{max})$$

> **提示**
> 
> 得益于矩形的运作方式，我们只用点 $A$ 和 $C$ 就能构造一个矩形：它们已经包含了全部 4 个坐标，$B$ 和 $D$ 可以从它们推出来。

实现起来很简单：遍历所有顶点、找出这几个坐标就行。算法如下：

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

    static from_points(topleft, bottomright){
        // ...
    }
}

function bounding_box(vertices){
    // First we create and bootstrap the variables
    let xmin = vertices[0].x;
    let xmax = vertices[0].x;
    let ymin = vertices[0].y;
    let ymax = vertices[0].y;
    // Now we iterate through all the other vertices
    for (const vertex in vertices){
        if (vertex.x < xmin){
            xmin = vertex.x;
        }
        if (vertex.x > xmax){
            xmax = vertex.x;
        }
        if (vertex.y < ymin){
            ymin = vertex.y;
        }
        if (vertex.y > ymax){
            ymax = vertex.y;
        }
    }
    // Now we can build the needed points for the bounding box
    A = new Point();
    C = new Point();
    A.x = xmin;
    A.y = ymin;
    C.x = xmax;
    C.y = ymax;
    // We build our bounding box
    let boundingBox = Rectangle.from_points(A, C);
    // and return it
    return boundingBox;
}
```

*代码清单：如何求一个多边形的包围盒*

想知道碰撞「有没有可能发生」，只要用一个简单的[点与矩形碰撞检测](#/book/p4-collisiondetection-narrow-phase-point-rectangle)就够了。

## 用三角剖分做点／多边形碰撞检测

数学和准备工作都做完了，终于可以着手写碰撞检测算法了。

> **陷阱**
> 
> 这个算法只适用于不带洞的凸多边形；而且它很可能不是判断点与多边形碰撞最高效的办法。
>
> 它更像一次创造力的练习，而不是「知识点」：我们为一个复杂问题找到了一个简单的解法。即便它不是最高效的，也可能「足够高效」。

### 「多边形」类

与前面的类和结构不同，「多边形」类要多做一点工作。因为我们不只是把顶点记下来而已。

首先需要一个顶点的**有序**列表（或数组），顶点用点来表示。其次，需要能算出三角形列表以及它们面积的手段。

> **陷阱**
> 
> 你可能会很想把「扇形三角剖分」生成的三角形连同它们的面积一起记下来。如果管理得当，这也许是个好主意，但我们得负责「搬动」这些三角形，还要处理多边形变形的情况：一旦变形，所有三角形的面积都得重算。
>
> 包围盒也一样，多边形旋转或变形时它的大小会变。本书尽量让这个类保持通用（也保持简单），所以需要的时候就每帧重算一遍。

第三，需要构造函数在我们使用多边形之前先做一点数学。最后，还要集成一个「扇形化」函数。

呼……工作不少，多边形的代码如下：

```javascript
class Polygon{
    constructor(){
        this.vertices = [];  // An array of Point() classes
    }

    calculate_bounding_box(){
        // This function calculates the bounding box
        // -------------------------
        // First we create and bootstrap the variables
        let xmin = vertices[0].x;
        let xmax = vertices[0].x;
        /*
         * ...
         * see the bounding box algorithm for the full version
         * ...
         */
        // We build our bounding box
        let boundingBox = Rectangle.from_points(A, C);
        // and return it
        return boundingBox;
    }

    do_fanning(){
        /*
         * This function iterates over the vertices and returns
         * an array of triangles corresponding to the "fan triangulation"
         */
        // We fix the "base" of the fan on the first vertex
        let root_vertex = vertices[0];
        let temp_triangles = [];
        // Now we iterate through all the other vertices
        for (let j = 2; i < vertices.length; j++){
            // j goes from the third vertex, to the last
            // j - 1 goes from the second to the second to last
            temp_triangles.push(Triangle.from_points(root_vertex, j - 1, j));
        }
        // In the end, we will have the triangles array, we can just return it
        return temp_triangles;
    }
}
```

*代码清单：一个（没那么）简单的多边形类*

### 算法

铺垫到此结束，终于可以看算法了。它分两遍进行：

1. 一遍偏「粗」的检查，把点与多边形的包围盒作比较
2. 一遍「正经的精筛」，做一系列三角形与点的碰撞检测

代码如下：

```javascript
// ...
function polygon_point(poly, point){
    // First of all, we get the polygon's bounding box
    let bounding_box = poly.calculate_bounding_box();
    // Then we do a simple point vs. rectangle check
    if (!point_rectangle(bounding_box, point)){
        // We are not even in the bounding box, we can't collide
        return false;
    }
    // If instead we are in the bounding box, we need to get the "fan triangulation"
    let triangles = poly.do_fanning();
    // Now we check, for each triangle, if the point collides
    for (const triangle in triangles){
        if (point_triangle(triangle, point)){
            // We found the "slice" of the polygon that the point collides with
            return true;
        }
    }
    // If we pass all triangles without a hit, we are in the bounding box
    // but outside the polygon, that's the worst case, and we are not colliding
    return false;
}
```

*代码清单：多边形与点的碰撞检测*

### 性能分析

算法看上去挺简单，但也许该看看它的性能，确认它有多高效。这里的 `n` 是顶点数，`m` 是三角形数。

最好的情况是待测的点落在多边形的包围盒之外：这时我们计算包围盒（$\Theta(n)$），再用点去比对（$\Theta(1)$），因此最好情况（下界）是 $\Omega(n)$。

最坏的情况是算法一路跑到结尾，也就是点落在包围盒内部、却在多边形外部：这时要计算包围盒（$\Theta(n)$）、与包围盒比对（$\Theta(1)$）、做「扇形三角剖分」（$\Theta(n)$）、逐个检查三角形且都没有撞上（$O(m)$），最后结束。最坏情况（上界）是 $O(n + m)$。

考虑到三角形数 `m` 与顶点数 `n` 由下面的公式联系在一起（对简单凸多边形成立）

$$ m = n - 2 $$

我们有上界 $O(n+m) = O(n+n-2) = \sim O(n)$：这是因为常数被 `n` 的「线性行为」压平了，而数据规模增长时 $2 \cdot n$ 与 $n$ 的渐近行为相同。

尽管整个算法有一个 $\Theta(n)$ 的紧确界（也就是新增顶点时计算量只是缓慢上升），我们仍要注意实际的运算量，其中还包括一些昂贵的操作，比如开平方。

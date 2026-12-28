# 直线／圆碰撞

和上一段一样，我们把直线记成一对点，所以检查圆是否与直线的任意一端碰撞很容易，用点／圆碰撞算法就行。

```javascript
class Point{
    // Rewritten as a memo
    constructor(){
        this.x = null;
        this.y = null;
    }
}

class Line{
    constructor(){
        this.A = new Point();
        this.B = new Point();
    }
}

class Circle{
    // Let's define a circle class/structure
    constructor(){
        this.center = new Point();
        this.radius = 0;
    }
}

// ...

function line_circle_collision(circle, line){
    let collides_A = circle_point_collision(circle, line.A);
    let collides_B = circle_point_collision(circle, line.B);
    if (collides_A || collides_B){
        return true;
    }
    // ...
}
```

*代码清单：直线与圆碰撞检测的部分实现*

接下来的目标是找到**直线上**距离圆心最近的那个点。背后的数学细节和推导就省了，只要知道下面这些：

给定直线 $\overline{AB}$，它连接点 $A=(x_1,y_1)$ 与点 $B=(x_2,y_2)$，再给定点 $P=(x_k, y_k)$，直线上离 P 最近的点坐标为：

$$x=x_1 + u \cdot (x_2 - x_1)$$
$$y=y_1 + u \cdot (y_2 - y_1)$$

其中：

$$ u = \frac{(x_k - x_1)\cdot(x_2 - x_1) + (y_k-y_1)\cdot(y_2-y_1)}{||B-A||^2}$$

数学可真不少！

不过要当心：这个公式给出的是**无限长**直线上的点，所以找到的点可能落在我们的线段之外。我们用直线／点算法来检查这一点。

确认这个点在线段上之后，就可以量它到圆心的距离；如果这个距离小于半径，就命中了！（或者干脆再套用一次圆／点碰撞算法。）

最终的算法大致如下：

```javascript
class Point{
    // Rewritten as a memo
    constructor(){
        this.x = null;
        this.y = null;
    }

    constructor(x, y){
        this.x = x;
        this.y = y;
    }
}

class Line{
    constructor(){
        this.A = new Point();
        this.B = new Point();
    }
}

class Circle{
    // Let's define a circle class/structure
    constructor(){
        this.center = new Point();
        this.radius = 0;
    }
}

function distance(A, B){
    // Calculates the distance between two points
    return Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2);
}

function line_point_collision(line, point){
    // ...
}

function circle_point_collision(circ, point){
    // ...
}

function line_circle_collision(circle, line){
    // We check the ends first
    let collides_A = circle_point_collision(circle, line.A);
    let collides_B = circle_point_collision(circle, line.B);
    if (collides_A || collides_B){
        return true;
    }
    // We pre-calculate "u", we'll use some variables for readability
    let x1 = line.A.x;
    let x2 = line.B.x;
    let xk = circle.center.x;
    let y1 = line.A.y;
    let y2 = line.B.y;
    let yk = circle.center.y;
    let u = ((xk - x1) * (x2 - x1) + (yk - y1) * (y2 - y1))/(distance(line.A, line.B)) ** 2;
    // Now let's calculate the x and y coordinates
    let x = x1 + u * (x2 - x1);
    let y = y1 + u * (y2 - y1);
    // "Reuse": we'll use some older functions, let's create a point, with the coordinates we found
    let P = new Point(x,y);
    // Let's check if the "closest point" we found is on the line
    if ((line_point_collision(line, P)) == false){
        // If the point is outside the line, we return false, because the ends have already been checked against collisions
        return false
    }else{
        // Let's Reuse the Point/Circle Algorithm
        return circle_point_collision(circle, P);
    }
}
```

*代码清单：直线与圆碰撞检测*

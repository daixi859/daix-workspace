# 变换矩阵

在游戏开发的旅程中，总有需要旋转某个对象的时刻，这肯定不难，因为旋转这件事几乎所有引擎和工具集都原生支持。但也总有需要手工做变换的时候。

可能出现这种情况的一个例子，是让某个物件相对于某个点或另一个物件旋转：想象一队战斗机在编队飞行，所有飞机都会相对于「队长」移动（于是也相对于它旋转）。

本章聊三种最常用的变换：

- 拉伸/压缩/缩放；
- 旋转；
- 错切。

为此我们会用下面这张参考图，它配了笛卡尔平面的一个象限。

![变换矩阵的参考图](book/images/maths/transform_reference.svg)

> **图像说明**
> 
> 笛卡尔平面第一象限的示意图。平面上画了一个红色正方形，顶点坐标为 $(2, 2)$、$(5,2)$、$(5,5)$、$(2,5)$。

## 拉伸

拉伸是一种把某个方向上的所有距离按固定的常数倍放大的变换。在 2D 图形里，你可以沿 x 轴、沿 y 轴、或者同时沿两轴做拉伸（或压缩）。

如果你想沿 x 轴把某个东西拉伸 $k$ 倍，会得到下面这个方程组：

$$
\begin{cases}
    x' = k \cdot x\\
    y' = y
\end{cases}
$$

把它写成矩阵形式就是：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    k & 0\\
    0 & 1
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

同理，你可以用下面的矩阵沿 y 轴把某个东西拉伸 $k$ 倍：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    1 & 0\\
    0 & k
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

分别沿 x 轴和 y 轴拉伸我们的参考图，大概会是这个样子：

![沿 x 轴与 y 轴拉伸](book/images/maths/transform_stretch.svg)

> **图像说明**
> 
> 这张图由两个笛卡尔平面第一象限的示意图组成，上面各画了一个红色矩形。第一张里，矩形沿 Y 轴被拉伸，顶点移到坐标 $(2,1)$、$(5,1)$、$(5,6)$、$(2,6)$。第二张里，矩形沿 X 轴被拉伸，顶点移到坐标 $(1,2)$、$(7,2)$、$(7,5)$、$(1,5)$。

你可以自由搭配这些因子，得到各种拉伸。如果 x 轴和 y 轴用的是同一个因子 $k$，我们做的其实是*缩放*操作，像这样：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    k & 0\\
    0 & k
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

如果你不想拉伸、而是想把某个东西压缩 $k$ 倍，只要对 x 轴用下面这个矩阵：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    \frac{1}{k} & 0\\
    0 & 1
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

对 y 轴则相应地用：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    1 & 0\\
    0 & \frac{1}{k}
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

## 旋转

如果你想按某个角度 $\theta$ 旋转一个对象，除了旋转角度之外，还得先定两件事：

- 旋转方向（顺时针还是逆时针）；
- 旋转的参考点。

### 选择旋转方向

我们把「旋转」这一功能的变换矩阵记作 $T_R$。

和拉伸类似，把某个东西旋转角度 $\theta$ 可以写成矩阵形式：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = T_R \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

如果我们想相对于参考点做**顺时针**旋转，会得到下面这个变换矩阵：

$$
T_R = \begin{bmatrix}
    cos(\theta) & sin(\theta)\\
    -sin(\theta) & cos(\theta)
\end{bmatrix}
$$

旋转之后，我们的正方形大概会是这样：

![应用旋转矩阵的结果](book/images/maths/transform_rotate.svg)

> **图像说明**
> 
> 笛卡尔平面第一象限的示意图。平面上画了一个红色正方形。这个正方形被旋转了，顶点落在坐标 $(3, 5.5)$、$(1.5, 3)$、$(4, 1.5)$、$(5.5, 4)$ 上。

如果反过来想要**逆时针**旋转，就得改用下面这个矩阵：

$$
T_R = \begin{bmatrix}
    cos(\theta) & -sin(\theta)\\
    sin(\theta) & cos(\theta)
\end{bmatrix}
$$

> **陷阱**
> 
> 这些公式**都假定 x 轴朝右、y 轴朝上**；如果你的实现里 y 轴朝下，就需要把两个矩阵对调。

### 绕任意点旋转

旋转最大的麻烦是绕某个点旋转一个对象：你需要知道旋转点 $(x_p, y_p)$ 相对于你所用的坐标系原点的位置，然后把矩阵改成这样：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = T_R \begin{bmatrix}
    x - x_p\\
    y - y_p
\end{bmatrix} + \begin{bmatrix}
    x_p\\
    y_p
\end{bmatrix}
$$

一句话：先把这个物件「挪到以原点为中心」的位置，旋转它，再挪回原来的位置。

## 错切

做拉伸时，我们用的是「主对角线」上的元素来拉伸对象。如果改成改动「副对角线」上的元素，得到的就是错切映射（也就是错切）。

错切会让点沿某个轴移动，移动的「力度」由它在另一个轴上的距离决定：如果对一个矩形做错切，我们会得到一个平行四边形。

平行于 x 轴的错切用下面这个矩阵：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    1 & k\\
    0 & 1
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

而平行于 y 轴的错切则改用下面这个矩阵：

$$
\begin{bmatrix}
    x'\\
    y'
\end{bmatrix} = \begin{bmatrix}
    1 & 0\\
    k & 1
\end{bmatrix} \begin{bmatrix}
    x\\
    y
\end{bmatrix}
$$

下面是一个错切的例子：

![沿 x 轴与 y 轴错切](book/images/maths/transform_shear.svg)

> **图像说明**
> 
> 这张图由两个笛卡尔平面第一象限的示意图组成，上面各画了一个红色矩形。第一张里，矩形沿 X 轴被错切，顶点移到坐标 $(1.5,2)$、$(4.5, 2)$、$(5.5,5)$、$(2.5,5)$。第二张里，矩形沿 Y 轴被错切，顶点移到坐标 $(2,2.5)$、$(5,1.5)$、$(5,4.5)$、$(2,5.5)$。

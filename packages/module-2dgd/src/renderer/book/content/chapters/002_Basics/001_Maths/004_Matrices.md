# 矩阵

## 什么是矩阵

矩阵本质上是一个 $m \times n$ 的数字数组，用来表示线性变换。

下面是一个 $2 \times 3$ 矩阵的例子。

$$A_{2,3} =\begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix}$$

## 矩阵的加法与减法

对 $m \times n$ 矩阵做加法或减法，就是把对应元素相加或相减，下面是一个简单的例子。给定下面两个矩阵：

$$ A_{2,3} = \begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix} B_{2,3} = \begin{bmatrix}
    1 & 3 & 0\\
    4 & 2 & 4
\end{bmatrix}$$

于是有：

$$ A_{2,3} + B_{2,3} = \begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix} + \begin{bmatrix}
    1 & 3 & 0\\
    4 & 2 & 4
\end{bmatrix} = \begin{bmatrix}
    2+1 & 1+3 & 4+0 \\
    3+4 & 2+2 & 0+4
\end{bmatrix} = \begin{bmatrix}
    3 & 4 & 4\\
    7 & 4 & 4
\end{bmatrix}$$

## 与标量相乘

与标量相乘的做法和向量类似，给定矩阵：

$$A_{2,3} =\begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix}$$

与标量相乘就是把矩阵的每个元素都乘以这个标量，如下例：

$$3 \cdot A_{2,3} = 3 \cdot \begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix} = \begin{bmatrix}
    3 \cdot 2 & 3 \cdot 1 & 3 \cdot 4\\
    3 \cdot 3 & 3 \cdot 2 & 3 \cdot 0
\end{bmatrix} = \begin{bmatrix}
    6 & 3 & 12\\
    9 & 6 & 0
\end{bmatrix}
$$

## 转置

给定一个 $m \times n$ 矩阵 $A$，它的转置是一个 $n \times m$ 矩阵 $A^T$，通过把行变成列、把列变成行得到。

给定矩阵：

$$A_{2,3} =\begin{bmatrix}
    2 & 1 & 4\\
    3 & 2 & 0
\end{bmatrix}$$

它的转置矩阵是：

$$A_{2,3}^T  = \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix}$$

## 矩阵之间的乘法

给定两个大小分别为 $m \times n$ 和 $n \times p$ 的矩阵（注意第一个矩阵的列数与第二个矩阵的行数相同）：

$$ A_{3, 2} = \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} B_{2,4} = \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 2
\end{bmatrix}$$

我们可以这样计算这两个矩阵的乘积。

首先确定结果矩阵的大小，它总是 $m \times p$。

现在我们有下面这个局面：

$$ \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    ? & ? & ? & ?\\
    ? & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

矩阵乘法叫「行乘列」乘法，所以要算出第一行第一列的值，我们需要一个矩阵的第一行和另一个矩阵的第一列。

$$ \begin{bmatrix}
    \textcolor{red}{2} & \textcolor{red}{3}\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    \textcolor{red}{2} & 3 & 4 & 1\\
    \textcolor{red}{0} & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    \textcolor{red}{?} & ? & ? & ?\\
    ? & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

例子里的数值这样组合：

$$2 \cdot 2 + 3 \cdot 0 = 4$$

得到下面的结果：

$$ \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & ? & ? & ?\\
    ? & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

注意，要把两个元素合法地组合起来，第一个矩阵的行（由列数决定）和第二个矩阵的列（由行数决定）必须有相同数量的元素。

再试下一个值：

$$ \begin{bmatrix}
    \textcolor{red}{2} & \textcolor{red}{3}\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & \textcolor{red}{3} & 4 & 1\\
    0 & \textcolor{red}{1} & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & \textcolor{red}{?} & ? & ?\\
    ? & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

这些数值这样组合：

$$ 2 \cdot 3 + 3 \cdot 1 = 9$$

得到：

$$ \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & 9 & ? & ?\\
    ? & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

最后两个值也一样。第一行处理完，用同样的方式继续处理第二行：

$$ \begin{bmatrix}
    2 & 3\\
    \textcolor{red}{1} & \textcolor{red}{2}\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    \textcolor{red}{2} & 3 & 4 & 1\\
    \textcolor{red}{0} & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & 9 & 8 & 5\\
    \textcolor{red}{?} & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

这得出下面的计算：

$$ 1 \cdot 2 + 2 \cdot 0 = 2$$

把它填进结果矩阵：

$$ \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & 9 & 8 & 5\\
    2 & ? & ? & ?\\
    ? & ? & ? & ?
\end{bmatrix}$$

你可以自己把这道计算算完，最终结果如下：

$$ \begin{bmatrix}
    2 & 3\\
    1 & 2\\
    4 & 0
\end{bmatrix} \times \begin{bmatrix}
    2 & 3 & 4 & 1\\
    0 & 1 & 0 & 1
\end{bmatrix} = \begin{bmatrix}
    4 & 9 & 8 & 5\\
    2 & 5 & 4 & 3\\
    8 & 12 & 16 & 4
\end{bmatrix}$$

> **注意**
> 
> 矩阵乘法**不满足交换律**，也就是说 $A \times B$ 的结果不等于 $B \times A$ 的结果：事实上其中一个结果甚至可能根本算不出来。

## 矩阵的其他用途

矩阵可以快速表示相互依赖的方程组。例如：

$$ \begin{bmatrix}
    2 && 3 && 6\\
    1 && 4 && 9
   \end{bmatrix} \begin{bmatrix}
   x\\
   y\\
   z
   \end{bmatrix} = \begin{bmatrix}
   4\\
   5
\end{bmatrix}$$

可以用来表示下面这个方程组：

$$
\begin{cases}
    2x + 3y + 6z = 4\\
    1x + 4y + 9z = 5
\end{cases}
$$

又或者，正如我们后面会看到的，矩阵可以用来表示游戏开发中的变换。

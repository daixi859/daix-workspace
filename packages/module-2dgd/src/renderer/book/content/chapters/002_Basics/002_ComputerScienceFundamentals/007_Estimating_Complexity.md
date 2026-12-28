# 估算算法的复杂度

如今比以往任何时候都更需要高效。可你怎么知道某段算法有多「高效」？

光看它跑多久并不算数：计算机的规格因系统而异，所以我们需要一种能被看作「跨平台」的东西。

这里就要用到记法了。

有三种你必须知道的渐近记法（asymptotic notation）：$\Omega$、$\Theta$ 和 O。

**$\Omega$()** 表示**下界**：意思是这个算法**至少**要花掉所指定的那么多周期。

**O()** 表示**上界**：这是最常用的记法，意思是这个算法**至多**要花掉所指定的那么多周期。

**$\Theta$()** 是**紧确界**（tight bound），当大 O 记法与大 $\Omega$ 记法取同一个值时使用，这能帮你更好地描述算法的行为。

下面按从「最高效」到「最低效」的顺序，讲最常见的几种大 O 记法。

> **陷阱**
> 
> 有一件事要留心：这些记法只是把算法的性能与某个变量的增长（通常是一个数据集）绑在一起。如果你确知某个数据集一直比较小，那么一个 **O()** 更「差」的算法未必有多大差别，甚至可能更高效。

### O(1)

执行时间是 **O(1)** 的算法，被称为在「常数时间」内执行：意思是无论往算法里输入多少数据，该算法都在同样的时间里执行完。

一个简单的 O(1) 算法是这样的：给定一个元素列表（至少含一个元素），如果第一个元素是 `null` 就返回 `True`。

```javascript
function isFirstElementNull(elements){
    if (elements[0] == null){
        return true;
    }else{
        return false;
    }
}
```

*代码清单：一个 O(1) 算法的例子*

准确地说，这个算法同时是 O(1) 和 $\Omega(1)$，所以它属于 $\Theta(1)$。

### O(log(n))

执行时间是 O(log(n)) 的算法，被称为在「对数时间」内执行：意思是给定 **n** 个元素的输入，算法最多执行 **log(n)** 个周期。

一个 O(log(n)) 算法的例子是所谓的「二分查找」，作用在已排好序的列表上。

```javascript
function binarySearch(elements, element_to_find, begin, end){
    // We need some indexes to make this work
    if (begin === undefined){
        begin = 0;
    }
    if (end === undefined){
        end = elements.length - 1;
    }
    // Get the middle element
    let middle_element_index = Math.floor((end - begin) / 2) + begin;
    let middle_element = elements[middle_element_index];
    if (end <= begin && element_to_find != middle_element){
        // We found nothing, if we don't have this base case the algorithm will keep going forever
        return null;
    }
    if (element_to_find == middle_element){
        return middle_element_index;
    }
    if (element_to_find > middle_element){
        return binarySearch(elements, element_to_find, middle_element_index + 1, end);
    }else{
        return binarySearch(elements, element_to_find, begin, middle_element_index - 1);
    }
}
```

*代码清单：一个 O(log(n)) 算法的例子（二分查找）*

最好的情况是：你要找的元素正好是列表的「中间元素」，这时算法在线性时间里执行完：$\Theta(1)$——你**至少要做一次查找**（$\Omega(1)$），**至多也只做一次查找**（$O(1)$）。

最坏的情况是元素不在列表里，于是你得不断把列表切开、取出中间元素，直到发现已经没有元素可以继续迭代——这换算成一个 $\Theta(log_{2}n)$ 的**紧确界**。

### O(n)

执行时间是 O(n) 的算法，被称为在「线性时间」内执行：意思是给定 **n** 个元素的输入，算法最多执行 **n** 个周期。

一个简单的 O(n) 算法是把列表逐个元素打印出来。

```javascript
function printList(list){
    for (const element in list){
        console.log(element);
    }
}
```

*代码清单：一个 O(n) 算法的例子（打印一个列表）*

很明显，这个算法会调用 `print` 函数 `n` 次，其中 `n` 是列表的长度。这换算成 $\Theta(n)$ 复杂度，它既是 $O(n)$ 也是 $\Omega(n)$。

这里没有「最好」或「最坏」的情况：无论元素是什么顺序、无论行星与星辰如何排列、无论它父母是否同意，算法都会打印 `n` 个元素。

### O(n·log(n))

执行时间是 O(n·log(n)) 的算法，花的时间比线性算法稍长一点，但仍然被认为是「理想」的。这类算法被称为在「准线性」「对数线性」「超线性」或「线性对数」（linearithmic）时间里执行。

给定 **n** 个元素的输入，这类算法执行 **n·log(n)** 步，或者说周期。

一些跑在 O(n·log(n)) 里的算法：

- 快速排序（Quick Sort）
- 堆排序（Heap Sort）
- 快速傅里叶变换（F.F.T.）

这些算法比一个简单例子复杂得多，各自都够写一章，所以这里先不放例子。

### O(n<sup>2</sup>)

二次算法——执行时间为 O(n<sup>2</sup>) 的算法就叫这个名字——是通往「危险区」的门。

这类算法能飞快地吃掉你的 CPU 时间，尽管用在很小的计算上还算有效率。

给定 **n** 个元素的输入，这类算法执行 **n<sup>2</sup>** 个周期：也就是说，输入 **20** 个元素时，我们就得执行 **400** 个周期。

一个简单的二次算法例子是「冒泡排序」。它的伪代码实现如下。

```javascript
function bubbleSort(A){
    let n = length(A);
    let swapped = false;
    do{
        swapped = false;
        for (let i = 1; i < n; i++){
            if (A[i-1] > A[i]){
                // Swap the items
                let tmp = A[i-1];
                A[i-1] = A[i];
                A[i] = tmp;
                swapped = true;
            }
        }
    }while(swapped);
}
```

*代码清单：一个 O(n²) 算法的例子（冒泡排序）*

复杂度高于 O(n<sup>2</sup>) 的东西，通常都被认为不可用。

### O(2<sup>n</sup>)

执行时间是指数级的算法被视为重大的代码红色警报，通常会被替换成启发式算法（用一点精度换取更低的复杂度）。

给定 `20` 个元素的输入，一个执行时间为 O(2<sup>n</sup>) 的算法会执行 2<sup>20</sup> = 1 048 576 个周期！

## 计算算法阶数的入门

### 一些基础

估算一个算法时，你通常想算的是它「在最坏情况下」怎么运作：这通常意味着所有循环都走到头（走到列表末尾或计数器上限），每一步都花掉尽可能长的时间。

从一个例子开始：

```javascript
// A simple O(1) algorithm: assigning to a variable
let my_variable = 1;
```

*代码清单：一个简单的 O(1) 算法*

这是一个简单的赋值操作，我们认为它是瞬时的。所以它的复杂度是 $O(1)$。

再看另一个算法：

```javascript
// A simple O(n) algirithm: iterating through a list
for (const item in my_list){
    console.log(item);
}
```

*代码清单：一个简单的 O(n) 算法*

这里我们在遍历一个列表：可以看到列表变长时，我们在屏幕上打印元素的次数也在变多。所以如果列表有 $n$ 个元素，我们就会有 $n$ 次输出语句的调用。这是一个 $O(n)$ 复杂度的算法。

再看一个已经见过的东西，并且分析它：冒泡排序算法。

```javascript
function bubbleSort(A){
    let n = length(A);
    let swapped = false;
    do{
        swapped = false;
        for (let i = 1; i < n; i++){
            if (A[i-1] > A[i]){
                // Swap the items
                let tmp = A[i-1];
                A[i-1] = A[i];
                A[i] = tmp;
                swapped = true;
            }
        }
    }while(swapped);
}
```

*代码清单：冒泡排序算法，一个 O(n²) 算法*

这需要我们自己费点力气：可以看到代码里有两层嵌套循环。最坏情况是什么？答案是「元素按相反的顺序排列」。

当元素按相反顺序排列时，我们要遍历整个列表，把最大的元素顶到列表末尾；然后再来一遍，把第二大的元素放到倒数第二位……以此类推。

所以每把一个元素送回它的位置，我们就要把整个列表遍历一次。每个元素都要这么来一遍。

于是在长度为「n」的列表里，我们把最大的元素送回它的位置要「n 次」，而每「次」都需要扫描「n」个元素：结果是 $n \cdot n = n^2$。

这个算法的时间复杂度是 $O(n^2)$。

### 遇到不止一个大 O 时怎么办？

有时我们会写出像下面这样的代码：

```javascript
// -------------------------------------
let n = A.length;
let swapped = false;
do{
    swapped = false;
    for (let i = 1; i < n; i++){
        if (A[i-1] > A[i]){
            // Swap the items
            let tmp = A[i-1];
            A[i-1] = A[i];
            A[i] = tmp;
            swapped = true;
        }
    }
}while(swapped);

// -------------------------------------

for (const item in A){
    console.log(item);
}
```

*代码清单：一个更复杂、需要估算的算法*

可以看到，第一部分是冒泡排序算法，后面接着遍历（现在已排好序的）列表，把它的值打印出来。

我们可以把总体的估算算成 $O(n^2) + O(n)$，这完全正确；但列表变长时，$O(n)$ 的增长速度相比 $O(n^2)$ 非常微不足道，就像下图所示：

![O(n) 与 O(n²) 的增长速度比较](book/images/computer_science/o_n_vs_o_n2.svg)

> **图像说明**
> 
> 一张图，展示线性增长速度与指数增长速度之间的差别。线性增长从 `(0,0)` 开始、到 `(0,100)` 结束，指数增长从 `(0,0)` 开始、到 `(0,10000)` 结束。

于是我们可以丢掉 $O(n)$，把整个算法整体视为一个 $O(n^2)$ 算法：也就是说，处理复杂度估算时，永远保留「增长速度」最大的那些项（更多细节见大 O 估计比较一节）。

### 渐近复杂度的一个问题

渐近复杂度有一个重要的问题：它倾向于把系数和较小的项藏起来，无论这些系数和项有多重要。

举个例子：我们要给一个 500000 个元素的列表排序，找到了两个算法：

- 算法 1 的复杂度是 $O(n^2)$
- 算法 2 的复杂度是 $O(n)$，但它「未简化」的复杂度是 $O(1000000n)$

哪个更高效？第一眼看上去可能让人惊讶：在元素数量达到一百万之前，算法 1 的性能都更好。

如果把两个算法各自消耗的 CPU 周期画出来，就能看到现实有多不一样。

![系数很大时，渐近复杂度可能会骗你](book/images/computer_science/bigo_constants.svg)

> **图像说明**
> 
> 一张图，展示 `1000000n` 与 `n` 的平方之间的关系。由于乘在 `n` 上的系数非常大，在前 1000000 个取值里，`n` 的平方一直低于 `1000000n`。

### 递归算法怎么办？

一旦涉及递归算法，事情就复杂得多，需要构造递归树，有时你还得用上所谓的「分治递归主定理」（master theorem for divide-and-conquer recurrences）。

这类方法目前超出了本书的范围。

### 大 O 估计之间如何比较？

这里可以看到各种大 O 估计之间如何比较，直观地看出写出不低效的算法有多重要。

如果要写成不等式，从最高效到最低效大概是这样的（只考虑大 O 记法）：

$$
O(1) < O(\log{n}) < O(n) < O(n\cdot\log{n}) < O(n^2) < O(2^n)
$$

![大 O 估计的曲线图](book/images/computer_science/big_o_plot.svg)

> **图像说明**
> 
> 一张图，展示几种主要的大 O 估计，`n` 的取值在 0 到 30 之间。除了常数增长之外，所有线都从 `(0,0)` 开始。常数增长一直停在 1，线性增长止于 `(30,30)`，线性对数增长止于 `(30, 102)`，指数增长止于 `(30, 900)`。

上一张图里之所以没有 $O(2^n)$ 这条曲线，有一个很具体的原因：如果把它画进去，我们就什么可看的都看不出来了，就像下图这样：

![O(2<sup>n</sup>) 如何压过更低的复杂度](book/images/computer_science/big_o_plot2.svg)

> **图像说明**
> 
> 一张图，展示几种主要的大 O 估计，`n` 的取值在 0 到 30 之间。所有线都从 `(0,0)` 开始，但 2 的 n 次方这条增长速度止于 `(30, 1073741824)`，于是其他所有增长速度都看不见了。

*（本节内容仍在完善中。）*

# 等价与同一性

很多编程语言里，「相等」和「同一」是两件不同的事。

在不同的语言里，这体现为不同的运算符，例如：

- Python 里的 `==`（等价）与 `is`（同一）；
- JavaScript 里的 `==`（等价）与 `===`（同一）；

所以要记住这两者的区别。

等价判断两个对象在给定一套规则下是否「相等」。比如两个圆，只要圆心和半径的值都相同，就可以算「相等」。

同一判断的则是两个对象是不是实际上同一个对象（通常的做法是看两个指针是否指向内存里的同一块区域）。

看下面这段代码：

```python
from typing import Self

class Circle:
    center: tuple[int, int] = (0, 0)
    radius: int = 0

    def __init__(self, center: int, radius: int):
        self.center = center
        self.radius = radius

    def __eq__(self, other: Self):
        """
        Here we apply the rules to decide if two circles are equal
        """
        return (
            self.center == other.center
            and self.radius == other.radius
        )

if __name__ == "__main__":
    # Let's create two circles
    A: Circle = Circle((10, 20), 30)
    B: Circle = Circle((10, 20), 30)
    # Let's check if they're equal
    if A == B:
        print("A and B are equal")
    else:
        print("A and B are different")
    # Let's check for identity
    if A is B:
        print("A and B are identical")
    else:
        print("A and B are not identical")
    # Let's print the memory ids
    print("id(A) = ", id(A))
    print("id(B) = ", id(B))
```

*代码清单：检验同一性与检验等价*

它先定下一套规则，规定两个圆怎样才算相等（圆心和半径都相同），然后造出两个参数相同的圆，再分别检查等价与同一。

运行这段代码的结果如下：

![运行「同一 vs. 等价」代码的结果](book/images/computer_science/identity_equality.png)

可以看到，按我们定下的规则，圆 `A` 和 `B` 是「相等」的；但它们并不是同一个对象（我们调了两次构造函数），所以同一性检查不通过。

## 真值与「假值」

有些编程语言为了让代码更好读，会把某些布尔判断简化掉，用上所谓的「真值」和「假值」。

这些值会按语言本身定下的规则，自动转换成布尔值。

例如一些「假值」可以是：

- `false` 关键字（这不用多说）；
- 数字 `0`（零）；
- 空字符串；
- 空列表（比如在 Python 里）；
- 语言里的「NULL」值（Python 的 `None`、JS 的 `null`，等等）；

而一些「真值」可以是：

- `true` 关键字（同样不用多说）；
- 任何不等于零的数；
- 任何至少有一个字符的字符串；
- 至少有一个元素的列表（比如在 Python 里）；
- 任何「非 NULL」的对象。

这样就能写出稍微简短一些的代码，读起来更顺。

> **陷阱**
> 
> 处理「真值」和「假值」时，别忘了等价与同一的区别。有些情况下，更简短的代码（利用了所谓的「类型强制转换」）会把某些边界情况藏起来，最后变成 bug。

## 运算符也是函数

在大多数编程语言里，运算符只是写函数的另一种方式。`a = 2+2` 这样的写法，也可以写成 `a=operator_add(2, 2)`。

这也就意味着比较运算符也是函数：`a == 2` 和 `equals(a, 2)` 在语义上其实没有区别。这带来了一些有意思的后果。

如果你开始把比较运算符当函数看，你可能会问自己：

> 如果比较运算符是函数，那我能把它的结果赋给变量吗？

答案是（大多数情况下）可以！

整本书里你都会看到这种写法：把一串复杂的比较赋给一个变量，然后在 if 语句里用这个变量；或者在 return 语句里直接写比较。

看个例子：

```javascript
// Operators can be treated as functions, that means you can
// Assign them to a variable.

// This...

if (a == b && c == d){
    // Do something...
}

// Is equivalent to this

let complex_condition = (a == b && c == d);

if (complex_condition){
    // ...
}

// ---------------8<---------------

// Also this...

function thing(a, b){
    if (a == b){
        return true;
    }else{
        return false;
    }
}

// Is equivalent to...

function thing(a, b){
    return a == b;
}
```

*代码清单：把运算符当函数用*

## 局部性原理

这是计算机科学里被讨论得最多的原理之一：它通常指的是「内存局部性」原理，但也可能指别的种类，比如「时间局部性」或「分支局部性」。

下面分析最常见的几种。

- **空间局部性：**（有时也叫「内存局部性」）如果某一区域存储（或内存）被访问过，那么在不远的将来，它附近区域的存储（或内存）很可能也会被访问。数组就是这样的例子。
- **时间局部性：**如果某一区域存储（或内存）被访问过，那么在不远的将来，同一区域很可能还会被访问。CPU 缓存就是利用这条原理，把最近用过的数据复制到更快的存储里。

时间局部性可以看作空间局部性的一种特例。

## 把多维结构当一维结构用

这种事通常在处理指针时才做，但处理精灵和动画时也可能要用一点数学。

我们会在[精灵表一节](#/book/p5-making-assets-graphics-spritesheets)看到，把精灵和动画帧存在精灵表里效率更高。

处理动画帧时，我们希望帧是「一维」的，每个「单元格」代表某一个「时刻」。

![处理帧的「简单做法」](book/images/computer_science/one_dimensional_array.svg)

而处理精灵表时，我们可能发现动画的帧存在某种「矩阵」里，就像这样：

![一份包含同样这些帧的精灵表示例](book/images/computer_science/two_dimensional_array.svg)

刚才这两张图能帮你理解下面这些公式是怎么来的。

把二维的 $(row,column)$ 坐标转成单个索引，公式是：

$$
index = width \times row + column
$$

> **注意**
> 
> 记住很多编程语言里的数组和类似结构都是从 0 开始索引的。这里用的就是这套规则。
> 
> 如果你用的语言是从 1 开始索引数组的（比如 Lua），这些公式要稍微改一下。

那么，如果我想知道第二行第 3 个元素的索引，也就是索引 (2,1)，公式就变成：

$$
index = 3 \times 1 + 2 = 5
$$

反过来的公式如下：

$$
\begin{cases}
row = \lfloor \frac{index}{width} \rfloor \\
column = index \% width
\end{cases}
$$

所以如果想知道索引为 7 的那一帧在 (row,column) 里的位置，就有：

$$
\begin{cases}
row = \lfloor \frac{7}{3} \rfloor = \lfloor 2.33333 \rfloor = 2\\
column = 7 \% 3 = 1
\end{cases}
$$

> **注意**
> 
> 这种换算也能推广到 n 维结构，但维数越多，公式就越复杂。这里先停在 2 维。

## 数据冗余

处理某些结构时，有些操作天生就麻烦：就拿统计列表里的元素个数来说：

```javascript
class List{
    constructor(){
        this.nodeList = null;
    }
    // ...
    getLength(){
        let counter = 0;
        for (const item in this.nodeList){
            counter = counter + 1;
        }
        return counter;
    }
}
```

*代码清单：统计列表里的元素个数*

很容易看出这种算法的复杂度是 $\Theta(n)$，对于「求列表长度」这么常见的操作来说，未必合适。

数据冗余就是在这里派上用场的：列表的长度本来就是列表自身的固有属性，那为什么不把它存在结构的「头」里呢？

这样显然得在所有会改变列表元素个数的方法里多做一点事，因为要让「长度」这个属性和列表的真实长度保持同步；但换回来的是，统计元素个数只需要一次简单的查表。

看一个实现示例：

```javascript
class List{
    constructor(){
        this.nodeList = null;
        this.length = 0;
    }
    // ...
    getLength(){
        return length;
    }

    addItem(node){
        // ... Normal operation ...
        // ...
        // We update our length counter
        this.length = this.length + 1;
    }

    removeItem(node){
        // ... Normal removal operation ...
        // ...
        // We update our length counter
        this.length = this.length - 1;
    }

    clear(){
        // ... Normal clear operation ...
        // ...
        // We clear the length too
        this.length = 0;
    }

    // ...
}
```

*代码清单：用数据冗余统计列表里的元素个数*

> **陷阱**
> 
> 「冗余属性」和对象的实际状态必须保持同步，这一点极其重要，即使抛出异常时也一样。做不到就会产生 bug。

再考虑一个例子：我们有一个标准的链表，就像下面这样：

![单向链表没有冗余](book/images/computer_science/linked_list_no_redundancy.svg)

我们的「指针」指向存着数字「5」的那个节点，现在想知道它前一个节点的值。为此得从表头开始，把经过的节点存进一个临时变量，直到找到「指针」指向的那个节点。

```javascript
function get_previous_node(lst, current_node){
    let pointer = lst.head;
    let previous = null;
    while (pointer != current_node){
        previous = pointer;
        pointer = pointer.next;
    }
    return previous;
}
```

*代码清单：在单向链表里找前一个元素*

这个操作的复杂度是 $O(n)$，不太理想。如果要用这种技术倒着打印一个列表，情况还会更糟。

双向链表是数据冗余的另一个例子。我们把「前一个」节点的内容存了下来，这样一次 $O(1)$ 的查表就能完成，还能轻松（且高效）地实现「倒序打印」。

![双向链表是冗余的一个例子](book/images/computer_science/doubly_linked_list_redundancy.svg)

## 多任务入门

对人类来说，我们习惯了什么东西都随手就有；但对计算机来说，每个处理单元（CPU）通常一次只能做一件事。

为了实现多任务（同时做很多事），CPU 会以很高的速度在各个任务之间切换，让我们产生「很多事情同时在发生」的错觉。保证多任务的同时避免*[进程饥饿](#/book/p99-glossary)*，方法有很多，最常用的是*[抢占](#/book/p99-glossary)*：在进程之间强制切换上下文，免得某一个进程一直霸着 CPU。

### 多线程与多进程

有时候多线程和多进程被混着用，但这其实不对。下面看看这两个词的区别，以及它们如何以各自的方式促成多任务。

**多进程**是一种利用同一台机器里多个 CPU 的做法：可以并行地处理吃 CPU 的计算，从而提升软件的性能。这种并行通常靠创建多个进程来实现，每个进程跑在不同的 CPU（或核心）上。

![在多进程环境里，每个 CPU 各自负责一个任务](book/images/computer_science/multiprocessing.svg)

多进程也有缺点：创建一个进程的代价可能相当高，所以如果频繁创建和销毁进程，就会有可感知的开销。

**多线程**是一种编程做法：在同一个父进程内部跑起多条「执行流」（也就是「线程」），把 CPU 的利用率做到尽可能高。

多线程的好处是开销更低，因为创建线程很便宜；但当要执行的任务是「CPU 密集型」（占大量 CPU 时间）时，它的限制也更多。

![在多线程下，CPU 利用 I/O 等待时间去处理另一个任务](book/images/computer_science/multithreading.svg)

当线程是「I/O 密集型」（大量使用网络或磁盘，CPU 占用很低）时，多线程效果很好。这基本上意味着：当一个线程在等 I/O（比如加载素材）时，另一个线程可以在 CPU 上做别的计算，而不是干等着 I/O 结束。

### 协程

如果你在网上搜「协程」这个词，会看到一大堆绕到极致的解释，牵扯到*[抢占式](#/book/p99-glossary)*与非抢占式多任务的区别、子程序、线程，还有一堆别的东西。我们来把它理顺。

首先，协程是能多任务运行的计算机程序（所以可以独立于我们的游戏主循环运行），用在非抢占式多任务里。与术语表里说的抢占式不同，在非抢占式多任务里，操作系统从不强制切换上下文，把控制权**让**给另一个函数是协程自己的事。

协程不是去「抢资源」，而是礼貌地让出处理器，把控制权交给别的东西（可能是调用者，也可能是另一个协程），这种多任务形式常被称为**协作式多任务**。

协程一个特别有意思的地方是：它们的执行可以被「挂起」和「恢复」，而不会丢掉内部状态。协程用在更高级的引擎里（使用*Actor Model* 的那种），也用在某些特定场合。你可能永远用不到一个协程，也可能天天都要用，所以至少值得知道它是什么。

## 多线程入门

说到游戏和软件，我们通常把它想成一条执行线，分叉出（其实并不是）无限种可能；但说到游戏，我们可能得把脚伸进多线程应用的世界。

### 什么是多线程

多线程意味着在单个进程的上下文里存在多条线程，每条线程有独立的执行流，但所有线程共享这个进程的资源。

在一个游戏里，我们有「游戏进程」，它可以包含不同的线程，比如：

- 世界更新线程
- 渲染线程
- 加载线程
- ...

当我们想并发执行若干活动时，多线程也很有用。

### 为什么要多线程？

很多人以为多线程就是任务的「并行执行」，能带来更快的性能。这并不总是成立。有时多线程是用来简化几条执行流之间的数据共享，有时线程能保证更低的延迟，还有时候我们*非得*用线程才能让东西跑起来。

就拿加载界面举例：在单线程应用里，我们在输入—更新—绘制这个循环里不停打转，可如果循环里的「更新」部分要用来从慢速存储介质（比如硬盘，甚至更糟，光盘驱动器）加载资源呢？

更新函数会一直跑到所有资源加载完为止，游戏主循环卡住，加载结束之前什么都不会绘制。游戏实际上就是挂住了、冻住了，操作系统甚至可能问你要不要终止它。这种情况下，我们需要主循环继续跑，同时由别的东西去负责加载资源。

### 线程安全

线程和并发执行是「程序员工具箱」里很有力的工具，但凡是力量都有代价。

#### 竞态条件

想象一个简单的场景：我们有两个线程和一个共享变量。

![两个线程和一个共享变量](book/images/computer_science/RaceCond1.svg)

两个线程的执行都很简单：读取变量的值，加 1，再把结果写回同一个变量。

在我们人类看来这够简单了，但有一种情况会非常有害：下面的例子里每个线程只执行一次，所以按道理最终结果应该是「3」。

首先，假设线程 1 开始执行，读取了变量的值。

![线程 1 读取变量](book/images/computer_science/RaceCond2.svg)

接下来，在线程 1 计算结果的期间，线程 2（和线程 1 完全无关）也开始执行，读取了变量。

![线程 1 还在计算时，线程 2 读取了变量](book/images/computer_science/RaceCond3.svg)

现在线程 1 算完了，把结果写进变量。

![线程 1 写入变量](book/images/computer_science/RaceCond4.svg)

之后线程 2 也算完了，同样把结果写进变量。

![线程 2 写入变量](book/images/computer_science/RaceCond5.svg)

有点不对：结果本该是「3」，却成了「2」。

![两个线程都已结束](book/images/computer_science/RaceCond6.svg)

我们刚刚经历的就是所谓**「竞态条件」**：对共享变量的访问没有真正的顺序，于是事情乱掉，结果也不确定。我们没有任何保证说结果一直是对的（或者一直是错的）。

#### 临界区

临界区（有时叫「临界段」）是那些用到共享资源的代码片段，因此可能带来错误或意料之外的行为。这类片段必须防止并发访问，也就是说在同一时刻只能有一个进程或线程访问它们。

### 保证确定性

看看怎样才能安全地实现多线程，让游戏跑得更好而不出现非确定的行为。还有别的实现思路（比如线程局部存储和可重入），这里只看最常见的几种。

#### 不可变对象

实现线程安全最简单的办法，是让共享数据不可变。这样数据只能被读（不能被改），完全消除了被另一个线程改掉的风险。很多语言（比如 Python 和 Java）处理字符串时就是这么做的：这些语言里的字符串不可变，「可变操作」只会返回一个*新字符串*，而不是修改原来那个。

#### 互斥量

互斥量（Mutex，是 **mut**ual **ex**clusion 的缩写）指的是把对共享数据的访问串行化，使得同一时刻只有一个线程能读写这份数据。互斥可以用算法实现（要小心*[乱序执行](#/book/p99-glossary)*），可以用硬件实现，也可以用下面这些「软件互斥装置」：

- 锁（也叫*互斥量*）
- 信号量
- 管程
- 读写锁
- 递归锁
- ...

通常这些多线程功能要么是编程语言自带的，要么可以通过库拿到。

看看互斥量如何解决我们的并发问题。

和前面一样，我们有一个共享变量和两个想给它加 1 的线程。

![互斥量如何工作（1/8）](book/images/computer_science/Mutex1.svg)

现在第一个线程读取了变量，并「锁住」互斥量（于是其他线程无法访问这个变量）。

![互斥量如何工作（2/8）](book/images/computer_science/Mutex2.svg)

当第二个线程想进入「临界区」时，它会去检查互斥量，发现是「已锁」状态，只能等着：它不能读这个变量，否则就会出现「竞态条件」。

![互斥量如何工作（3/8）](book/images/computer_science/Mutex3.svg)

第一个线程一做完，就把结果写进变量并「解锁」互斥量，允许别人访问这个变量。

![互斥量如何工作（4/8）](book/images/computer_science/Mutex4.svg)

因为第二个线程一直在等，它会读取变量的结果（现在是 2），并且出于安全「锁住」互斥量。第二个线程进入了「临界区」。

![互斥量如何工作（5/8）](book/images/computer_science/Mutex5.svg)

第二个线程照常干活；如果这时有第三个线程想访问变量，就会被已锁的互斥量拦住。

![互斥量如何工作（6/8）](book/images/computer_science/Mutex6.svg)

干完活后，第二个线程写入变量并「解锁」互斥量，于是其他线程或进程可以访问这个变量了。

![互斥量如何工作（7/8）](book/images/computer_science/Mutex7.svg)

现在两个线程都完成了工作，变量里的结果是对的。

![互斥量如何工作（8/8）](book/images/computer_science/Mutex8.svg)

#### 原子操作

*（本节内容仍在完善中。）*

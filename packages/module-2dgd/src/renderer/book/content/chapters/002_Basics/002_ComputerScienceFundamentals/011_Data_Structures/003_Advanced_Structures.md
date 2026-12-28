# 高级数据结构

本节专门给计算机科学里用到的一些高级容器和数据结构做点基本解释，好让我们将来想实现更高级的容器时能做出知情的选择。

凡是有可能，我们都会附上这些基本操作的大 O 性能数据：在开头添加／删除元素、在末尾添加／删除元素、在任意位置添加／删除元素，以及在某个位置索引。

本节绝谈不上详尽，但按需求为自己的组件挑容器时，它应该够用了。

> **注意**
> 
> 本节纯属理论，很多数据结构不会有代码块——因为各编程语言之间的实现差异极大，而且其中一些结构在某些语言里本来就是内置的。

## 图

图是一种数据结构，它包含一组顶点（或称节点），这些顶点之间可能由一组边（或称连线）连接。

在代码里表示图有两种常见方式（肯定还有别的办法）：用*邻接表*，或者用*邻接矩阵*。

为了讲清这两种主要的图表示方式，我们使用下面这张参考图：

![一个简单图的图形表示](book/images/computer_science/graph_reference.svg)

#### 邻接表

邻接表非常简单：它只是把「邻居」列进一个类似列表的容器里，图每次变化，邻接表也跟着变。这种方法极其灵活，也容易实现。实际上它可以用一张简单的表来表示：

| 节点 | 邻接表 |
| :----: | :--------------- |
| `A`    | `[B, D]`         |
| `B`    | `[A, C, D]`      |
| `C`    | `[B]`            |
| `D`    | `[A, B, E]`      |
| `E`    | `[D]`            |

*参考图对应的简单邻接表*

*（本节内容仍在完善中。）*

#### 邻接矩阵

另一种方法是用矩阵来保存节点之间的关系。我们有一个 $n \times n$ 的矩阵（其中 $n$ 是涉及的节点数），里面填满 0；节点之间每有一条连接，就填一个 $1$（在很多约定里，自环用值 $2$）。

举个例子：

$$
\begin{bmatrix}
0 & 1 & 0 & 1 & 0\\
1 & 0 & 1 & 1 & 0\\
0 & 1 & 0 & 0 & 0\\
1 & 1 & 0 & 0 & 1\\
0 & 0 & 0 & 1 & 0
\end{bmatrix}
$$

如果给矩阵加上标注，读起来会稍微容易些：

|  | **A** | **B** | **C** | **D** | **E** |
| --- | --- | --- | --- | --- | --- |
| **A** | 0 | 1 | 0 | 1 | 0 |
| **B** | 1 | 0 | 1 | 1 | 0 |
| **C** | 0 | 1 | 0 | 0 | 0 |
| **D** | 1 | 1 | 0 | 0 | 1 |
| **E** | 0 | 0 | 0 | 1 | 0 |

*如何读一个邻接矩阵*

> **注意**
> 
> 对于无向图（比如参考图里那一个），邻接矩阵沿主对角线镜像对称。如果你真的想把实现里的最后一点空间都压出来，这条信息可能有用。

用这张表可以看到，「A 行 B 列」是 $1$，说明有一条「A 到 B」的连接；「B 行 A 列」也是 $1$，说明「B 到 A」之间同样有连接。这样一来，把单向关系（也就是有向图）紧凑地存起来也很容易。

*（本节内容仍在完善中。）*

## 树

作为程序员，你迟早要跟树打交道：它是一种用一组节点表示层级关系的数据结构。

树可以定义为一种「递归的数据结构」，由一个节点和一堆挂在它下面的子树组成。

![树结构的一个例子](book/images/computer_science/dfs_example.svg)

能用递归来定义树，这也意味着它们很适合各种递归算法，这能帮你把代码简化不少。

树是许多其他数据结构的基础，比如堆和二叉搜索树。

本书主要关注二叉树：每个节点最多有 2 个子节点的树。

树的一种可能实现如下：

```javascript
class Node{
    /*
     * This is an example of a simple node structure for a tree.
     * It can be used as root or any other node
     */

    constructor(String value){
        this.content = value;
        this.left = null;
        this.right = null;
    }
}

function build_example_tree(){
    // Let's build the example tree; starting with the nodes
    let A = Node("A");
    let B = Node("B");
    let C = Node("C");
    let D = Node("D");
    let E = Node("E");
    let F = Node("F");
    let G = Node("G");
    let H = Node("H");
    let I = Node("I");
    // Now we connect the various components (the edges)
    B.left = A;
    B.right = C;
    F.left = E;
    D.left = B;
    D.right = F;
    H.right = I;
    G.left = D;
    G.right = H;
    // The tree is ready to be used, let's return the root (G)
    return G;
}
```

*代码清单：树类的一种可能实现*

### 深度优先搜索

深度优先搜索是一种所谓的「树遍历算法」，也就是说它本质上是探索树结构的一种方式。在这个算法里，它会先试着走到离根最远的节点，然后「回溯」（也就是往回朝根的方向走）。

如前面所说，我们主要关注二叉树。

![DFS 中节点的访问顺序](book/images/computer_science/tree_traversal_dfs.svg)

深度优先搜索在下列情况下（以及其他情况）可能有用：

- 排序；
- 迷宫生成（见[迷宫生成](#/book/p6-other-algorithms)一节里的[随机 DFS 方法](#/book/p6-other-algorithms)）；
- 迷宫求解（对[寻路](#/book/p6-ai)可能有用）；

不过 DFS 算法藏着一些微妙之处：算法「遍历」树的顺序是一样的，但不同的实现「访问树节点」的方式不同。下面看看节点是怎么被访问的。

讲解 DFS 算法时，我们沿用前面见过的例子树，它在这里再出现一次：

![将被 DFS 遍历的例子树](book/images/computer_science/dfs_example.svg)

#### 前序遍历

前序遍历在访问子节点之前先访问当前节点。也就是说，算法按顺序执行下列操作：

1. 访问当前节点
2. 递归遍历当前节点的左子树
3. 递归遍历当前节点的右子树

如果用前序遍历走一遍例子树，并打印访问到的节点，输出会是：`GDBACFEHI`

用 DFS 实现二叉树前序遍历的一个例子如下：

```javascript
function dfs_traverse_preorder(Node n){
    // Step 1: Visit the node, in this case we print its value
    print(n.content);
    // Step 2: We traverse the left subtree, using recursion;
    if (n.left != null){
        dfs_traverse_preorder(n.left);
    }
    // Step 3: We traverse the right subtre, using recursion;
    if (n.right != null){
        dfs_traverse_preorder(n.right);
    }
}

function main(){
    let root = build_example_tree();
    dfs_traverse_preorder(root);
}
```

*代码清单：用 DFS 对树做前序遍历*

#### 中序遍历

中序遍历按「从左到右」的顺序访问树，它优先遍历左子树，然后才访问当前节点。也就是说，算法按顺序执行下列操作：

1. 递归遍历当前节点的左子树
2. 访问当前节点
3. 递归遍历当前节点的右子树

如果用中序遍历走一遍例子树，并打印访问到的节点，输出会是：`ABCDEFGHI`

注意这种情况下输出是有序的。这是因为例子树是一种特殊的树，叫作「二叉搜索树」。后面专门的一段里会看到更多。

用 DFS 实现二叉树中序遍历的一个例子如下：

```javascript
function dfs_traverse_inorder(n){
    // Step 1: We traverse the left subtree, using recursion;
    if (n.left != null){
        dfs_traverse_inorder(n.left);
    }
    // Step 2: Visit the node, in this case we print its value
    console.log(n.content);
    // Step 3: We traverse the right subtre, using recursion;
    if (n.right != null){
        dfs_traverse_inorder(n.right);
    }
}

function main(){
    let root = build_example_tree();
    dfs_traverse_inorder(root);
}
```

*代码清单：用 DFS 对树做中序遍历*

#### 后序遍历

后序遍历把两个子节点的遍历都排到访问当前节点之前，因此它会执行下列操作：

1. 递归遍历当前节点的左子树
2. 递归遍历当前节点的右子树
3. 访问当前节点

如果用后序遍历走一遍例子树，并打印访问到的节点，输出会是：`ACBEFDIHG`

用 DFS 实现二叉树后序遍历的一个例子如下：

```javascript
function dfs_traverse_postorder(Node n){
    // Step 1: We traverse the left subtree, using recursion;
    if (n.left != null){
        dfs_traverse_postorder(n.left);
    }
    // Step 2: We traverse the right subtre, using recursion;
    if (n.right != null){
        dfs_traverse_postorder(n.right);
    }
    // Step 3: Visit the node, in this case we print its value
    print(n.content);
}

function main(){
    let root = build_example_tree();
    dfs_traverse_postorder(root);
}
```

*代码清单：用 DFS 对树做后序遍历*

#### 反向遍历

这类遍历跟我们已经见过的那些本质上相同，只是右子树优先于左子树。下面把操作列出来备查。

反向前序：

1. 访问当前节点
2. 递归遍历当前节点的右子树
3. 递归遍历当前节点的左子树

反向中序：

1. 递归遍历当前节点的右子树
2. 访问当前节点
3. 递归遍历当前节点的左子树

反向后序：

1. 递归遍历当前节点的右子树
2. 递归遍历当前节点的左子树
3. 访问当前节点

代码就省略了，因为有了前面的例子，很容易推出代码长什么样。

### 广度优先搜索

广度优先搜索（BFS）用的概念和 DFS（深度优先搜索）相反：它不是尽可能深入树里，而是偏好「一层一层地」探索。

先访问根，然后它的所有子节点，接着它所有的侄子节点，以此类推……

![BFS 中节点的访问顺序](book/images/computer_science/tree_traversal_bfs.svg)

这里展示的实现，步骤如下：

1. 建一个队列，把根入队
2. 如果队列不空，取出第一个节点；如果空了，就停下
3. 如果这个节点有子节点，按顺序把它们入队
4. 访问该节点
5. 回到第 2 点

BFS 算法的一种可能实现如下：

```javascript
function traverse_bfs(root){
    // We will use a queue for this algorithm
    let q = [];
    // First thing, we enqueue the root
    q.push(root);
    // Now comes the iterative part. This will keep going until
    // the tree is completely explored.
    while (q.length != 0){
        // We take the first node in the queue
        let n = q.shift();
        // We enqueue its children, if they exist
        if (n.left != null){
            q.push(n.left);
        }
        if (n.right != null){
            q.push(n.right);
        }
        // Now we visit the current node
        console.log(n.content);
        // The loop will continue with the next node in the layer,
        // automatically start the next layer, or stop because there
        // are no more nodes to visit.
    }
}
```

*代码清单：用 BFS 遍历树*

BFS 是解迷宫、找两节点之间最短路径的好算法，这让它成为[寻路](#/book/p6-ai)的好选择。

## 动态数组

在很多语言里，数组的大小是静态的，在编译期就定下来。这严重限制了数组的用处。

动态数组是包在数组外面的一层壳，让它能在需要时扩展大小。这通常意味着插入或删除元素时要多做几步操作。

![动态数组参考图](book/images/computer_science/dynamic_arrays.svg)

### 性能分析

索引一个元素是即时的，因为数组本来就能原生索引自己。

在开头插入一个元素是件重活，因为它要么移动当前的所有元素，要么重建内部的原生数组。这类操作要复制或移动每一个元素，给我们的时间复杂度平均是 `O(n)`。

![在动态数组开头添加一个元素](book/images/computer_science/dynamic_arrays_insert_head.svg)

在末尾插入一个元素，如果我们保留一个指向最后插入元素的指针，这个操作通常发生得很快（时间复杂度 `O(1)`）；但当数组满了，我们需要实例化一个新的原生数组（通常是当前大小的两倍），把所有元素复制进新数组（这个操作的时间复杂度是 `O(n)`）。由于 `O(1)` 操作的数量远远超过 `O(n)` 操作的数量，可以证明长期来看，在动态数组末尾追加元素的时间复杂度平均在 `O(1)` 附近。

![在动态数组末尾添加一个元素](book/images/computer_science/dynamic_arrays_insert_tail.svg)

在任意位置插入一个元素，跟开头插入很像，需要把一部分元素往数组更深处移动，可能是全部元素（当这个任意位置就是数组开头时），于是时间复杂度是 `O(n)`。这样的操作可能触发数组扩容，但对这个估计没有真正的影响。

![在动态数组的任意位置添加一个元素](book/images/computer_science/dynamic_arrays_insert_arbitrary.svg)

有些动态数组的实现会在删除时试着省空间：当元素数量降到数组容量的 $\frac{1}{4}$ 以下时，内部数组按一半大小重建。这样的操作时间复杂度是 `O(n)`。

另一些实现用 $\frac{1}{4}$/$\frac{3}{4}$ 规则：删除让元素数低于数组容量的 $\frac{1}{4}$ 时把容量减半，插入让元素数高于数组容量的 $\frac{3}{4}$ 时把容量翻倍。

> **注意**
> 
> 并不是所有编程语言都原生支持数组，例如 Python 通常用列表（虽然它通过 `array` 标准库支持数组）。

| 操作                  | 平均开销           |
| :---------:                | :-----:                |
| 索引                   | O(1)                   |
| 在开头插入／删除 | O(n)                   |
| 在末尾插入／删除       | O(1) 摊还         |
| 在某个位置插入／删除  | O(n)                   |

*表：动态数组的性能表*

| **容器名称**          | 动态数组 |
| --- | --- |
| **何时使用**          | 所有需要直接索引容器的场合，但插入和删除不是极其频繁，而且通常以「向后推」（在末尾插入）的形式出现 |
| **优点**              | 可直接索引；因为数组在内存里紧凑存放，遍历所有元素很快；追加很快。 |
| **缺点**           | 在任意位置和数组头部插入很慢。 |

*表：动态数组的汇总表*

## 链表

链表是一种由「节点」组成的数据结构，每个节点含有数据，以及一个指向链表中下一个节点的引用。与数组不同，节点在内存里不一定连续，这让索引变得麻烦。

![链表参考图](book/images/computer_science/linked_list_reference.svg)

有些实现带一个指向链表最后一个元素的指针，好让在末尾追加元素更容易、更快。

![双端链表参考图](book/images/computer_science/de_linked_list_reference.svg)

### 性能分析

由于我们手里只有第一个节点的句柄，索引要求我们扫过所有元素，直到找到要的那一个。这个操作潜在的时间复杂度是 `O(n)`。

在开头插入一个元素是即时的，我们只需创建一个新节点，让它指向链表当前的头部，然后更新我们的「句柄」，让它指向新建的节点。操作数量与我们已有多少数据无关，所以时间复杂度是 `O(1)`。

![在链表开头插入一个新节点](book/images/computer_science/linked_list_insert_head.svg)

在末尾追加一个元素的时间复杂度会因所选实现而异：如果链表有指向最后节点的引用，我们只需创建一个新节点，把最后节点的引用（通常叫 `next`）更新为指向新节点，然后更新指向最后节点的引用，让它指向新建的节点（时间复杂度 `O(1)`）。如果我们的队列没有这个引用，我们就得扫一遍整个链表才能找到最后那个节点（时间复杂度 `O(n)`）。

![在（双端）链表末尾插入一个新节点](book/images/computer_science/de_linked_list_insert_tail.svg)

在任意位置插入要求我们扫过链表，直到找到想要的位置，之后只需把引用拆开再正确地重接，这是个很快的操作。

![在（双端）链表的任意位置插入一个新节点](book/images/computer_science/de_linked_list_insert_arbitrary.svg)

| 操作                  | 平均开销                         |
| :---------:                | :-----:                              |
| 索引                   | O(n)                                 |
| 在开头插入／删除 | O(1)                                 |
| 在末尾插入／删除       | O(1) 用于双端链表，否则 o(n)|
| 在某个位置插入／删除  | 查找时间 + O(1)                |

*表：链表的性能表*

| **容器名称**          | 链表 |
| --- | --- |
| **何时使用**          | 所有需要快速插入／删除的场合，无论在头部还是尾部（当作栈或队列使用）。 |
| **优点**              | 插入／删除非常快，遍历所有元素也相当快。 |
| **缺点**           | 在任意位置索引很慢。排序可能很复杂。 |

*表：链表的汇总表*

## 双向链表

双向链表是链表的一个变体：其中每个节点不仅有指向后继的引用，还有指向前驱的引用。这样就能轻松地反向处理链表，不必写那些带着巨大开销的算法。

插入、索引和删除这些操作的执行方式跟我们前面见过的经典单向链表类似，只是多了一个指针要照顾。

![双向链表参考图](book/images/computer_science/doubly_linked_list_reference.svg)

| 操作                  | 平均开销          |
| :---------:                | :-----:               |
| 索引                   | O(n)                  |
| 在开头插入／删除 | O(1)                  |
| 在末尾插入／删除       | O(1)                  |
| 在某个位置插入／删除  | 查找时间 + O(1) |

*表：双向链表的性能表*

| **容器名称**          | 双向链表 |
| --- | --- |
| **何时使用**          | 所有需要快速插入／删除的场合，无论在头部还是尾部（栈或队列），或者需要正向、反向遍历整个链表。 |
| **优点**              | 插入／删除非常快，遍历所有元素也相当快。可以轻松按逆序迭代链表。 |
| **缺点**           | 在任意位置索引很慢。排序可能很复杂。 |

*表：链表的汇总表*

## 哈希表

哈希表是存储**无序数据**的好办法，这些数据可以用一个「键」来引用。这类结构有各种名字，比如「映射」「字典」或「哈希映射」。

哈希映射背后的想法是：让键经过一个*[哈希函数](#/book/p99-glossary)*，由它决定这个元素在内部结构里放在哪儿。

![哈希表参考图（带桶的哈希表）](book/images/computer_science/hashtable_reference.svg)

实现哈希表最简单的办法是用「带桶的数组」：一个数组，其中每个格子都带一个指向链表的引用。

平均来看，查找一个元素需要让键过一遍哈希函数，这个哈希函数会立刻告诉我们元素在内部结构里的位置。于是时间复杂度是 $O(1)$。

插入的性能差不多，键会被哈希函数处理，由此决定用哪个链表来存这个元素。

删除也是同样的方式，把键过一遍哈希函数，然后删掉那个值；时间复杂度是 $O(1)$

| 操作  | 平均开销   |
| :---------:| :-----:        |
| 查找  | O(1)           |
| 插入     | O(1)           |
| 删除     | O(1)           |

*表：哈希表的性能表*

| **容器名称**          | 哈希表 |
| --- | --- |
| **何时使用**          | 所有需要通过一个定义明确的键快速访问某个元素的场合。构建无序数据集。 |
| **优点**              | 插入／删除快，可以按键直接索引（在不发生哈希冲突的情况下）。 |
| **缺点**           | 如果哈希函数不好，它的性能会退化成链表；无法排序。 |

*表：哈希表的汇总表*

## 二叉搜索树（BST）

二叉搜索树，有时也叫「有序树」，是一种在自身元素之间存在「序关系」的容器。

![二叉搜索树参考图](book/images/computer_science/BST.svg)

序关系让我们能得到一棵能区分「更大」与「更小」值的树，于是查找变得非常快，代价是插入和删除稍微慢一点。

在 BST 里查找很容易：从根开始，检查当前节点是不是要找的值；如果不是，就把当前节点的值与要找的值比较。

如果要找的值更大，我们就在右子节点上找。如果它更小，我们就在左子节点上继续找。

递归执行这个算法，就会带我们找到那个节点（如果它存在）。这个算法的时间复杂度是 $O(log(n))$。

类似地，插入会递归检查各个子树，直到找到值该待的地方。插入操作的时间复杂度跟查找一样：$O(log(n))$。

删除在概念上稍微复杂一点，因为必须维持节点的顺序。这个操作的时间复杂度是 $O(log(n))$。

| 操作  | 平均开销        |
| :---------:| :-----:             |
| 查找  | O(log(n))           |
| 插入     | O(log(n))           |
| 删除     | O(log(n))           |

*表：二叉搜索树的性能表*

| **容器名称**          | 二叉搜索树 |
| --- | --- |
| **何时使用**          | 需要整体性能良好、并且要求查找很快的场合。 |
| **优点**              | 插入和删除的时间不错，在这种结构上查找很快。 |
| **缺点**           | 鉴于这种数据结构的性质，既没有直接索引，也不能排序。 |

*表：二叉搜索树的汇总表*

## 堆

堆是一种基于树的数据结构，我们要努力维持所谓的「堆性质」。堆性质定义了我们用的是哪种堆：

- **最大堆（Max-Heap）：** 对每个节点 `N` 和它的父节点 `P`，我们总有 `P` 的值大于或等于 `N` 的值；
- **最小堆（Min-Heap）：** 对每个节点 `N` 和它的父节点 `P`，我们总有 `P` 的值小于或等于 `N` 的值；

![堆参考图（最小堆）](book/images/computer_science/heap_reference.svg)

堆是优先队列最高效的实现之一，因为优先级最高（或最低）的元素就存在根上，可以在常数时间内找到。

| 操作      | 平均开销                                               |
| :------:       | :-----------------:                                        |
| 查找最小值   | $O(1)$ 到 $O(log(n))$，取决于实现     |
| 删除最小值 | $O(log(n))$                                                |
| 插入         | $\Theta(1)$ 到 $O(log(n))$，取决于实现 |

*表：堆的性能表*

| **容器名称**          | 堆 |
| --- | --- |
| **何时使用**          | 所有需要快速找到／取出容器中最小值或最大值的场合；比如优先队列。 |
| **优点**              | 整体时间复杂度不错，作为优先队列使用时性能最强。 |
| **缺点**           | 没有内在的顺序，通用场景下有更好的选择。 |

*表：堆的汇总表*

## 栈

栈是一种特别的数据结构，它的工作方式很有限：你只能在栈顶放入或取走元素，另外还能「窥视」一下栈顶。

![栈是怎么工作的](book/images/computer_science/stack.svg)

栈是 LIFO（后进先出）数据结构，既可以用链表实现，也可以用一个索引得很巧妙的数组实现。

取决于具体实现，从栈上「弹出」元素的操作也会把那个元素返回，好让接下来的计算直接使用。

![栈的数组实现与链表实现](book/images/computer_science/stack_implementation.svg)

## 队列

队列与栈正好相反，它们是 FIFO（先进先出）数据结构：你可以把元素放到队尾，而取出元素则发生在队头。

![队列是怎么工作的](book/images/computer_science/queue.svg)

取决于具体实现，从队列「出队」的操作也会把刚移除的那个元素返回，好让接下来的计算直接使用。

和栈一样，队列利用了自身工作方式上的限制，来换取对结构本身更强的控制。队列通常用链表实现，但也可以用数组实现，借助多个索引，以及在迭代时做索引回绕。

![队列的数组实现与链表实现](book/images/computer_science/queue_implementation.svg)

## 循环队列

循环队列是一种特别的队列，它可以被无限迭代：迭代器每次越过队列里的最后一个元素之后，就会绕回开头。

![循环队列是怎么工作的](book/images/computer_science/circular_queue.svg)

循环队列可以用链表实现，也可以用索引得很巧妙的数组实现，各自带着这类结构固有的优点和缺点。

![循环队列的数组实现与链表实现](book/images/computer_science/circular_queue_implementation.svg)

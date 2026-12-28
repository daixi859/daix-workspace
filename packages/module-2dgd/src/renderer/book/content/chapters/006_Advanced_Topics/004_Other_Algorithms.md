# 其他有用的算法

> *花哨的算法在 n 小的时候很慢，而 n 通常都很小。*
> —— Rob Pike

## 世界生成

### 中点位移算法

顾名思义，这个算法就是递归地取两个端点之间的中点，然后把它「位移」。

先看看它是怎么工作的。我们有一片完全平坦的地形：

![中点位移算法是怎么工作的（1/4）](book/images/algorithms/MDA_1.svg)

然后我们取两个端点之间的中点，把它随机地（向上或向下）移动一段量（在两个合理的界限之间）：

![中点位移算法是怎么工作的（2/4）](book/images/algorithms/MDA_2.svg)

这个例子里我们把它往上移了一定的量，现在我们取前一个中点左右两侧的两个中点，也把它们位移：

![中点位移算法是怎么工作的（3/4）](book/images/algorithms/MDA_3.svg)

接着我们取刚生成的各线段之间的中点，再位移一次：

![中点位移算法是怎么工作的（4/4）](book/images/algorithms/MDA_4.svg)

每次位移的量通常比前几次更小，这样最初的几次位移给出地形的「大致形状」，越往后的位移则给我们的地形添「细节」。

当我们达到预先设定的细分次数时算法终止，这个次数有时叫「八度」（octaves）。上一个例子里有 4 个八度。

下面看一个中点位移算法的可行实现：

```javascript
let MIN = 0;
let MAX = 100;
let OCTAVES = 5;

// This will contain the "heights" of our terrain
let terrain = [];

// We start by deciding the start and end "heights" of our terrain
terrain[0] = Math.random() * (MAX - MIN) + MIN;
terrain[31] = Math.random() * (MAX - MIN) + MIN;
// We interpolate all the missing values
interpolate(terrain, 0, 31);

function midpoint_displacement(begin, end, octave){
    // Get the midpoint
    let midpoint = Math.floor((end - begin) / 2);
    // Get the midpoint value
    let value = (Math.abs(terrain[end] - terrain[begin])) / 2;
    // Get the possible displacement
    let displacement = MAX / octave;
    // Displace by a random amount
    value = value + Math.random() * 2 * displacement - displacement;
    // Apply the value
    terrain[midpoint] = value;
    // Interpolate the values between begin and midpoint
    for (let i = begin + 1; i < midpoint;  i++){
        terrain[i] = interpolate(terrain, begin, midpoint);
    }
    // Interpolate the values between midpoint and the end
    for (let i = midpoint + 1; i < end;  i++){
        terrain[i] = interpolate(terrain, midpoint, end);
    }
    // Recursion on the subtree
    if (octave < OCTAVES){
        // Recur left
        midpoint_displacement(begin, midpoint, octave + 1);
        // Recur right
        midpoint_displacement(midpoint, end, octave + 1);
    }
}
```

*代码清单：中点位移算法的一个示例实现*

> **注意**
> 
> 这个算法很容易扩展出二维高度图（高度图又可以拿来生成三维地面）和噪声纹理，但它也会带来一些能被看出来的瑕疵。菱形—方形算法解决了这个问题。

### 菱形—方形算法

菱形—方形算法是中点位移算法在二维上的进化版（到现在为止，我们只在一个维度上改了一个值）。

算法迭代地重复两个步骤：

- 一个**菱形步骤**：找出所有正方形，取它们的中心，把中心设为四个角的平均值再加上一段随机位移；
- 一个**方形步骤**：找出所有菱形，取它们的中心，把中心设为四个角的平均值再加上一段随机位移。

看看它是怎么工作的。

首先，我们用任意值给正方形的四个角做引导，这就是我们的起点。

![菱形—方形算法是怎么工作的（1/5）](book/images/algorithms/diamond_square_1.svg)

现在做第一次「菱形步骤」：我们只有一个带 4 个角的大正方形，找出它的中心，把中心设为四个角的平均值并施加一段随机位移。

![菱形—方形算法是怎么工作的（2/5）](book/images/algorithms/diamond_square_2.svg)

现在可以做第一次「方形步骤」：我们有 4 个菱形，找出它们的中心（红色），把中心设为相邻格子的平均值加上一段随机位移。

![菱形—方形算法是怎么工作的（3/5）](book/images/algorithms/diamond_square_3.svg)

现在我们可以在得到的四个更小的正方形上再做一次「菱形步骤」，取它们的中心，同样取平均再位移。

![菱形—方形算法是怎么工作的（4/5）](book/images/algorithms/diamond_square_4.svg)

最后一步，对这个 5x5 的网格，我们再做一个「方形步骤」，找出 12 个更小的菱形，同样取角的平均值并施加位移。

![菱形—方形算法是怎么工作的（5/5）](book/images/algorithms/diamond_square_5.svg)

*（本节内容仍在完善中。）*

### 迷宫生成

迷宫生成是绝大多数地牢生成系统的基础：你可以生成一个迷宫，从中凿出几个房间，放一个入口和一个出口，就得到了一个很不错的小地牢。

可以用来生成迷宫的想法有很多：有些基于一张准备好的地图、把它精修成迷宫；有些基于墙而不是瓦片。这里我们看现有大量算法中的几种。

#### 随机化深度优先搜索（递归回溯器）

深度优先搜索（DFS）算法在树与图结构的世界里是一种已知的遍历算法。我们可以拿随机化的 DFS 当一个简单的迷宫生成算法用。

随机化 DFS 算法通常用回溯技巧加一个递归例程实现：这样的算法就叫「递归回溯器」。

算法背后的想法是：从一个确定的「格子」出发，随机选一个可走的方向，凿出一条路来。

![递归回溯器算法是怎么工作的（1）](book/images/algorithms/RDFS_1.svg)

当算法发现没有可走的方向，就意味着我们「挖掘机」的「头」撞上了已经探索过的格子或地图边界。

![递归回溯器算法是怎么工作的（2）](book/images/algorithms/RDFS_2.svg)

这种情况下我们「回溯」，直到找到一个至少还有一个可走方向的格子，然后继续探索。

![递归回溯器算法是怎么工作的（3）](book/images/algorithms/RDFS_3.svg)

这种「挖掘与回溯」会一直进行下去，直到没有尚未访问过的格子。

![递归回溯器算法是怎么工作的（4）](book/images/algorithms/RDFS_4.svg)

在算法的某些版本里，我们还需要记录将会被当作「墙」的格子，所以实际实现各有不同。

```javascript
class Maze{
    constructor(w, h){
        /*
         * A simple constructor
         */
        this.width = w;  // Needs to be an odd number
        this.height = h;  // Needs to be an odd number

        // Create a 2D matrix containing the maze data
        // False = Path, True = Wall
        this.cells = [];
        // Create a 2D array filled with "True"
        for (let i = 0; i < h; i++){
            this.cells[i] = new Array(w).fill(true);
        }
    }

    make_path(x, y){
        /*
         * Given a cell coordinates, sets the cell as a path
         */
        cells[y][x] = false;
    }

    make_wall(x, y){
        /*
         * Given a cell coordinates, sets the cell as a wall
         */
        cells[y][x] = true;
    }

    is_wall(x, y){
        /*
         * Returns true if the given cell coordinates are inside the maze
         * boundaries and if the selected cell is a wall
         */
        // Let's check if the coordinates are within the maze grid
        if ((x >= 0) && (x < width) && (y >= 0) && (y < height)){
            // if they are, then we can check if the cell is a wall
            return cells[y][x];
        }else{
             // If we're outside the maze boundaries, we return false
             return false;
        }
    }

    draw_maze(x, y){
        /*
         * Draws a maze using the recursive backtracker algorithm and
         * system stack recursion.
         *
         * This version will dig walls 2 cells at a time, thus leaving some cells
         * acting as "walls" instead of having a more complex structure.
        */
        // We dig a path in the current cell
        make_path(x, y);
        // We create a list of available directions (x and y)
        directions = [
            {"x": 1, "y": 0},
            {"x": -1, "y": 0},
            {"x": 0, "y": 1},
            {"x": 0, "y": -1}
        ];
        // And we shuffle them
        directions = shuffle_array(directions);

        // While there is at least one direction available
        while (directions.length != 0){
            // We take the last item in our directions list (which is random)
            direction_to_try = directions.pop();

            // Calculate the new node's coordinates using the chosen direction.
            // We are doubling the movement in each direction, so some cells
            // can act as walls
            let next_x = x + (direction_to_try.x * 2);
            let next_y = y + (direction_to_try.y * 2);

            // If the node we found is a wall, it means we didn't visit it
            // (and it's inside our maze boundaries)
            if (is_wall(next_x, next_y)){
                // We have found a new node to dig towards

                // Since we are moving 2 cells at a time, we need to carve
                // the cell that "links" our "current node" and the "next node"
                let link_cell_x = x + direction_to_try.x;
                let link_cell_y = y + direction_to_try.y;
                make_path(link_cell_x, link_cell_y);

                // Repeat the carving process with the new coordinates
                draw_maze(next_x, next_y);
            }
        }
        // If all available directions are exhausted, we return (thus popping
        // one layer from the system stack: we go back one step)
        // If we are back at the starting cell, the algorithm terminates
        return;
    }
}
```

*代码清单：递归回溯器迷宫生成的一个示例实现*

这个算法可能牵涉大量递归，会让你的程序发生*[栈溢出](#/book/p99-glossary)*，算法跑不下去，整个游戏也跟着垮掉。可以用一个显式栈代替调用栈来绕开这个问题。

```javascript
class Maze{
    constructor(w, h){
        /*
         * A simple constructor
         */
        this.width = w;  // Needs to be an odd number
        this.height = h;  // Needs to be an odd number

        // Create a 2D matrix containing the maze data
        // False = Path, True = Wall
        this.cells = [];
        // Create a 2D array filled with "True"
        for (let i = 0; i < h; i++){
            this.cells[i] = new Array(w).fill(true);
        }
        this.carved_passages = [];
    }

    // ...
    // Same as the previous example
    // ...

    draw_maze(x, y){
        /*
         * Draws a maze using the recursive backtracker algorithm and
         * system stack recursion.
         *
         * This version will dig walls 2 cells at a time, thus leaving some cells
         * acting as "walls" instead of having a more complex structure.
        */
        // First thing, we push our cell into our "carved passages",
        // this will simulate the system stack
        this.carved_passages.push({"x": x, "y": y});
        // When the "carved_passages" array is empty, we are back at the start of the maze
        let stored_x = x;
        let stored_y = y;
        let next_x = null;
        let next_y = null;
        // While the array is not empty
        while (!carved_passages.length != 0){
            // We dig a path in the current cell
            make_path(stored_x, stored_y);
            // We create a list of available directions (x and y)
            directions = [
                {"x": 1, "y": 0},
                {"x": -1, "y": 0},
                {"x": 0, "y": 1},
                {"x": 0, "y": -1}
            ];
            // And we shuffle them (it needs a specialized function, cause javascript doesn't have one)
            directions = shuffle_array(directions);

            // While there is at least one direction available
            while (directions.length != 0){
                // We take the last item in our directions list (which is random)
                direction_to_try = directions.pop();

                // Calculate the new node's coordinates using the chosen direction.
                // We are doubling the movement in each direction, so some cells
                // can act as walls
                next_x = stored_x + (direction_to_try.x * 2);
                next_y = stored_y + (direction_to_try.y * 2);

                // If the node we found is a wall, it means we didn't visit it
                // (and it's inside our maze boundaries)
                if (is_wall(next_x, next_y)){
                    // We have found a new node to dig towards

                    // Since we are moving 2 cells at a time, we need to carve
                    // the cell that "links" our "current node" and the "next node"
                    let link_cell_x = stored_x + direction_to_try.x;
                    let link_cell_y = stored_y + direction_to_try.y;
                    make_path(link_cell_x, link_cell_y);

                    // Repeat the carving process with the new coordinates
                    // we do this by pushing into the stack
                    carved_passages.push({"x": next_x, "y": next_y});
                }
            }
            // If all available directions are exhausted, we pop
            // one layer from our stack: we go back one step
            if (directions.length == 0){
                let popped_vector = carved_passages.pop();
                stored_x = popped_vector.x;
                stored_y = popped_vector.y;
            }else{
                // If not, we continue
                stored_x = next_x;
                stored_y = next_y;
            }
        }
    }
}
```

*代码清单：使用显式栈的递归回溯器的示例实现*

这个算法取自深度优先搜索，因此会偏向于造出非常长的走廊。

#### 随机化克鲁斯卡尔算法

这个算法基于最小生成树算法的一个随机化版本，也就是克鲁斯卡尔算法。

算法需要下面这些数据结构才能工作：

- 一个存放迷宫所有「墙」的结构，可以是一个列表
- 一个能方便地合并不相交集合的结构，里面存放格子

起初所有格子都被墙隔开，每个格子自成一个集合。

![随机化克鲁斯卡尔算法是怎么工作的（1/6）](book/images/algorithms/Kruskal1.svg)

现在我们随机从列表里选一堵墙：如果这堵墙隔开的两个格子属于不同的集合，我们就删掉这堵墙，把这两个格子并成一个集合。

![随机化克鲁斯卡尔算法是怎么工作的（2/6）](book/images/algorithms/Kruskal2.svg)

「属于不同集合」这项检查让我们能避免在迷宫里造出环（在某些情况下也避免删掉所有的墙）。接着我们选另一堵墙，检查被它分开的格子是否来自不同的集合，然后合并它们。

![随机化克鲁斯卡尔算法是怎么工作的（3/6）](book/images/algorithms/Kruskal3.svg)

这看着还不怎么像迷宫，但随着格子被合并，我们开始能在迷宫里看到一些短路径成形。

![随机化克鲁斯卡尔算法是怎么工作的（4/6）](book/images/algorithms/Kruskal4.svg)

正如前面所说，黑色的格子正在发展出路径。集合变大之后，我们能「拆掉」用来合并集合的墙就变少了。

![随机化克鲁斯卡尔算法是怎么工作的（5/6）](book/images/algorithms/Kruskal5.svg)

当只剩下一个集合时，我们的迷宫就完成了。

![随机化克鲁斯卡尔算法是怎么工作的（6/6）](book/images/algorithms/Kruskal6.svg)

因为基于最小生成树算法，这个算法偏向于造出大量很短的死胡同。

下面看随机化克鲁斯卡尔算法的一个示例实现：

*（本节内容仍在完善中。）*

#### 递归分割算法

这个算法和递归回溯器有点相似，但它关注的不是通路而是墙：想法是用一道水平或竖直的、带一个随机位置「洞」的墙，递归地分割可用的空间。

当「竖直」和「水平」两种墙之间的选择被上一次分割得到的子区域尺寸影响时，这个算法能给出更好的结果。

看看算法是怎么工作的。

从一个没有墙的空迷宫出发，我们决定第一道墙的方向（水平或竖直），把它加在一个随机位置上，并确保这道墙上有一个开口。

![递归分割算法是怎么工作的（1/6）](book/images/algorithms/recursive_division_1.svg)

我们递归地在得到的两个子区域里选一个，再随机加一道新的墙，位置和方向都随机。

![递归分割算法是怎么工作的（2/6）](book/images/algorithms/recursive_division_2.svg)

我们再选其中一个子子区域，再加一道墙，位置和方向同样随机。

![递归分割算法是怎么工作的（3/6）](book/images/algorithms/recursive_division_3.svg)

我们就这样递归地不断细分每个子区域、不断加墙，直到某个子区域的两个维度（水平或竖直）之一等于 1 个格子。

![递归分割算法是怎么工作的（4/6）](book/images/algorithms/recursive_division_4.svg)

这种情况一发生，我们就回溯到之前某个子区域，继续下去。

![递归分割算法是怎么工作的（5/6）](book/images/algorithms/recursive_division_5.svg)

这样一直进行到迷宫完成为止。

![递归分割算法是怎么工作的（6/6）](book/images/algorithms/recursive_division_6.png)

虽然它是现有算法里最高效的那一类（考虑到它可以很容易改写成多线程版本），但就其本性而言，这个算法天然偏向于造出很长的墙，让迷宫带着很强的「矩形感」。

迷宫越大，这种偏向就明显，比如下面这个。

![递归分割算法的偏向](book/images/algorithms/recursive_division_maze.png)

下面看这个算法的一个示例实现：

*（本节内容仍在完善中。）*

#### 二叉树算法

这是另一个非常高效的「通路挖掘」算法：对每个格子，我们凿一条向上或者向左的通路（但绝不同时两个方向都凿）。

看看算法是怎么工作的：我们从迷宫的右下角格子（最后一个格子）开始。

![二叉树迷宫生成是怎么工作的（1/6）](book/images/algorithms/bintree_1.svg)

现在我们随机决定向上还是向左凿通路（我们不会凿出一条「在墙上破洞」的通路）。这个例子里我们向左。

![二叉树迷宫生成是怎么工作的（2/6）](book/images/algorithms/bintree_2.svg)

现在我们去倒数第二个格子……

![二叉树迷宫生成是怎么工作的（3/6）](book/images/algorithms/bintree_3.svg)

再随机决定向上还是向左凿通路，这次我们选了向上。

![二叉树迷宫生成是怎么工作的（4/6）](book/images/algorithms/bintree_4.svg)

我们再次移到「前一个」格子继续这个过程，直到撞上左墙（这会强制我们向上凿通路）或顶墙（这会强制我们向左走）；当顶墙和左墙同时撞上时，我们就停下。

![二叉树迷宫生成是怎么工作的（5/6）](book/images/algorithms/bintree_5.svg)

这是算法的结果：

![二叉树迷宫生成是怎么工作的（6/6）](book/images/algorithms/bintree_6.svg)

由于它深深扎根于计算机科学的「二叉树」结构（其中根在左上角），这个算法只会展现迷宫里可用格子类型的一半：没有十字路口，所有死胡同都只有一条向上或向左的通路（但同样，绝不同时两个方向都有）。

下面看「二叉树算法」的一个示例实现：

*（本节内容仍在完善中。）*

#### 埃勒算法

埃勒算法是目前已知最省内存的迷宫生成算法：你一行一行地生成迷宫，创建过程中不需要把整个迷宫记在内存里。

开始的时候，我们定下迷宫的宽和高，创建一个和想要的宽度一样长的一行，然后把每个格子设成它自己的「集合」。

![埃勒迷宫生成算法是怎么工作的（1/7）](book/images/algorithms/eller_1.svg)

现在我们在格子里扫一遍，随机合并属于两个不同「集合」的相邻格子。

![埃勒迷宫生成算法是怎么工作的（2/7）](book/images/algorithms/eller_2.svg)

合并之后，我们在底墙上开一些「洞」，确保每个「集合」至少有一个洞能通到下一行。

![埃勒迷宫生成算法是怎么工作的（3/7）](book/images/algorithms/eller_3.svg)

之后我们开始创建下一行，把有「洞」的格子和上一行连起来，并把它们归入同一个集合。图里灰色的格子还没有分配到集合。

![埃勒迷宫生成算法是怎么工作的（4/7）](book/images/algorithms/eller_4.svg)

接着我们给剩下的格子分配新的集合。

![埃勒迷宫生成算法是怎么工作的（5/7）](book/images/algorithms/eller_5.svg)

到这里我们只需要迭代，把上一行无视掉：合并那些不属于同一个「集合」的相邻格子（上一行我们涂灰了）。

![埃勒迷宫生成算法是怎么工作的（6/7）](book/images/algorithms/eller_6.svg)

然后我们为每个集合开「洞」，准备下一行。如果我们希望迷宫完全连通，那么在处理最后一行时，把所有格子直接合并即可。

![埃勒迷宫生成算法是怎么工作的（7/7）](book/images/algorithms/eller_7.svg)

显然，迭代可以做任意多次，想要多大的迷宫就能得到多大的迷宫。这个算法没有明显的偏向，很适合非常高效的地牢生成——比如说，在你往里面加房间的时候。

下面看这个古怪但有趣的算法的一种可行实现：

*（本节内容仍在完善中。）*

## 地牢生成

*（本节内容仍在完善中。）*

## 噪声生成

「噪声」可以是游戏开发里很重要的一部分：我们可以用它造纹理，甚至用它生成世界。这一节我们看看怎样高效地生成「噪声」，并且拿到想要的结果：从完全随机的噪声到更有「自然感」、可以用来造地图的噪声。

### 随机噪声（雪花屏）

我们能生成的最简单的噪声也叫「雪花屏」（static）：对我们处理过程中的每一个单位（比如一个像素），我们在两个界限之间生成一个随机数。

下面是一个随机噪声的例子：

![随机噪声的例子](book/images/algorithms/random_noise.png)

用几行代码就能造出某种「电视雪花屏」，像下面这样：

```javascript
let WIDTH = 800;
let HEIGHT = 600;
// We create an empty texture (assuming it can be seen as a 2D array)
let texture = new Texture(WIDTH, HEIGHT);

// Now we iterate through each pixel of the texture
for (const row in texture){
    for (const pixel in row){
        // We create a random gray color (0 is black, 255 is white)
        let rand_gray_tone = Math.random() * 255;
        // Most colors are made of Red Green and Blue, by placing them at the
        // same value, we get a tone of gray
        let rand_color = new Color(rand_gray_tone, rand_gray_tone, rand_gray_tone);
        pixel.setColor(rand_color);
    }
}
```

*代码清单：随机噪声的一个示例实现*

### 柏林噪声

*（本节内容仍在完善中。）*

## 动画

### 骨骼动画

*（本节内容仍在完善中。）*

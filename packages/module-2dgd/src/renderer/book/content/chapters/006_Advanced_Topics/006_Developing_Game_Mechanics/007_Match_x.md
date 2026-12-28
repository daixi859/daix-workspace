# 三消类游戏

## 管理并绘制网格

做三消类游戏时，场地的一个好数据结构是矩阵。

在多数编程语言里，矩阵被存成「数组的数组」：其中数组的每个元素代表一行，而每一行的每个元素是一块瓦片。

![矩阵存成「数组的数组」的示例](book/images/developing_mechanics/array_arrays.svg)

这是解释网格的极好方式，但与此同时，如果你不小心，它也会打开一些陷阱的门。

很多编程语言允许用连着几个访问运算符（通常就是 `[]`）直接访问「数组的数组」里的元素。

通常用第一个 `[]` 访问到的每个元素代表行，第二次用 `[]` 才访问列，于是你就得这样直接访问元素：`matrix[y][x]`，其中「y」是行号，「x」是列号——这可能有点反直觉。

上一个例子里，如果我们想访问高亮的那一项，它在第三行（下标 2）、第五列（下标 4），就得写 `matrix[2][4]`，这跟很多人习惯用 `(x,y)` 坐标去想的做法正好相反。

请尽量把视觉表示和数据结构在心里分开，以免混淆。

## 找出并消除匹配

如果你做的是一个简单三消游戏，只能横向或纵向匹配瓦片，那么找匹配的算法无论从概念上还是从计算上都相当简单。

主要思路是把「横向匹配」和「纵向匹配」拆开处理。这能简化算法，也能避开一些陷阱（除非你想给「T 形」和「L 形」匹配额外奖励）。

横向匹配的想法是：逐行扫过去，用几个变量记下当前匹配的长度，以及当前这段「进行中」匹配的颜色。一旦遇到不同的颜色，如果「进行中」匹配的长度大于「x」（通常是 3），我们就把涉及的瓦片引用存起来，供之后消除。

类似地，我们可以对纵向匹配做同样的算法：逐列扫过去，把匹配存下来。

下面是一个伪代码示例：

```javascript
function findHorizontalMatches(){
    let matchLength = 0;
    const minMatchLength = 3;
    matches = [];
    for (const row in matrix){
        let lastMatchingTile = null;
        for (const column in row){
            let currentTile = matrix[row][column].tile;
            if (currentTile == lastMatchingTile){
                matchLength = matchLength + 1;
            }else{
                if (matchLength >= minMatchLength){
                    // We need to memorize all the tiles involved in the match
                    for (let i = column - matchLength; i <= column; i++){
                        matches.push(matrix[row][i]);
                    }
                }else{
                    // No matches, reset the counter and set the current tile as last matching
                    matchLength = 1;
                    lastMatchingTile = currentTile;
                }
            }
            // We need to account for the right-hand border corner case
            if (column == matrix[row].length){
                if (matchLength >= minMatchLength){
                    // We need to memorize all the tiles involved in the match
                    for (let i = column - matchLength; i <= column; i++){
                        matches.push(matrix[row][i]);
                    }
                }
            }
        }
    }
    return matches;
}
```

*代码清单：在三消游戏里找横向匹配*

让我们说一说算法最后几行：它们专门用来处理一个特殊情况，即某个匹配正好结束在屏幕右边界上。

如果没有这段代码，匹配数会多加 1，然后 for 循环把一切都重置，这个匹配就丢了。

类似地，我们可以写一个算法，把纵向匹配也存下来供之后消除：

```javascript
function findVerticalMatches(){
    let matchLength = 0;
    const minMatchLength = 3;
    matches = [];
    for (const column in matrix){
        let lastMatchingTile = null;
        for (const row in column){
            let currentTile = matrix[row][column].tile;
            if (currentTile == lastMatchingTile){
                matchLength = matchLength + 1;
            }else{
                if (matchLength >= minMatchLength){
                    // We need to memorize all the tiles involved in the match
                    for (let i = row-matchLength; i <= row; i++){
                        matches.push(matrix[i][column]);
                    }
                }else{
                    // No matches, reset the counter and set the current tile as last matching
                    matchLength = 1;
                    lastMatchingTile = currentTile;
                }
            }
            // We need to account for the bottom border corner case
            if (row == matrix.length){
                if (matchLength >= minMatchLength){
                    // We need to memorize all the tiles involved in the match
                    for (let i = row-matchLength; i <= row; i++){
                        matches.push(matrix[i][column]);
                    }
                }
            }
        }
    }
    return matches;
}
```

*代码清单：在三消游戏里找纵向匹配*

两个算法的复杂度都是 $O(n)$，其中「n」是屏幕上瓦片的数量。

现在我们可以把每个被记为「属于某个匹配」的瓦片消除掉了，最快的办法也许是把这块瓦片设成 `null`（或者你所用编程语言里对应的值）。

### 为什么我们不立刻删掉匹配？

我们可以那样做，但那会打开一个不容易处理的陷阱之门：遇到一个「T」形匹配时，我们会发现「横向匹配」算法删掉了这个匹配的一部分，于是「纵向匹配」算法就没法完成这个「T 形匹配」，因为它需要的瓦片已经被删了。

看下面这张图就更好理解：

![立刻删除匹配会发生什么](book/images/developing_mechanics/immediate_deletion.svg)

从第一张图可以看到，有一个 T 形匹配，涉及第 0 行的格子 0、1、2，第 1 行的格子 1，以及第 2 行的格子 1。

如果我们立刻删掉横向匹配，就会失去完成纵向匹配的可能（第二张图里高亮的部分）。

所以我们先把一切都记下来，然后一次性把所有匹配删掉，就没有丢东西的风险了。

## 补充被消除的瓦片并应用重力

到了这一步，让「悬空的瓦片」落回正确位置很容易：最难的部分是处理好图形上的补间，让它给出我们在很多三消游戏里看到的那种「下落效果」。

下面是这个算法的一种可能实现：

```javascript
function removeMatches(){
    for (const tile in matches){
        matrix[tile.y][tile.x] = null;
    }
    matches = [];
}

function findFallingTiles(){
    // Our falling tiles list, will be used for tweening
    let falling_tiles = {};
    // We scroll each column of the board
    for (constcolumn in matrix){
        let found_space = false;
        let spaceY = 0;
        // We scroll each row, from bottom to top
        let y = matrix.length();
        while (y > 0){
            let tile = matrix[y][x];
            if (found_space){
                // If the current tile is not a space, bring it to the lowest space
                if (tile != null){
                    // Put it in the correct spot
                    matrix[spaceY][column] = tile;
                    tile.y = spaceY;

                    // Set the old position to empty
                    matrix[column][y] = null;

                    // Set the tween starting position for later
                    falling_tiles[tile] = y;

                    // We reset the found_space for next loop
                    found_space = false;
                    // We need to re-scan this tile (it will be empty, but there may be more tiles above)
                    y = spaceY;

                    // Reset spaceY for next loop
                    spaceY = 0;
                }
            }else if (tile == null){
                found_space = true
                // In case we didn't find a space yet, this is the one
                if (spaceY == 0){
                    spaceY = y;
                }
            }
            // We go up one tile
            y = y - 1;
        }
    }
    return falling_tiles;
}
```

*代码清单：消除匹配并准备补间表*

我们可以用这张表、用自己最喜欢的方法给图形做补间：我们用的这个映射会包含补间的起始位置，而结束位置就是瓦片身上设置的位置。

图形补间之后，我们还需要创建新的瓦片，去填满被匹配和移动瓦片留下的洞。

```javascript
function createNewTiles(){
    // Our falling tiles list, will be used for tweening
    let falling_tiles = {};
    // We scroll each column of the board
    for (const column in matrix){
        for (const tile in column){
            if (tile == null){
                let new_tile = Tile.random();
                new_tile.y = - 64; // A value that is out of the board
                matrix[column][tile] = new_tile;

                // Add this tile to the falling tiles mapping
                falling_tiles[new_tile] = tile.y;
            }
        }
    }
    return falling_tiles;
}
```

*代码清单：创建新瓦片并准备另一张补间表*

创建瓦片并把它们补间到位之后，还需要检查落下的瓦片又造出了哪些新的匹配（并最终通知某种「连击系统」，用来套用「得分倍率系统」，甚至用[观察者模式](#/book/p6-design-patterns-behavioural)做一个成就系统）。

*（本节内容仍在完善中。）*

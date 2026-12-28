# 字体

## 字体类别

在动手讲字体以及把它们整合进游戏的各种方式之前，我们应当先从一些定义开始，并按字体自身的特征给字体分类。

### 衬线字体与无衬线字体

在字体排版里，*衬线*（serifs）是某些字体中字母（或符号）的粗笔画上附着的小笔画。使用衬线的字族叫**衬线字体**（serif font）或 **serif 字体**（serif typeface）。

衬线字体看起来更优雅，带着一种「罗马式」的感觉（事实上，衬线字体也叫*罗马体*），适合设定在历史背景里的游戏，或者需要在自己的世界里营造出一种伪「历史厚重感」的游戏。

![衬线字体示例（DejaVu Serif）](book/images/resources/serif_font.png)

衬线字体在纸上更好看，在屏幕上读起来可能就有点吃力。一个著名的衬线字体是 Times New Roman。

相反的一侧是**无衬线字体**，这类小笔画是不存在的。无衬线字体在屏幕上似乎更好读、看起来更简洁，但一旦涉及大段正文，在纸上就没有那么好看。

![无衬线字体示例（DejaVu Sans）](book/images/resources/sans_serif_font.png)

一个著名的无衬线字体是 Arial。

### 比例字体与等宽字体

今天用到的绝大多数字体都是**比例字体**，每个字母占的空间与它自己的宽度成比例。比例字体的例子有 Times New Roman 和 Arial。

![比例字体示例（DejaVu Serif）](book/images/resources/proportional_font.png)

注意某些字母对之间的宽度差异，比如「i」和「o」，或者「a」和「l」。

比例字体适合没有任何特别约束的一般文本。

相反的一侧是**等宽字体**，也叫**固定宽度**字体。在这些字族里，每个字母都占同样多预先定好的宽度。

![等宽字体示例（Inconsolata）](book/images/resources/monospace_font.png)

同样，注意所有字母占的水平空间都是一样的。

等宽字体用在计算机文本、写代码和 ASCII 艺术上。等宽字体的例子有 Courier New 和 Inconsolata。

## 用贴图做文字

如果你想做出显示在屏幕上的文字，一个思路是创建一张精灵表，里面包含所有你想用的字符，然后在运行时把它切开，（既然知道每个字母都在网格里）按位置索引每个字母，把文字写出来。

先设想最简单的情况：我们只需要用大写字母，而我们的精灵表是 1 行 26 列：

![用贴图渲染文字的简单精灵表](book/images/resources/texture_text.webp)

看起来是不是特别像一个数组？我们只需要知道每块瓦片有多大（最简单的做法是让它们都一样大）、它们在数组里的索引，再把它们和字母对应起来，就能做出文字了！

![为渲染而给精灵表建索引](book/images/resources/texture_text_index.svg)

所以，如果要写「HELLO」这个词，我们需要索引 7、4、11（两次）和 14 的字母。如果瓦片是 32 x 32 像素，我们就需要一块 32 像素高、160 像素宽的表面。

从贴图做出文字的代码大致如下：

```javascript
let TILE_WIDTH = 32;
let TILE_HEIGHT = 32;
SPRITESHEET = engine.load_spritesheet("resources/font.png");

function get_cell_from_letter(letter){
    /*
     * Here we will use a bit of ASCII magic, each letter
     * has a "number attached to it", related to its position
     * in the ASCII table. A starts at position 65 and each letter
     * follows, until Z at position 90.
     * This means we can "convert" each letter to its ASCII index,
     * subtract 65 and have our "array index"
     */
    let ascii_index = letter.charCodeAt(0);
    let array_index = ascii_index - 65;
    return array_index;
}

function make_text(string to_write){
    // First, we create the surface to write the text onto
    let surface_width = TILE_WIDTH * to_write.length;
    let final_text = new Surface(surface_width, TILE_HEIGHT);
    // This will keep track of the left side of the first free "cell"
    let current_pixel = 0;
    // Now we iterate each letter of the word we want to render
    for (let i=0; i < to_write.length; i++){
        letter = to_write.charAt(i);
        // First, we need to find which cell corresponds to the letter
        let letter_cell = get_cell_from_letter(letter);
        // After that, we need to get the subsurface, which contains only the letter
        // It will start at letter_cell * TILE_WIDTH
        graphical_letter = SPRITESHEET.get_subsurface(
            left = letter_cell * TILE_WIDTH,
            top = 0,
            width = TILE_WIDTH,
            height = TILE_HEIGHT
        );
        // Now that we have the subsurface, we can draw it on our final surface, to render the text
        final_text.draw(graphical_letter, {current_pixel, 0});
        // Now we prepare for the next loop, by increasing the current pixel by 32 (thus moving
        // our "cursor" right)
        current_pixel += TILE_WIDTH;
    }
    // After the loop exits, our text is ready to be used
    return final_text;
}
```

*代码清单：用贴图创建文字的简单算法*

这样你就从一张贴图里拿到了文字。这句双关（也许）并非有意。

| **渲染方式** | 基于精灵表 |
| --- | --- |
| **何时使用** | 当你需要非常复杂的形状和颜色（甚至同一个字母里有多种颜色）时。 |
| **优点** | 可定制。简单（等你写好渲染函数之后）。相比其他方法可能省一点空间（你只放入需要的字符）。编辑字体不需要额外程序（只需要你惯用的精灵表编辑器）。 |
| **缺点** | 缩放和改尺寸可能出问题：放大会显得糊（如果启用了过滤）或者出现像素颗粒（如果不启用过滤），缩小可能导致形状和细节的丢失。 |

## 用字体做文字

做出文字的另一种方式是使用字体：有几种格式可以用，比如 TTF 和 OTF。

这套办法的好处是，它通常都得到你所用引擎或库的良好支持。这意味着你不需要写字体渲染专用的代码，也就是不必写那些自己就可能带上 bug 的代码。

由于字体本身的构建方式，它也有一些限制：比如你只能用一种颜色。

| **渲染方式** | 基于字体 |
| --- | --- |
| **何时使用** | 当你希望字体在改变尺寸时不会丢失细节或清晰度时。 |
| **优点** | 渲染函数通常是引擎或库的一部分。字体对改变尺寸的抗性很好，因为它们通常基于矢量图形。 |
| **缺点** | 编辑字体需要专门的程序。一次只能用一种颜色。可定制性有限。 |

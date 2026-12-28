# 计算机并不精确

人与计算机之间有很多差异，其中一个会在这趟旅程里一直缠着我们：人用「十进制」（base 10）做计算，计算机用「二进制」（base 2）做计算。

这就要求计算机用不同的方式表示数，通常是「指数加尾数」的表示法（IEEE 754）。另外，计算机的资源是有限的，因此它没有「无穷」这个概念（相应地也没有「无穷小」这个概念）。

假设有一台精度固定（而且被压低）的计算机，我们运行下面这段 C++ 程序（可以一字不改地抄下来）：

```cpp
#include <iostream>
#include <iomanip>

int main ()
{
    // This will reduce and fix the computer's precision for this execution
    std::cout << std::setprecision(20);

    float d1(1.0);
    std::cout << "This should be 1.0: " << d1 << std::endl;

    float d2(0.1);
    std::cout << "This should be 0.1: " << d2 << std::endl;

    float d3(0.1*0.1);
    std::cout << "This should be 0.01:" << d3 << std::endl;

    bool x (0.1 + 0.1 + 0.1 == 0.3);
    std::cout << "This should be true (1): " << x << std::endl;

    return 0;
  }
```

*代码清单：一个简单的浮点精度测试*

我们把它保存为 "precision_test.cpp"，用下面这条命令行编译（在 Linux 上）：

```bash
g++ -Wall -Wextra -Werror -O0 precision_test.cpp -o precision_test.bin
```

这个程序会临时把数的表示精度压低，然后试着输出 $1$、$0.1$ 和 $0.1^2=0.01$ 的值，来看看结果：

![简单的浮点精度测试的结果](book/images/computer_science/precision_1.png)

> **图像说明**
> 
> 图中显示精度测试的结果如下：
> 
> - This should be 1.0: 1
> - This should be 0.1: 0.10000000149011611938
> - This should be 0.01: 0.0099999997764825820923
> - This should be true (1): 0

数字 $1$ 一切正常，可是……$0.1$ 是怎么回事？那一堆垃圾是什么？$0.01$ 更糟！这差得也太远了！为什么 $0.1 + 0.1 + 0.1$ 算出来不是 $0.3$！**这还叫数学吗？**

我们刚刚碰上了计算机（众多）局限中的一个：有些数，计算机不「近似」就没法表示。为了绕过这些问题，有编译器和库可用，但我们得事先有准备，免得撞上意外。

再强调一次：这不是某一个编程语言的毛病。可以看到 C++ 受影响，但 Python 也有同样的问题：

![Python 2 在精度上与 C++ 有同样的问题](book/images/computer_science/precision_2.png)

> **图像说明**
> 
> Python 2.7.18 的 REPL 显示表达式 `0.1+0.1+0.1==0.3` 为 False，原因在于浮点数在二进制里的表示方式。

![说到精度，Python 3 也没好到哪儿去](book/images/computer_science/precision_3.png)

> **图像说明**
> 
> Python 3.9.5 的 REPL 显示表达式 `0.1+0.1+0.1==0.3` 仍为 False，原因在于浮点数在二进制里的表示方式。

这总体上是计算机的问题：日常使用也许不算大麻烦，但如果计算里一味追求过高的精度，它就会反咬你一口。

### 灾难性抵消

> **技巧**
> 
> 灾难性抵消是处理极小数时可能撞上的众多陷阱之一。它在游戏开发的世界里并不常发生，这一节主要是科普性质的，随便翻翻即可。

「灾难性抵消」这个名字听起来就那么危险，这现象看着也确实危险，但它只在我们不知道它是什么的时候才危险。

灾难性抵消（有时叫「抵消误差」）会在两个数值上彼此接近的（通常很大的）数相减时发生。

**警告：** 从这儿开始，本节会用上一些技术性的说法。我会尽量讲得简单易懂。

设想一台计算机：它的内存最多只能处理 8 位小数，而它的 *[A.L.U.](#/book/p99-glossary)*（负责「做数学」的部件）最多能处理 16 位小数。

现在取两个数：

$$x=0.5654328749846\ y=0.5654328510104$$

把这些数搬进内存的时候，计算机会为了适应内存限制而对它们做近似。我们用对每个数施加一个函数 $fl()$ 来表示这件事，它可以读作「这个数的浮点表示」。于是就得到：

$$fl(x)=0.56543287\ fl(y)=0.56543285$$

这通常叫「赋值误差」：在把数字赋给变量的过程中，这个数丢掉了部分信息。

我们试着算算这些近似偏了多少（算一下百分比「相对误差」），好看看把数字装进这台「假计算机」到底丢掉了什么：

$$\delta_x = \frac{| x - fl(x) |}{x} = ~ 0.00000088\%$$
$$\delta_y = \frac{| y - fl(y) |}{y} = ~ 0.00000017\%$$

可以看出，我们的近似值与要计算的数**非常接近**。现在来算 $x-y$，手算的话会得到：

$$x - y = 0.239772 \times 10^{-7}$$

这数字真够小的。再算 $fl(x) - fl(y)$，记住 A.L.U. 会把结果补足到 16 位小数：

$$fl(x) - fl(y) = 0.5654328700000000 - 0.5654328500000000 = 0.0000000200000000 = 0.2 \times 10^{-7}$$

看起来还不坏，除非去看「相对误差」：

$$\delta = \frac{| 0.239772 \times 10^{-7} - 0.2 \times 10^{-7} |}{0.239772 \times 10^{-7}} = 16.6\%$$

我们和总结果差了 16%，这其实非常糟。

发生了什么？仔细看：这两个数非常接近，甚至有 7 位小数是相同的。而我们的计算机只能记住 8 位，第 9 到第 13 位小数看着无足轻重，却在相减之后突然成了结果的一大部分——可它们早就丢了。

## 随机数并不真的随机

计算机是确定性的机器：给同一套指令和同一组输入，它**永远**给出同一个输出。有人会想到「随机数生成器」，没错，那些程序看起来是在往你的屏幕上吐随机数，但实际上并不是。

生成随机数时最重要的那个数叫*种子*，它是*生成器*用来产出随机数所依据的数。

看一个 C++ 的随机数生成器示例（可以把这段程序原样抄下来试）：

```cpp
#include<iostream>
int main(){
    // First of all we get the seed
    unsigned int seed;
    std::cout << "Type the seed: " ;
    std::cin >> seed;
    // Now we seed the randomizer
    srand(seed);
    // Small presentation
    std::cout << "This generator will now generate 10 random numbers" << std::endl;
    // Output 10 random numbers
    for (int i = 0; i < 10; ++i) {
        std::cout << rand() << std::endl;
    }
    // Finish the program
    return 0;
}
```

*代码清单：一个简单的随机数生成程序*

我们可以把这个程序保存为 `random_seed.cpp`，用下面的命令编译：

```bash
g++ -Wall -Wextra -Werror -O0 random_seed.cpp -o random_seed.bin
```

运行程序时，它会要求我们输入一个种子（我们这里是数字），之后它就会根据这个种子打印 10 个随机数。如果把这个程序跑两遍、用同一个种子，会发生什么？

![用同一个种子运行随机数生成器，输出的数字永远相同](book/images/computer_science/rng_seed.png)

> **图像说明**
> 
> 一个终端，显示 `./random_seed.bin` 程序运行两次的结果。两次输入的种子都是数字 `14`，两次程序生成的数字完全相同。

计算机生成的随机数从来不是真正随机的，所以更准确的名字是「伪随机数」。

### 如何为随机数生成器播种

从前面看到的内容可知，随机数生成器的种子是我们必须留心的事。

选一个静态的种子，会让游戏完全确定（只要在相同条件下游玩），就跟根本没用随机数一样。

有些游戏用内部计时器给随机数生成器播种，可以是游戏已经运行的时长、从关卡开始到现在过去的时间，或者类似的东西。这样能得到某种「受控的随机数生成器」，同时仍保留一点可复现性。

另一些选择会让游戏面临「操纵随机数生成器」的可能：例如玩家在特定时刻做特定动作，就能部分或完全控制随机数生成器。

给生成器播种非常容易的办法之一，是使用系统时间。下面是一个更高级的随机数生成器，用系统时间当种子：如果运行得足够慢（间隔不少于一秒），你会看到数字在变。

```cpp
#include<iostream>
#include<time.h>
int main(){
    // First of all we get the seed
    unsigned int seed = time(nullptr);
    // We print it for reference
    std::cout << "The current seed is:" << seed << std::endl;
    // Now we seed the randomizer
    srand(seed);
    // Small presentation
    std::cout << "This generator will now generate 10 random numbers" << std::endl;
    // Output 10 random numbers
    for (int i = 0; i < 10; ++i) {
        std::cout << rand() << std::endl;
    }
    // Finish the program
    return 0;
}
```

*代码清单：用系统时间当种子的随机数生成程序*

我们可以把这个程序保存为 `rand.cpp`，用下面的命令编译：

```bash
g++ -Wall -Wextra -Werror -O0 rand.cpp -o rand.bin
```

下面是这个程序相隔一秒运行两次的结果：

![用系统时间当随机数种子能保证一定的随机性](book/images/computer_science/rng_time.png)

> **图像说明**
> 
> 一个终端，显示 `./rand.bin` 程序运行两次的结果。程序自动从系统时间取种子（第一次种子是 `1667851777`，第二次是 `1667851778`），两次生成的数字序列完全不同。

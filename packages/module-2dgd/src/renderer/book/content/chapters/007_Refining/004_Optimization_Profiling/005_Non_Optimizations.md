# 伪优化

在这一小节里，我们来看看一些所谓的「优化」，它们其实对游戏性能毫无作用（或者说几乎毫无作用）。

## 「switch 比 if 更快」

有些人声称，用 switch 语句代替 if 语句一定能优化游戏。这话说过头了，我们可以用一个简单的测试来证明。

我们写两段 C++ 代码，如下：

```cpp
#include <iostream>
using namespace std;
int main(){
  for (int i = 0; i < 10000000; i++){
    int x = rand() % 5;
    if (x==1){
      cout << "One" << endl;
    }else if (x==2){
      cout << "Two" << endl;
    }else if(x==3){
      cout << "Three" << endl;
    }else if(x==4){
      cout << "Four" << endl;
    }else if(x==5){
      cout << "Five" << endl;
    }
  }
  return 0;
}
```

*代码清单：if 与 switch 对比 —— if 语句版本*

```cpp
#include <iostream>
using namespace std;
int main(){
  for (int i = 0; i < 10000000; i++){
    int x = rand() % 5;
    switch(x){
      case 1:
        cout << "One" << endl;
        break;
      case 2:
        cout << "Two" << endl;
        break;
      case 3:
        cout << "Three" << endl;
        break;
      case 4:
        cout << "Four" << endl;
        break;
      case 5:
        cout << "Five" << endl;
        break;
    }
  }
  return 0;
}
```

*代码清单：if 与 switch 对比 —— switch 语句版本*

这两段代码都将在不做任何优化的情况下，用 G++ 编译，命令如下：

```sh
g++ -Wall -Wextra -Werror -O0 filename.cpp -o filename.bin
```

其中「filename」替换成源码的名字，然后用 Linux 的 time 命令分别执行每个文件，如下：

```sh
time ./filename.bin
```

下面可以看到两段代码的结果：

![if 代码所花的时间](book/images/profiling_optimization/if_time.png)

![switch 代码所花的时间](book/images/profiling_optimization/switch_time.png)

可以看到，在一千万次迭代上，差别只有大约 0.25 秒。如果你把一个等价的 if 语句换成 switch 语句，那么在 60fps 下，每玩 46 小时你能省下四分之一秒。

正确的选择就是简简单单地挑那个能让你代码最可读的结构：代码越可读，就越容易理解；越容易理解，里面藏着 bug（或者某种性能黑洞）的概率就越低。

## 盲目套用优化

做优化时，很少有比不考虑自己应用的上下文、盲目套用优化更糟的事了。

在内存有限（但 CPU 算力充足）的环境里使用资源池，可能变成一场灾难：这种情况下，实例化和销毁对象更好。

有时候动画器会比 LERP／补间更快，尤其是当你需要补间一个带着多个子节点的对象时：补间会为新位置和新尺寸产生大量受 CPU 限制的计算，让整件事慢下来、变得一顿一顿的。

你唯一能做的就是先想、再试：本书可以给你一些建议，但不该有人全盘照收。记住你的游戏运行在什么上下文里，并且**不要把所有平台都当成同一个东西**：WebGL 和主机平台不同，主机平台又和移动平台不同。

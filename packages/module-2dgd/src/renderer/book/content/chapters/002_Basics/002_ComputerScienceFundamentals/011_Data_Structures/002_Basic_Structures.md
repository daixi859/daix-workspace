# 基本数据结构

在深入那些更复杂、更可定制的结构之前，我们该先熟悉一下几乎每种编程语言都以某种方式提供的基本数据结构。

这些就是我们的地基，更高级的结构要建在它们之上。

## 静态分配的数组

静态分配的数组是一种相当于「一组同类型变量」的数据结构，这组变量由同一个变量名引用。

![一个四元素整数数组的例子](book/images/computer_science/static_array.svg)

在更底层，程序会分配一定量的内存，分多少取决于数组里元素的类型（int、字符串、类……）以及这个数组最多要装多少个元素。你可以把它想成一段机器码，它分配出若干在内存里相邻的「格子」，专供你的数组使用。

因为程序需要分配内存，而分配多少又取决于数组里装了多少个元素，所以这个数量必须在写代码时就定下来，改变大小实际上是不可能的（[高级数据结构](#/book/p2-computersciencefundamentals-data-structures-advanced-structures)一节里会有解决办法）。

凭「相邻格子」这种结构，数组在遍历和直接索引上很高效（所以你能快速翻遍所有元素，或者知道位置时快速找到某个元素），但在搜索内容上就没那么高效了（同样，[高级数据结构](#/book/p2-computersciencefundamentals-data-structures-advanced-structures)一节里会有解决办法）。

## 结构体

结构体是由其他更简单的数据类型组合而成的复合数据类型。

有时结构体会和类混为一谈，但区别通常在于：结构体的目的是存数据，而类可以有函数（称为「方法」）来操作自身或自身所含的数据（通常称为「字段」）。

结构体可以用来把一堆彼此相关的变量归在一起，而不必为此造一个类。

「结构体」主要是 C/C++ 的说法，其他语言里最相似的类型是：

- Python 里的字典；
- Lua 里的表（它也是 Lua 唯一可用的复杂数据类型）；
- JavaScript 里的对象；

## 枚举

枚举（或称「枚举类型」）是这样一种变量类型：它只能取一组有限的取值，这些取值由程序员在写代码时决定。

例如我们可以有一个 `VehicleFuel` 枚举，它只能取下面这些值：

- 汽油
- 柴油
- 液化石油气

枚举通常当常量用，让代码更好读，而程序员并不太关心这些类型在内存里怎么表示（它们可能只是数字，也可能是更复杂的东西）。

看一个枚举最常见的用法：去掉魔法数字：

```javascript
if (car.fuel_type === 1) {
    // Gasoline
    gasolinepump.use();
} else if (car.fuel_type === 2) {
    // Diesel
    dieselpump.use();
} else if (car.fuel_type === 3) {
    // LPG
    lpgpump.use();
}
```

*代码清单：一个带有魔法数字的代码块*

如果那些注释不在，代码会难懂得多，而且每次要处理「燃料类型」，我们都得记住哪个「魔法数字」对应哪种燃料。

现在看看用枚举写的同一段代码。

```javascript
// As of now, Javascript doesn't have native enums, so we use Object freezing to simulate it
const FUEL_TYPES = Object.freeze({
    GASOLINE: 1,
    DIESEL: 2,
    LPG: 3,
});

if (car.fuel_type === FUEL_TYPES.GASOLINE) {
    gasolinepump.use();
} else if (car.fuel_type === FUEL_TYPES.DIESEL) {
    dieselpump.use();
} else if (car.fuel_type === FUEL_TYPES.LPG) {
    lpgpump.use();
}
```

*代码清单：一个用枚举提升可读性的代码块*

稍微长一点，但好读多了，对吧？注意这里不用注释去解释代码——代码自己就说明白了。

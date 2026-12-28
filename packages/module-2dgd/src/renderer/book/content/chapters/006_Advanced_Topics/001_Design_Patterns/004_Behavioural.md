# 行为型设计模式

行为型模式是设计模式中的一类，处理的是对象之间的通信。做法是先找出这类对象之间常见的通信方式，再把它抽象出来。

## 命令模式（Command Pattern）

在软件开发中，有时需要把函数抽象成一种可以被赋值、也可以当作对象来处理的东西。

现在很多编程语言都把函数当作「一等公民」，允许像对待对象一样对待函数：把函数赋给变量、调用函数、lambda、内联函数、函数对象、函数指针……

命令模式把一个函数（或任何可执行的代码行）抽象成自己的对象，可以当作对象来处理，从而能把一个请求打包进它自己的对象里，留待以后使用。

这个模式在编写 GUI、给游戏加上可撤销的操作、编写宏、实现回放等许多场景里都有用。

![命令模式的 UML 图](book/images/design_patterns/command.svg)

```javascript
class Command{
    // This is the abstract class that will be used as interface
    constructor(){
        // In javascript there are no real facilities for abstract classes
        // So we need to play around
        if (new.target == Handler){
            // The new.target changes in derivative classes
            throw new TypeError("Cannot construct abstract objects")
        }
    }

    execute(){};
}

class JumpCommand extends Command{
    // This will implement the execute method
    execute(){
        jump();
    }

    jump(){
        // DO STUFF
    }
}
```

*代码清单：命令模式的示例代码*

| 项目 | 说明 |
| --- | --- |
| **模式名称** | 命令模式（Command） |
| **适用场景** | 所有想避免让调用者与单个请求耦合的情境，以及想配置调用者在运行时执行某个请求的情境。 |
| **优点** | 支持封装，耦合更少，运行时更灵活、更可定制。 |
| **缺点** | 延迟绑定，对象本身会带来一些开销。 |

*表：命令模式的汇总表*

## 观察者模式（Observer Pattern）

观察者模式用来实现自定义的事件处理系统：一个对象自动对另一个对象产生的事件做出反应。

观察者模式里有两个主要对象：

- **主体（Subject）**：有时也叫「被观察对象」
- **观察者（Observer）**：有时也叫「依赖对象」

主体是「事件流」的创造者，事件流由各个观察者对象消费。

主体在自己的结构里维护一份观察者清单，发生变化时通知清单里的对象；同时提供注册（添加）新观察者与注销（移除）已有观察者的方法。观察者则实现一个由主体调用的方法，好让自己能被通知到这次变化。

下面是观察者模式的 UML 图：

![观察者模式的 UML 图](book/images/design_patterns/observer.svg)

图里能看到 Observer 抽象类（也可以写成接口）、一个具体的主体，以及两个实现了 Observer 所要求内容的具体观察者。

下面是一份观察者模式的实现：

```javascript
class Subject{
    /* This is the observed class that contains the list of observers and
     * the notifyObservers method */

    constructor(){
        this.observers = [];
    }

    register_observer(observer){
        observers.push(observer);
    }

    notifyObservers(){
        for (const observer in this.observers){
            observer.update();
        }
    }
}

class Observer{
    /* This is the class that contains the update method, used to force
     * an update in the observer */

    update(){
        console.log("I have been updated!");
    }
}

let subject = new Subject();
let observer = new Observer();
subject.register_observer(observer);
subject.notifyObservers();
```

*代码清单：观察者模式的代码*

需要的话，只要在调用每个 `update()` 方法时带上必要的参数，就能在主体与观察者之间传递信息。

| 项目 | 说明 |
| --- | --- |
| **模式名称** | 观察者模式（Observer） |
| **适用场景** | 事件处理系统，让对象对别的对象的操作做出反应 |
| **优点** | 解耦，更灵活；对很少发生的条件，比用 `if` 语句判断更高效。 |
| **缺点** | 配置起来可能略麻烦，会让架构更复杂；如果注销做得不到位，可能造成严重的内存泄漏（即使在有垃圾回收的语言里也一样）。 |

*表：观察者模式的汇总表*

## 策略模式（Strategy Pattern）

有些情况下，需要从一族算法里挑出单独一个来用，而这个选择必须发生在运行时。

面对这种情况，*策略模式*（也叫「政策模式」）让代码在运行时收到「该执行哪个算法」的指令。于是算法可以独立于使用它的客户端而变化。

![策略模式的 UML 图](book/images/design_patterns/strategy.svg)

```javascript
class Strategy{
    // This class defines the strategy interface the client will refer to

    constructor(){
        // In javascript there are no real facilities for abstract classes
        // So we need to play around
        if (new.target == Handler){
            // The new.target changes in derivative classes
            throw new TypeError("Cannot construct abstract objects")
        }
    }

    algorithm(){
        // This algorithm will be implemented by the subclasses
    }
}

class ConcreteStrategy1 extends Strategy{
    algorithm(){
        // Real implementation of the algorithm
        // DO STUFF
    }
}

class ConcreteStrategy2 extends Strategy{
    algorithm(){
        // Real implementation of the algorithm
        // DO STUFF SLIGHTLY DIFFERENTLY
    }
}

// Example Usage
function main(){
    let to_execute = null;
    if (condition){
        to_execute = new ConcreteStrategy1();
    }else{
        to_execute = new ConcreteStrategy2();
    }
    to_execute.algorithm();  // This will execute 1 or 2 depending on "condition"
}
```

*代码清单：策略模式的代码*

| 项目 | 说明 |
| --- | --- |
| **模式名称** | 策略模式（Strategy） |
| **适用场景** | 每次需要在运行时决定该执行哪个算法时。 |
| **优点** | 解耦，更灵活。 |
| **缺点** | 可能造成大量相似的具体策略；函数上的延迟绑定与模式的面向对象性质都会带来一些开销。 |

*表：策略模式的汇总表*

## 职责链模式（Chain of Responsibility）

有时要处理的条件分支本身就与运行时条件相关。*职责链模式*就是为这种情况准备的：它本质上是一个 `if ... else if ... else` 语句的面向对象版本。

![职责链模式的 UML 图](book/images/design_patterns/chain_of_responsibility.svg)

从图中可以看到，发送者并不直接连到接收者，而是连到一个 `Handler` 接口，从而让两者彼此独立。

就像公司里的责任链在任务处理不了时会把任务转给「上级」一样，职责链模式里每个接收者都会审查请求：能处理就处理，处理不了就转给链上的下一个接收者。

```javascript
class Handler{
    // This is the handler abstract/class interface that the sender connects to
    constructor(){
        // In javascript there are no real facilities for abstract classes
        // So we need to play around
        if (new.target == Handler){
            // The new.target changes in derivative classes
            throw new TypeError("Cannot construct abstract objects")
        }
        this.next = null;  // The next handler in the chain
    }

    handle_request(){
        if (condition){
            // In case I can handle this request
            return this.real_handler();
        }

        if (this.next != null){
            return next.handle_request();
        }
    }

    real_handler(){
        // This function gets implemented in the concrete classes
    }

    add_handler(new_handler){
        this.next = new_handler;
        return this.next;  // Allows for chaining .add_handler().add_handler()...
    }
}
```

*代码清单：职责链模式的代码*

| 项目 | 说明 |
| --- | --- |
| **模式名称** | 职责链模式（Chain of Responsibility） |
| **适用场景** | 需要实现随运行时变化的灵活 `if...else if...else` 语句时。需要把发送者与接收者解耦时。 |
| **优点** | 解耦，更灵活。 |
| **缺点** | 对象与延迟绑定会带来一些开销；可能造成大量相似的处理器／接收者。 |

*表：职责链模式的汇总表*

## 访问者模式（Visitor）

*（本节内容仍在完善中。）*

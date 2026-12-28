# 结构型设计模式

结构型模式是设计模式中的一个类别，处理实体之间的关系，目标是简化这些关系的实现。

## 享元

有时可能需要跟踪大量彼此非常相似的对象。

想象很多树精灵，它们贴图和尺寸都一样，只是位置不同：把所有精灵对象都留在内存里、每个对象各自持有一份贴图和尺寸的副本，会非常吃资源。这也很吃性能，因为所有这些贴图都得被送到 GPU。

这就是享元模式登场的地方：我们尽量把对象所谓的「内在状态」在持有所谓「外在状态」的对象之间共享。

![享元模式的 UML 图](book/images/design_patterns/flyweight.svg)

下面是享元模式的一个示例代码。

```javascript
class Common{
    // Contains the common data for a 3D Object to be replicated
    constructor(){
        this.mesh = new Mesh();
        this.texture = new Texture();
    }
}

class FlyWeight{
    // Contains only the necessary data to create an instance of the item
    constructor(common_ptr){
        this.common_pointer = common_ptr;
        this.position = new Vector2();
        this.scale_factor = 1;
    }
}
```

*代码清单：享元模式的代码*

> **趣闻**
> 
> 这只是猜测，但 SFML 的图形系统可能就用了享元模式：你需要先把图像加载到一个「Texture」里（它负责所有底层的活），然后才能实例化一个更高级的「Image」类。许多图像可以引用同一个贴图（它可能是一张精灵表）。

| **模式名称** | 享元 |
| --- | --- |
| **何时使用** | 当你需要高效支持大量相似对象时，当你需要避免创建大量对象时。 |
| **优点** | 涉及大量相似对象时节省内存；避免创建许多对象带来的一部分开销。 |
| **缺点** | 内在状态必须「与上下文无关」，因此不能改变（否则所有引用该状态的享元都会跟着变）。由于共享内存，享元的实例化在多线程环境下需要格外小心。 |

*表：享元模式的汇总表*

## 组件/组合模式

在构建任何游戏实体时，我们会发现游戏实体本身的复杂度简直是爆炸式增长：一个单体类可能包含一大堆本该彼此分离的不同操作，比如：

- 输入处理
- 图形与动画
- 声音
- 物理
- ……

到这一步，我们的软件工程直觉开始报警了：这里有危险。

在更大的项目里，更好的替代方案是把单体类拆开，创建不同的组件，让它们以后能被复用。这就是组件模式。

![组件设计模式的图](book/images/design_patterns/class_component.svg)

客户端连接着一组拥有相同接口的组件（在上一个例子里是 `update()` 方法），于是每个游戏实体都可以成为一个「组件容器」，由其中的组件定义它的行为。

例如，我们的游戏实体不必包含上面列出的所有功能，而是可以拥有下面这些组件：

- 输入组件
- 图形组件
- 声音组件
- 物理组件

这些组件可以被复用、被扩展，带来更多灵活性，也更贴合 DRY 原则。

下面看一个组件设计模式的实现示例：

```javascript
class Component{
    // Defines the abstract class/interface for the component pattern
    constructor(){
        // In javascript there are no real facilities for abstract classes
        // So we need to play around
        if (new.target == Handler){
            // The new.target changes in derivative classes
            throw new TypeError("Cannot construct abstract objects")
        }
    }

    update(){
        // Do nothing, this is an abstract class
    }
}

class ConcreteComponent1 extends Component{
    // Defines the concrete component number 1
    update(){
        // Do Stuff
    }
}

class ConcreteComponent2 extends Component{
    // Defines the concrete component number 2

    // The component can contain a list of other components that get updated
    constructor(){
        super();
        this.list = [component1, component2, ..., component9];
    }

    update(){
        for (const component in this.list){
            component.update();
        }

        // Do Other Stuff
    }
}

class Client{
    constructor(){
        this.first_component = new ConcreteComponent1();
        this.second_component = new ConcreteComponent2();
    }

    update(){
        // This is the Client's update function
        this.first_component.update();
        this.second_component.update();
    }
}
```

*代码清单：组件模式的一个实现示例*

> **提示**
> 
> 你也可以把组件理解成「能力」：对象可以是「可移动的」，于是它有输入或物理组件；也可以是「可绘制的」，于是它有图形组件，等等……

| **模式名称** | 组件/组合 |
| --- | --- |
| **何时使用** | 当你需要处理一种「部分—整体」的层级结构，其中每个组件都需要被同等对待时。 |
| **优点** | 解耦，增加了灵活性。 |
| **缺点** | 在更大的系统里，管理可能变得非常复杂。 |

*表：组件/组合设计模式的汇总表*

## 装饰器

有些情况下，我们需要在运行时动态地给一个类添加或移除行为。装饰器模式为「子类化」提供了一种灵活的替代方案，正好满足这个需求。

![装饰器模式的图](book/images/design_patterns/class_decorator.svg)

可以看到，装饰器大量使用抽象类和接口，而大多数编程语言都能毫无问题地实现它们。

| **模式名称** | 装饰器 |
| --- | --- |
| **何时使用** | 当你需要在运行时动态地给类增删功能时。非常适合用来应用[记忆化技术](#/book/p7-optimization-profiling-optimizing)。 |
| **优点** | 解耦，增加了灵活性。 |
| **缺点** | 一开始使用接口或抽象类会让人觉得有点吓人；还可能造成类的数量爆炸。 |

*表：装饰器设计模式的汇总表*

*（本节内容仍在完善中。）*

## 适配器

老实说，不是所有东西一上来就能和别的东西兼容。电源插头就是这样，那么在软件开发这样一个变化多端的世界里，凭什么不会呢？

有时我们需要一个适配器，而这个设计模式做的正是这件事：在两个不兼容的接口之间提供一层兼容层。

适配器设计模式有两种实现方式，但先来看汇总表。

| **模式名称** | 适配器 |
| --- | --- |
| **何时使用** | 当你需要在两个不兼容的接口之间提供一层兼容层，或者需要为一个类提供「另一种接口」时。 |
| **优点** | 解耦，增加了灵活性，兼容性更好，代码可复用。 |
| **缺点** | 需要大量适配器，可能意味着你的程序有更深层的结构问题。 |

*表：适配器设计模式的汇总表*

### 对象适配器

「对象适配器」是适配器在运行时把任务委托给被适配者的版本。为此，它把被适配者类的实例作为自己的类字段。

![对象适配器模式的图](book/images/design_patterns/class_object_adapter.svg)

*（本节内容仍在完善中。）*

### 类适配器

「类适配器」版本则在编译期继承被适配者类。由于适配器继承自被适配者类，被适配者的方法可以被直接调用，无需引用类字段。

![类适配器模式的图](book/images/design_patterns/class_class_adapter.svg)

*（本节内容仍在完善中。）*

## 外观

有时你会有一个非常复杂的库，接口非常复杂，跟它打交道极其麻烦。外观模式把这样的复杂性藏在一个用起来简单的接口后面，靠委托来工作。

这个模式要格外小心地使用，并且只在必要时使用，因为增加「间接层」会让代码更复杂、更难维护。

![外观模式的图](book/images/design_patterns/class_facade.svg)

| **模式名称** | 外观 |
| --- | --- |
| **何时使用** | 当你需要为一个复杂系统提供简单的接口，或者想减少对某个子系统的依赖时。 |
| **优点** | 解耦，可读性更好。 |
| **缺点** | 可能被过度使用；委托会带来一点额外开销；有时会在本该用适配器或装饰器的地方被误用。可能变成一个[单点故障](#/book/p99-glossary)。 |

*表：外观模式的汇总表*

下面是一个可能的外观模式示例：

```javascript
class FirstService{
    // Implementation here...
}

class SecondService{
    // Implementation here...
}

class Facade{
    /*
     * This class hides the complexities of using
     * FirstService and SecondService from the user
     * by "wrapping" them in a comfortable startAll
     * function
     */

    constructor(){
        this.service1 = new FirstService();
        this.service2 = new FirstService();
    }

    startAll(){
        /*
         * The facade starts all the services and does
         * some status checking, this is hidden from the
         * user.
         * Returns true if all services started successfully
         * false otherwise
         */
        let firstServiceStarted = this.service1.start();
        if (!firstServiceStarted){
            return false;
        }
        let secondServiceStarted = this.service2.start();
        if (!secondServiceStarted){
            return false;
        }
        // Here everything started successfully
        return true;
    }
}
```

*代码清单：外观模式的一个实现示例*

## 代理

有时对某个对象的访问会有问题，或者根本无法直接访问，例如：

- 对象只能远程访问；
- 对象需要某种形式的访问控制；
- 对象太重或太复杂，无法一直留在内存里。

这些情况下，代理模式可能就是解决你问题的答案：在最一般的形式里，代理是另一个对象的接口。这个接口上可以附带额外的操作（例如访问控制），也可以代表一个「虚拟对象」，真正的对象在别的地方。

这在实现多人系统时非常有用：一个设计良好的系统不会在乎控制角色的输入来自键盘、手柄、另一台电脑（多人游戏时）还是一个文件（比如录制回放时）。代理模式能让所有这些都有相同的接口，「用户对象」（也就是使用代理的那个对象）则不用去操心「代理的另一侧」是什么。

![代理模式的图](book/images/design_patterns/class_proxy.svg)

```javascript
class User{
    // This class represents a user, with their permissions
    // ...
    can_do_thing(){
        // Changes according to user permissions
        // ...
    }
}

class Request{
    // This class represents a web request
    constructor(user){
        this.user = user;
    }
}

class WebPage{
    /*
     * Represents a call to a web page
     */
    // This function gets implemented in the concrete classes;
    get(request){
        throw "Cannot use get() from abstract class"
    }
}

class WebPageProxy extends WebPage{
    // Represents an authentication proxy for a web page
    get(request){
        // Get the requesting user
        requesting_user = request.user;
        if (requesting_user.can_do_thing()){
            return super.get(request);
        }else{
            return HttpResponse("This user cannot access this page");
        }
    }
}

let user = User();
// The following line is valid due to polimorphism
let page = WebPageProxy();
// If the user has permission the page will come through.
page.get(Request(user));
```

*代码清单：代理模式的一个实现示例*

代理模式在延迟加载时也非常有用：代理对象会一直假装自己是原对象，直到真正需要这个对象时才动手（于是把实例化的重量挪到了对象的「首次使用」上），之后它就把每条命令都「透传」过去。

| **模式名称** | 代理 |
| --- | --- |
| **何时使用** | 当你需要代表一个远程对象、一个内存放不下的复杂／重量级对象，或者需要控制对某个对象的访问时。适用于延迟加载、回放或远程游玩。 |
| **优点** | 解耦。 |
| **缺点** | 用于延迟加载时，「透传」函数调用会把函数指针压入栈，可能拖慢性能。 |

# 「可替换」的音效

回到走路这个例子：想增加手上可用的音效种类，一个办法是维护一张「可替换音效」的清单：这些音效仍然属于我们正在考虑的那一类，但彼此差别很大。

比如我们可以为不同的地面准备不同的走路声，这样走在草地上和走在石板路上会不一样。这种情况下，把音效做成可配置的会很有用，还能让声音管理器有机会检查我们正走在哪种地面上。

下面这个文件给出了「可替换音效」配置的一个例子，它是用 YAML 写的：

```yaml
footsteps:
  grass:
    - grasswalk1.wav
    - grasswalk2.wav
  stone:
    - stonewalk1.wav
    - stonewalk2.wav
  metal:
    - metalstep1.wav
    - metalstep2.wav
```

*代码清单：可替换音效的一个例子*

把元素写进配置文件，而不是硬编码，能带来方便的扩展性和模组化，大家都爱这一点（参见 [把实体设计成数据](#/book/p2-computersciencefundamentals-oop)）。

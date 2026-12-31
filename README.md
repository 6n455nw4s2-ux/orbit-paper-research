# orbit-paper-research

ORBIT is a small offline research tool for replaying a limit order against ordered bid/ask quotes.

这是独立的逐笔模拟研究示例。它只读取调用方提供的报价，使用虚构数据演示，不连接账户或交易接口。

## 运行

使用 Node.js 18 或更新版本，无需安装依赖。

```sh
node test.mjs
```

预期输出为 `24 checks passed`。

## 示例

将下面的代码保存为同目录的 `example.mjs`，运行 `node example.mjs`。

```js
import { plan, replay } from "./orbit.mjs";

const levels = plan({
  side: "long", entry: 100, stop: 95, target: 108, start: 10, until: 20
});
const result = replay(levels, [
  { id: 1, time: 10, bid: 100, ask: 101 },
  { id: 2, time: 11, bid: 98, ask: 99 },
  { id: 3, time: 11, bid: 108, ask: 109 }
]);
console.log(result);
```

第一笔卖价为 101，多单仍等待。第二笔卖价降至 99，穿过限价 100，按 99 成交。第三笔买价达到 108，按目标价退出，单单位毛收益为 9 个最小价格单位。

## 回放规则

- 价格使用正整数，单位为最小价格变动。时间使用同一单位的非负整数。报价按时间非递减排列，序号严格递增。
- 计划固定入场、止损和目标。展示层可以直接使用返回的 `levels`。不同周期分别调用回放，互不共享持仓。
- 入场有效期为 `[start, until)`。多单看卖价，空单看买价。触及或穿过限价时按可成交报价模拟成交。若入场前平仓侧已触及止损，计划作废。
- 已成交仓位不受挂单到期影响。止损按实际观察到的平仓侧报价，止盈按计划目标价。触发终态后停止读取后续数据。
- 回放只在报价到达时推进。缺少报价时不会推断期间是否触价。未建模深度、排队、部分成交、手续费、延迟或资金费。结果不能代表实盘表现。

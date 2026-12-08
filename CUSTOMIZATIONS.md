# 官方基线与定制清单

| 当前发布 | 值 |
| --- | --- |
| 官方基线 | [v2.5.30 · 562e027](https://github.com/TranHoaiHung/figma-ui-mcp/releases/tag/v2.5.30) |
| 定制发布 | [custom-v2.5.30.1](https://github.com/evolzzz/figma-ui-mcp/tree/custom-v2.5.30.1)，客户端、Bridge 与 Figma 插件报告版本 `2.5.30-evolzzz.1` |
| 上次基线到本次基线 | [官方新增与修复](https://github.com/TranHoaiHung/figma-ui-mcp/compare/f001ff8...562e027) |
| 本次官方基线到定制发布 | [仅查看 fork 的净差异](https://github.com/evolzzz/figma-ui-mcp/compare/562e027...custom-v2.5.30.1) |

## 行为与证据

| 行为 | 状态及实现选择 | 引入提交与回归入口 |
| --- | --- | --- |
| Bridge 端口与恢复 | 定制。保留已有监听者，健康的共享服务可暂时没有插件。原持有者退出后合并并发接管请求，写操作不会因接管自动重放，HTTP 代理保留显式 sessionId | 39ff121 · test-bridge-lifecycle |
| 关闭与网络边界 | 上游部分覆盖。上游提供回环默认值、操作白名单及超时索引清理。定制在退出时同时拒绝所有待处理操作、释放长轮询和会话 | 39ff121 · test-bridge-lifecycle |
| 插件轮询 | 定制。每次重连废弃老循环，8 秒长轮询统一使用 12 秒请求期限，切回前台保留健康请求。已领取命令回传至来源 Bridge | 39ff121 · test-polling |
| 布局与几何写入 | 定制。组件、实例按节点能力设置自动布局；独立修改文本尺寸、定位、约束、描边粗细或描述。上游提供嵌套子项 STRETCH 修复 | 39ff121 · test-authoring |
| 原型交互与滚动 | 上游部分覆盖。上游已有交互与滚动操作；定制保留原生反应数据、校验完整请求，将 BOTH 转为 HORIZONTAL_AND_VERTICAL，保留上游 scrollBehavior 和返回信息 | 39ff121、e9a766f · test-authoring、test-write-failures |
| 提示日志 | 基础修复已由上游接替。定制另校验控制消息、请求归属及回传次数，保留上游的错误日志级别 | e9a766f · test-polling |
| 组件属性 | 定制。变体从 COMPONENT_SET 解析定义，同名时须给出完整属性 ID。删除 VARIANT 时指出具体属性及 API 支持类型 | e9a766f、a6e18ea · test-write-failures |
| 文本与 Token | 上游部分覆盖。沿用上游字体读取与分段，写入前加载所需字体，纯内容修改保留混合字体。设计树继续返回布尔 mixedStyles、混合字号标记和分段 text，另在 mixedFields 提供逐属性标记，按分段收集字体 Token | e9a766f · test-write-failures、test-text-props、test-read-parity |
| 实例编辑 | 定制。创建前校验父节点，保护实例后代的相对位置；新实例的覆盖失败时仅清理该实例 | e9a766f · test-write-failures |
| 虚线、流程起点、圆角平滑、读取性能与模块拆分 | 上游提供。虚线可从节点详情、CSS 和设计树读回；沿用上游细分模块和构建清单 | [官方更新记录](https://github.com/TranHoaiHung/figma-ui-mcp/blob/v2.5.30/CHANGELOG.md) · test-dash-pattern |
| 发布 | 定制。包版本含 fork 后缀，插件构建使用包版本标识。官方 npm / MCP Registry 发布工作流限定官方仓库 | custom-v2.5.30.1 · CLI、MCP 初始化及插件 status |

表中的测试均位于 scripts/，文件名后缀为 .mjs。三个原始定制提交见[首次分叉后的历史](https://github.com/evolzzz/figma-ui-mcp/compare/f001ff8...a6e18ea)。本机 launchd 托管、固定安装目录和 CC Switch 入口属于部署配置，独立于上表的源码功能。

## 分支与升级

- fork 的默认分支 `main` 发布定制版。官方仓库使用 Git remote `upstream`，fork 使用 `origin`。fork 上的分支 `upstream/main` 是官方默认分支的纯镜像，只快进。
- 日常改动从定制 main 开 `custom/<主题>`，一并提交行为、回归和本表条目。升级开 `sync/<官方版本>`，合并已核对的官方标签并保留双亲。上游已接替的行为登记采用版本，仍有差异的行为保留测试。
- 升级前用 `git fetch upstream --tags` 核对标签与官方 HEAD。镜像使用完整 ref 推送，例如 `git push origin refs/remotes/upstream/main:refs/heads/upstream/main`。官方 HEAD 与采用标签可以不同，发布比较始终使用本页固定基线。
- 运行所有上游测试脚本及 `npm run test:regressions`，从源码构建 plugin/code.js 和 plugin.zip，核对包内文件。合并后打 `custom-v<官方版本>.<定制序号>` 标签，更新本页两条固定比较链接，推送并核验远端 SHA。部署记录保存标签、准确提交和产物 SHA-256。

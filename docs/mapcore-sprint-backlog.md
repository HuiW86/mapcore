# MapCore AI 开发 Sprint Backlog（按周排期，任务到模块/人天级）

## 1. 计划定位

- 目标：将通用地图组件研发流程升级为 AI-first（人机协同优先）模式。
- 业务范围：无人机管控 + 移动装备管控，2D/2.5D 主链路，3D 预留扩展。
- 周期：10 周（2026-02-23 至 2026-05-01）。
- 估算单位：`1 人天 = 1 人完整工作日`。

## 2. 最佳实践基线（GitHub + Reddit）

以下作为本计划的执行准则。

1. 指令分层：仓库级规则 + 路径级规则，避免一套提示词覆盖所有场景。  
来源：GitHub Copilot 自定义指令文档（`.github/copilot-instructions.md` 与 `.github/instructions/*.instructions.md`）。
2. 指令可观测：每次 AI 会话要验证“实际加载了哪些规则文件”，避免规则未生效。  
来源：GitHub 文档中的 `References` 校验方式。
3. 规范先行：先产出 requirements/design/tasks，再进入实现，减少 AI 直接编码返工。  
来源：GitHub 仓库 `Pimzino/spec-workflow-mcp`。
4. 小步快跑：任务分小、上下文最小化、边写边测，避免大跨度上下文漂移。  
来源：Aider best practices（小步迭代、测试驱动、减少上下文噪音）。
5. Eval 驱动：新功能必须配套自动评估集，持续回归，而不是只看主观“看起来可用”。  
来源：OpenAI Evals best practices（Eval-driven development）。
6. 社区共识：为 AI 准备“gold standard files”（架构、模式、样式、测试样例）能显著提升一次生成质量。  
来源：Reddit `r/ClaudeAI`（工程实践讨论）。
7. 社区风险信号：AI 规则文件在复杂项目里容易出现冲突/误加载，必须加 canary 检查与 fallback。  
来源：Reddit `r/cursor` 相关讨论。

说明：上面的“准则 -> 本项目计划动作”属于工程推断，已在每周任务中落地为可执行项。

## 3. 团队与容量假设

- `AIE`（AI 工程/PromptOps）：1 人
- `FE`：2 人
- `BE`：1 人
- `QA`：1 人
- `ARCH`：0.5 人（跨周）

## 4. 周排期 Backlog（AI 开发版）

| Week | 模块 | 任务 | 角色 | 人天 | 交付物 |
|---|---|---|---|---:|---|
| W1 | ai-governance | 建立仓库级 AI 规则（编码风格、禁改目录、测试门槛） | AIE + ARCH | 3 | `AI_RULES.md` + 规则清单 |
| W1 | ai-governance | 建立路径级规则（`src/mapcore/contracts`, `provider`, `offline`） | AIE | 2 | 路径规则模板 |
| W1 | context-pack | 建立 gold standard files（示例接口、示例测试、示例 PR） | FE + QA | 3 | `docs/ai-gold-standards/` |
| W1 | qa | 增加规则生效 canary（会话是否加载到目标规则） | QA | 2 | canary 检查脚本 |
| W2 | spec-workflow | 固化“需求 -> 设计 -> 任务拆解 -> 实现”模板 | ARCH + AIE | 3 | `docs/templates/spec-*` |
| W2 | contracts | AI 协同补齐 `mapcore` 接口契约并评审 | FE | 3 | contracts v1.1 |
| W2 | qa | 建立 AI 产物审查清单（语义正确/类型正确/可测） | QA | 2 | review checklist |
| W2 | ci | PR 门禁：`typecheck + unit + lint` 必过 | FE + QA | 2 | CI gate v1 |
| W3 | evals | 建立 Eval 数据集（坐标转换、provider 响应、错误码） | AIE + QA | 4 | `evals/mapcore/` |
| W3 | evals | 接入自动评分与回归报告 | AIE | 2 | eval pipeline v1 |
| W3 | provider | AI 生成高德/腾讯 adapter 初版 + 人工校验 | FE | 4 | adapter alpha |
| W3 | docs | 编写“AI 改代码必须附测试”规范 | ARCH | 1 | 规范文档 |
| W4 | provider | AI 生成百度 adapter + 三厂能力矩阵 | FE | 4 | provider beta |
| W4 | coord | 坐标服务健壮化（边界/批量/精度阈值） | FE | 3 | coord v1 |
| W4 | evals | provider 切换与坐标一致性评估回归 | QA | 3 | eval report w4 |
| W5 | engine-2d | AI 协助实现图层管理与事件接口 | FE | 4 | engine-2d v1 |
| W5 | domain | AI 协助实现设备/轨迹/围栏图层装配 | FE | 4 | domain layer v1 |
| W5 | qa | 关键页面 e2e（设备更新、轨迹刷新、围栏编辑） | QA | 3 | e2e pack v1 |
| W6 | mission | AI 协助任务区/航线编辑能力开发 | FE + BE | 5 | mission editor v1 |
| W6 | replay | AI 协助回放功能（播放/暂停/倍速/跳转） | FE | 3 | replay v1 |
| W6 | evals | 任务闭环 eval（任务生成 -> 回放一致性） | AIE + QA | 3 | mission eval v1 |
| W7 | offline | AI 协助离线包安装/校验/回滚流程实现 | FE | 4 | offline v1 |
| W7 | offline | 弱网/断网回归与异常恢复脚本 | QA | 3 | offline test report |
| W7 | ci | 夜间回归（eval + e2e + typecheck） | AIE + QA | 2 | nightly job |
| W8 | perf | AI 协助性能优化（聚合、分级、增量更新） | FE | 4 | perf v1 |
| W8 | perf | 10w 轨迹点回放压测与分析 | QA | 3 | perf benchmark |
| W8 | observability | AI 产物追踪（变更原因/提示词/评审人） | AIE | 2 | traceability v1 |
| W9 | hardening | 失败样本回灌（eval 失败 -> 用例追加） | AIE + QA | 3 | eval dataset v2 |
| W9 | hardening | API 稳定化与兼容修正 | FE | 3 | rc API |
| W9 | docs | 编写 AI 开发手册（prompt 模板、故障排查） | AIE + ARCH | 2 | `docs/ai-playbook.md` |
| W10 | release | 发布前全链路回归（provider/offline/replay/perf） | QA | 4 | release report |
| W10 | release | Beta 发布与值班手册（人工兜底流程） | ARCH + FE | 2 | runbook |
| W10 | engine-3d | `Cesium3DModule` 仅接口与最小示例（扩展预留） | FE | 2 | 3d skeleton |

## 5. 每周容量汇总（人天）

| Week | AIE | FE | BE | QA | ARCH | 合计 |
|---|---:|---:|---:|---:|---:|---:|
| W1 | 5 | 2 | 0 | 2 | 1 | 10 |
| W2 | 3 | 5 | 0 | 2 | 1 | 11 |
| W3 | 6 | 4 | 0 | 1 | 1 | 12 |
| W4 | 0 | 7 | 0 | 3 | 0 | 10 |
| W5 | 0 | 8 | 0 | 3 | 0 | 11 |
| W6 | 3 | 6 | 2 | 1 | 0 | 12 |
| W7 | 2 | 4 | 0 | 3 | 0 | 9 |
| W8 | 2 | 4 | 0 | 3 | 0 | 9 |
| W9 | 3 | 3 | 0 | 1 | 1 | 8 |
| W10 | 0 | 4 | 0 | 4 | 1 | 9 |

## 6. AI 开发 DoD（Definition of Done）

每个任务完成必须满足：

1. 规格：有对应 spec/task 链接，不接受“直接让 AI 写一坨”。
2. 代码：类型检查通过、核心路径有测试。
3. 评测：通过对应 eval（若有）。
4. 评审：至少 1 次人工评审 + 1 次 AI 自审记录。
5. 可追溯：记录使用的规则文件与关键提示词版本。

## 7. 风险与缓冲

1. 规则漂移：规则文件冲突或未加载。  
动作：canary + 每周规则审计。
2. 虚假正确：AI 输出“看起来对”，但业务语义错。  
动作：Eval 数据集 + 失败样本回灌。
3. 上下文污染：跨模块提示词复用导致误改。  
动作：路径级规则 + 小任务拆分。
4. 产能抖动：前期 AI 产出质量不稳定。  
动作：W1-W3 预留学习缓冲，人天按 80% 产能规划。

## 8. 参考资料（GitHub / Reddit / 官方）

1. GitHub Copilot 自定义仓库指令：  
https://docs.github.com/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot
2. GitHub Copilot 路径级指令（`.instructions.md`）：  
https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions
3. GitHub Copilot coding agent 最佳实践：  
https://docs.github.com/en/copilot/tutorials/coding-agent/get-the-best-results
4. Aider best practices（小步迭代、测试优先）：  
https://aider.chat/docs/usage/tips.html
5. OpenAI Evals best practices（eval-driven）：  
https://platform.openai.com/docs/guides/evals-best-practices
6. Spec workflow（GitHub 仓库）：  
https://github.com/Pimzino/spec-workflow-mcp
7. Reddit（gold standard files 实践）：  
https://www.reddit.com/r/ClaudeAI/comments/1lf6qte/how_to_massively_improve_ai_code_output_with/
8. Reddit（规则文件冲突/加载问题讨论）：  
https://www.reddit.com/r/cursor/comments/1m4f1wi/cursor_not_following_rules_mdc_files_half_the/

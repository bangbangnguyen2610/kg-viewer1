# Meeting Note: Knowledge Hub Architecture & Automation Workflow
**Date:** 2026-05-07

---

## Summary
Thảo luận về việc nâng cấp hệ thống từ **data-only** lên **automation workflow** - không chỉ lưu trữ dữ liệu mà còn kích hoạt các workflow con.

---

## Kiến trúc đề xuất

```
┌─────────────────────────────────────────────────────────────────┐
│                        META LAYER                                │
│   (activity, artifact, event, play, project, task - khái niệm)  │
├─────────────────────────────────────────────────────────────────┤
│                        DOMAIN LAYER                              │
│        (phân quyền theo phòng ban, chức năng)                   │
├─────────────────────────────────────────────────────────────────┤
│                     ENTITY & RELATIONSHIP                        │
│              (entities cụ thể, relationships)                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Luồng xử lý Media Raw

```
Media/Chat → Transcript → Break down → Lưu hệ thống (markdown/folder)
                                              ↓
                              GoBot xử lý → Đẩy vào Workflow Jobs
                                              ↓
                              Automation (remind, update task, etc.)
```

---

## Key Points

### 1. ETL Job chỉ là một phần
- Cần mở rộng thêm workflow con để automation công việc
- Khi extract element task liên quan project → kích hoạt workflow update task / reminder

### 2. Nguồn thông tin chính
- Meeting transcripts (đẩy lên system)
- **Chat trong agent groups** (nguồn nhiều nhất)

### 3. Cơ chế đồng bộ qua GitHub
- Chat → Daily log folder → Task list update
- Meeting notes / document raw → Raw folder trong GitHub project
- Repo sync định kỳ về GoBot hub
- Hub báo lại "có gì mới không"

### 4. Embedding Model
- Dùng **3072 dimensions** (không phải 1536)
- Lý do: tiếng Việt + tiếng Anh chồng lấn ngữ nghĩa, 1536 không đánh được
- Test với Gemini embedding, load test 10K records - OK

### 5. GoBot Architecture
- GoBot = **Agent Runtime only**
- Chỉ chạy agent khi cần, trả dữ liệu về hub
- Không làm multi-tenant
- Có thể set project, folder vào

### 6. Workflow vs Agent
| Workflow | Agent |
|----------|-------|
| Code chạy cố định | Suy luận khi cần |
| Nhất quán, tuân thủ | Lúc tuân thủ lúc không |
| Giảm chi phí token | Token cao |
| Gọi tool MCP trực tiếp | Tool call không biết gọi kiểu nào |

### 7. Agent Task Node
- Gắn được vào: GoBot, Hermes, OpenLLaMA
- Tương lai: gắn thêm Cloudflare agents, các provider khác
- Hub = trung tâm gắn nhiệm vụ vào

### 8. Raw Media Problem
- Raw media (transcript, chat) phải được liên kết với cấu trúc cụ thể (task, project, hệ thống)
- Không chỉ là thông tin tổng kết → phải rã ra knowledge, task, quy trình
- Memory cần được factorize và lưu trữ, không xóa

---

## Hướng khai thác

| # | Hướng | Mô tả |
|---|-------|-------|
| 1 | **Agent Task Node** | Build node gọi agent runtime (GoBot, Hermes, OpenLLaMA) trong workflow |
| 2 | **MCP Integration** | Workflow tự gọi tool MCP, không cần agent suy luận - ví dụ sync Obsidian cá nhân |
| 3 | **Memory Factorization** | Gom memory từ chat/code → factorize → lưu trữ |
| 4 | **Raw Media Pipeline** | Xử lý media raw (transcript + chat) → extract knowledge/task → map vào project/workflow |
| 5 | **Personal Workflow Hub** | Mỗi người có workflow riêng, show lên dashboard, có thể call/reload |

---

## To-Do List

| # | Task | Priority | Status |
|---|------|----------|--------|
| 1 | Setup luồng Media Processing - media → transcript → break down → lưu markdown/folder | High | |
| 2 | Build Daily Log workflow - Chat → daily log → task list update | High | |
| 3 | Tạo Agent Task node - gắn được GoBot/Hermes/OpenLLaMA vào workflow | Medium | |
| 4 | MCP Tool node - workflow gọi trực tiếp MCP tools (Obsidian, database, etc.) | Medium | |
| 5 | Memory consolidation - gom memory từ chat sessions → factorize → lưu lại | Medium | |
| 6 | GitHub sync workflow - repo ↔ GoBot hub đồng bộ định kỳ | Medium | |
| 7 | Fix workflow RMA/feedback - luồng xử lý hàng lỗi/bỏ qua/feedback đang bị stop | High | |
| 8 | Personal workflow dashboard - show workflow của từng người, có thể trigger | Low | |

---

## Quotes

> "ETL job chỉ là một phần của nó thôi. Sau đó là nó sẽ có những workflow con automation công việc"

> "Agent nó chỉ chạy những chỗ cần chạy khi cần thôi, còn lại thì code chạy. Chi phí nó sẽ giảm đi"

> "Raw media bao gồm transcript, bao gồm luôn cả chat trong các agent group"

> "Nó phải rã ra được thông tin có giá trị - cái nào là knowledge, cái nào là task, cái nào bổ vào quy trình cụ thể"

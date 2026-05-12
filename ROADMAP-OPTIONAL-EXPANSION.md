# KG Viewer - Optional Expansion Roadmap
**Created:** 2026-05-07
**Status:** Reference only - không phải plan thực thi

---

## Current State (Phase 1 - Done)

```
┌──────────┐   ┌─────────┐   ┌────────┐   ┌────┐
│ Sources  │──▶│ Extract │──▶│ Review │──▶│ KG │
│ (meeting)│   │ (Claude)│   │ (human)│   │    │
└──────────┘   └─────────┘   └────────┘   └────┘
```

**Đã có:**
- Pipeline visualization (Lineage page)
- Entity extraction từ meeting transcript
- Review queue với approve/reject/merge
- Obsidian vault storage (markdown)
- Ontology viewer

---

## Optional Expansion Directions

### Direction 1: Workflow Automation Layer

Thêm automation sau khi entity vào KG:

```
KG Entity ──▶ Workflow Trigger ──▶ Actions
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
   [Reminder]  [Update Task] [Notify Lark]
```

**Use cases:**
- Entity type = "task" → tạo task trong project management
- Entity type = "issue" → alert đến người liên quan
- Entity type = "decision" → log vào decision register

---

### Direction 2: Multi-Source Input

Mở rộng nguồn input ngoài meeting transcript:

| Source | Format | Processing |
|--------|--------|------------|
| Meeting transcript | .md từ AI Transcribe | ✅ Đã có |
| Chat logs | Daily export từ Lark groups | Cần thêm |
| Document raw | PDF, docx upload | Cần thêm |
| Email threads | Forward to system | Cần thêm |

---

### Direction 3: Agent Task Node

Tích hợp agent runtime vào workflow:

```
┌─────────────┐
│ Agent Task  │ ← Gọi GoBot / Hermes / OpenLLaMA
│    Node     │
└─────────────┘
       │
       ▼
┌─────────────┐
│ MCP Tools   │ ← Query database, Obsidian, etc.
└─────────────┘
```

**Benefit:**
- Workflow gọi agent chỉ khi cần suy luận
- Còn lại dùng code/tool cố định → giảm token cost

---

### Direction 4: Meta Layer Architecture

Thêm tầng abstraction phía trên entities:

```
┌─────────────────────────────────────────┐
│            META LAYER                    │
│  (activity, artifact, event, project)   │
├─────────────────────────────────────────┤
│            DOMAIN LAYER                  │
│      (phòng ban, phân quyền)            │
├─────────────────────────────────────────┤
│        ENTITY & RELATIONSHIP             │
│    (person, product, task, decision)    │
└─────────────────────────────────────────┘
```

---

### Direction 5: Daily Log Pipeline

Luồng xử lý chat hàng ngày:

```
Chat sessions ──▶ Daily Log ──▶ Extract ──▶ Task List
      │               │                        │
      │               ▼                        ▼
      │         GitHub sync            Project update
      │               │
      └───────────────┴──▶ GoBot Hub (định kỳ pull)
```

---

### Direction 6: Memory Consolidation

Gom và factorize memory từ nhiều sessions:

```
Session 1 memory ─┐
Session 2 memory ─┼──▶ Factorize ──▶ Consolidated Knowledge
Session 3 memory ─┘
```

**Problem solved:** Memory bị xóa sau session → mất thông tin có giá trị

---

### Direction 7: Personal Workflow Dashboard

Mỗi user có workflow riêng, quản lý trên dashboard:

```
┌─────────────────────────────────────┐
│ My Workflows                        │
├─────────────────────────────────────┤
│ ▶ Daily transcript sync      [Run] │
│ ▶ Weekly summary generator   [Run] │
│ ▶ Obsidian ↔ Hub sync       [Run] │
└─────────────────────────────────────┘
```

---

## Technical Notes

### Embedding Model
- Recommend: **3072 dimensions** (không phải 1536)
- Lý do: Tiếng Việt + Anh chồng lấn ngữ nghĩa
- Provider tested: Gemini (load test 10K OK)

### GoBot Integration
- GoBot = Agent runtime only
- Không multi-tenant, focus chạy agent
- Return data về hub xử lý tiếp

### Workflow vs Agent Trade-off
| Dùng Workflow | Dùng Agent |
|---------------|------------|
| Task cố định, lặp lại | Cần suy luận, linh hoạt |
| Giảm token cost | Token cost cao |
| Nhất quán | Có thể không tuân thủ |

---

## References
- Meeting note: `MEETING-NOTE-2026-05-07-KnowledgeHub-Architecture.md`
- Current session log: `SESSION-LOG-2026-05-07.md`

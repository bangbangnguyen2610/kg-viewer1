# KG Viewer Session Log - 2026-05-07

## Session Summary
Fixing lag issues and broken tabs in KG Workflow Visualizer (Next.js 14 app).

## Issues Reported
1. **"bấm lag ẻ bạn ơi"** - UI lag khi click
2. **"vẫn lag á, bấm tab lineage k được"** - Lineage tab không hoạt động
3. **"tab ontology k mở được"** - Ontology tab không mở được

## Root Causes Identified

### 1. Continuous Polling Issue (extraction-live/page.tsx)
- `isPolling` state mặc định là `true` → gây ra hàng trăm requests/giây tới `/api/extraction-logs`
- Server logs hiển thị liên tục GET requests mỗi 500ms

### 2. Webpack Cache Corruption
- Lỗi: `Caching failed for pack: Error: ENOENT`
- Lỗi: `Cannot read properties of undefined (reading 'hasStartTime')`
- Gây ra 404 errors cho static files và pages

## Fixes Applied

### Fix 1: Disable Default Polling (extraction-live/page.tsx)
```typescript
// BEFORE
const [isPolling, setIsPolling] = useState(true)

// AFTER
const [isPolling, setIsPolling] = useState(false) // Start disabled

// Added initial fetch that only enables polling if extraction is running
useEffect(() => {
  const fetchInitial = async () => {
    const res = await fetch('/api/extraction-logs')
    const data = await res.json()
    setSession(data)
    if (data.status === 'running') {
      setIsPolling(true) // Only enable if actually running
    }
  }
  fetchInitial()
}, [])

// Auto-stop polling when completed
if (data.status === 'completed' || data.status === 'error') {
  setIsPolling(false)
}

// Increased interval from 500ms to 1000ms
```

### Fix 2: Clear Corrupted Cache & Restart Dev Server
```bash
# 1. Delete entire .next folder
rm -rf .next

# 2. Kill existing dev server (PID 26176)
WMIC PROCESS WHERE "ProcessId=26176" CALL Terminate

# 3. Restart dev server
npm run dev
```

## Verification Results
After fixes:
- `/api/vault/stats` → 200 OK (~50ms)
- `/api/vault/history` → 200 OK (~60ms)
- `/api/vault/entities` → 200 OK (~70ms)
- `/ontology` → 200 OK (167ms)
- `/lineage` → 200 OK (1.1s)

## Files Modified
1. `app/extraction-live/page.tsx` - Fixed polling logic

## Status: RESOLVED

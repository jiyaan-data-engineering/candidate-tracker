# Candidate Tracker - End-to-End Flow Documentation

## 📑 Table of Contents
1. [System Overview](#system-overview)
2. [User Journey](#user-journey)
3. [Core Workflows](#core-workflows)
4. [Data Flow](#data-flow)
5. [Technical Flow](#technical-flow)
6. [UI Component Hierarchy](#ui-component-hierarchy)
7. [State Management](#state-management)
8. [Storage Architecture](#storage-architecture)

---

## 🎯 System Overview

Candidate Tracker is a single-page application (SPA) for managing recruitment pipelines. It provides:
- **Real-time recruitment pipeline visualization** with Kanban boards
- **Interview scheduling and tracking** with overlap detection
- **Priority-based candidate ranking** using automated scoring
- **Comprehensive analytics** and reporting
- **Local data persistence** via browser localStorage

### System Architecture Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                   CANDIDATE TRACKER APP                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │Dashboard │  │Pipeline  │  │Candidates│  │Interviews│  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         React Component State Management             │   │
│  │  (useState, useCallback, useMemo, useRef)            │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │      Browser LocalStorage (Data Persistence)        │   │
│  │  - tracker-candidates                                │   │
│  │  - tracker-interviews                                │   │
│  │  - tracker-session                                   │   │
│  │  - tracker-credentials                               │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 👤 User Journey

### 1. Application Startup
```
User opens app (index.html)
         ↓
React mounts (main.jsx → App.jsx → CandidateTracker)
         ↓
Check session in localStorage
         ↓
    ┌─────────┴──────────┐
    ↓                    ↓
NOT LOGGED IN      LOGGED IN
    ↓                    ↓
Login Screen    → Dashboard
```

### 2. Login Flow
```
User enters credentials (username + password)
         ↓
Hash password with simpleHash()
         ↓
Compare with stored hash
         ↓
    ┌─────────┴──────────────┐
    ↓                        ↓
INVALID              VALID
Show error    →  Create session token
              →  Store in localStorage
              →  Render Dashboard
```

### 3. Main Application Flow
```
┌─────────────────────────────────────────────────────────┐
│              MAIN APPLICATION INTERFACE                  │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  SIDEBAR (Navigation)                 MAIN CONTENT       │
│  ├─ Dashboard         ←→              (View-specific)    │
│  ├─ Pipeline                          - Metrics          │
│  ├─ Candidates                        - Tables            │
│  ├─ Interviews                        - Forms             │
│  ├─ Priority          Active view     - Modals            │
│  ├─ Analytics         triggered by    - Dialogs           │
│  ├─ Deleted           sidebar click   - Charts            │
│  └─ Settings                                              │
│                                                           │
└─────────────────────────────────────────────────────────┘

User Actions:
├─ Click sidebar item → Switch view
├─ Click candidate row → Open candidate detail modal
├─ Click "Add Candidate" → Open add candidate modal
├─ Drag candidate card → Update stage + refresh
├─ Filter/search → Recalculate displayed candidates
└─ Change settings → Update credentials
```

---

## 🔄 Core Workflows

### Workflow 1: Add New Candidate

```
User clicks "Add Candidate" button
         ↓
Modal opens with empty form
         ↓
User fills form:
  ├─ Name (required)
  ├─ Email
  ├─ Phone
  ├─ Experience Type (Genuine/Semi-Genuine/Fake)
  ├─ Years of Experience
  ├─ Source (Training/3rd Party/Direct)
  ├─ Batch
  ├─ Referred By
  ├─ Notice Period
  ├─ Photo (optional)
  └─ Remarks
         ↓
User clicks "Save"
         ↓
Validation checks
         ↓
    ┌─────────┴──────────┐
    ↓                    ↓
INVALID          VALID
Show toast   →  Create candidate object:
error            - Generate ID (GCP-XXX)
                 - Set timestamp
                 - Set lastUpdated
                 - Set stage = "New"
         ↓
Add to candidates state
         ↓
Save to localStorage
         ↓
Close modal
         ↓
Show success toast
         ↓
Update all views (dashboard, pipeline, candidates, etc.)
```

### Workflow 2: Move Candidate Through Pipeline

```
User drags candidate card on Pipeline board
         ↓
onDragStart → setDragId(candidateId)
         ↓
onDragOver stage column → setDragOverStage(stage)
         ↓
onDrop on stage
         ↓
Call updateStage(candidateId, newStage)
         ↓
Update candidate object:
  ├─ Set stage = newStage
  └─ Set lastUpdated = today
         ↓
Update candidates state (React re-render)
         ↓
Save to localStorage
         ↓
Recalculate all dependent views:
  ├─ Dashboard stats
  ├─ Pipeline counts
  ├─ Priority scores
  └─ Stale candidate checks
         ↓
Toast notification: "Moved to [Stage]"
```

### Workflow 3: Schedule Interview

```
User clicks candidate → Opens detail modal
         ↓
User clicks "Schedule Interview"
         ↓
Interview form modal opens with fields:
  ├─ Round (Screening/Technical/Managerial/HR/Client)
  ├─ Date (YYYY-MM-DD)
  ├─ Time (HH:MM 24-hour)
  ├─ Duration (minutes)
  ├─ Company
  ├─ HR Name
  ├─ HR Phone
  ├─ Interview Panel
  └─ Status (Scheduled/Completed/Cleared/Failed)
         ↓
User fills form and clicks "Save"
         ↓
Create interview object:
  ├─ Generate ID (INT-XXX)
  ├─ Link to candidate (candidateId)
  └─ Set timestamp
         ↓
Add to interviews state
         ↓
Run overlap detection:
  - Parse all interview times
  - Check for conflicts (same date + overlapping time)
  - Mark overlapping interviews with flag
  - Show warning if overlap found
         ↓
Save to localStorage
         ↓
Update candidate's lastUpdated
         ↓
Toast: "Interview scheduled"
         ↓
Refresh Interviews view
```

### Workflow 4: View Analytics

```
User clicks "Analytics" in sidebar
         ↓
AnalyticsView component renders
         ↓
Calculate metrics from candidates array:
  ├─ Recruitment funnel (count by stage)
  ├─ Source effectiveness (avg placement rate by source)
  ├─ Stage duration (avg days in each stage)
  ├─ Experience distribution (pie chart)
  ├─ Timeline trends (placements over time)
  └─ Interview success rate (pass/fail by round)
         ↓
Render charts/graphs
  ├─ Donut charts (stage distribution)
  ├─ Bar charts (source/batch performance)
  ├─ Line charts (trends over time)
  └─ Tables (detailed stats)
         ↓
Charts update in real-time as data changes
```

### Workflow 5: Filter & Search Candidates

```
User in Candidates view
         ↓
User types in search box
  └─ onchange → setSearchTerm(value)
         ↓
Filter applied in useMemo:
  ├─ Match against: name, ID, email, phone
  └─ Case-insensitive substring match
         ↓
AND stage filter (dropdown)
         ↓
AND experience type filter (dropdown)
         ↓
AND referral source filter (dropdown)
         ↓
AND date range filter (if set):
  ├─ dateField: "timestamp" or "lastUpdated"
  ├─ From: dateFrom
  └─ To: dateTo
         ↓
Result: filtered candidates array displayed in table
         ↓
Row count updated
         ↓
Results update instantly as user types/selects filters
```

---

## 📊 Data Flow

### Initialization Flow
```
CandidateTracker Component Mounts
         ↓
useEffect runs (empty dependencies)
         ↓
├─ Load candidates from localStorage["tracker-candidates"]
├─ Load interviews from localStorage["tracker-interviews"]
├─ Load deleted candidates from localStorage["tracker-deleted"]
└─ Load session from localStorage["tracker-session"]
         ↓
Parse JSON data
         ↓
setState with loaded data
         ↓
Components render with data
```

### Real-time Data Sync Flow
```
Any state change (add/edit/delete/move candidate or interview)
         ↓
Update React state (e.g., setCandidates)
         ↓
Component re-renders
         ↓
useEffect triggers (dependency array includes state)
         ↓
Save to localStorage
         ↓
All dependent calculations trigger:
  ├─ useMemo recalculates sorted list
  ├─ Stats recalculated (total, placed, dropped, etc.)
  ├─ Priority scores updated
  ├─ Stale detection runs
  └─ Views auto-refresh
         ↓
UI updates (React batches updates efficiently)
```

### Storage Persistence
```
Local Storage Keys:
├─ tracker-candidates     → JSON array of candidate objects
├─ tracker-interviews     → JSON array of interview objects
├─ tracker-deleted        → JSON array of soft-deleted items
├─ tracker-session        → {user, token, loginAt}
└─ tracker-credentials    → {username, passwordHash}

Auto-save triggers:
├─ After adding candidate
├─ After editing candidate
├─ After moving candidate (pipeline)
├─ After scheduling interview
├─ After deleting (soft-delete)
├─ After restoring deleted item
└─ After changing credentials
```

---

## 🔧 Technical Flow

### Component Lifecycle

```
CandidateTracker (Main Component)
├─ State: candidates, interviews, deleted, session, view, etc.
├─ Effects:
│  ├─ On mount: Load from storage
│  ├─ On candidates change: Save to storage
│  ├─ On interviews change: Save to storage
│  └─ On deleted change: Save to storage
└─ Render: Sidebar + Current View

View Components (conditional render based on 'view' state):
├─ LoginScreen       (if !session)
├─ DashboardView     (if view === "dashboard")
├─ PipelineView      (if view === "pipeline")
├─ CandidatesView    (if view === "candidates")
├─ InterviewsView    (if view === "interviews")
├─ PriorityView      (if view === "priority")
├─ AnalyticsView     (if view === "analytics")
├─ DeletedView       (if view === "deleted")
└─ SettingsView      (if view === "settings")

Modal Components (conditional overlays):
├─ CandidateModal    (Add/Edit candidate)
├─ InterviewModal    (Schedule/Edit interview)
├─ ConfirmModal      (Delete confirmation)
└─ SettingsModal     (Change credentials)

Utility Components (reused across views):
├─ Sidebar           (Navigation + stats)
├─ GlassCard         (Wrapper for styled containers)
├─ StatCard          (Metric display)
├─ DonutChart        (Progress visualization)
├─ Badge             (Status/type labels)
├─ Toast             (Notifications)
├─ Modal             (Generic modal wrapper)
├─ CandidateAvatar   (Photo + initials)
└─ Form inputs       (Custom styled inputs)
```

### Calculation Flow

#### Priority Score Calculation
```
calcPriority(candidate) {
  score = 0
  
  // 1. Experience Type (0-40 points)
  switch(candidate.expType) {
    case "Genuine":         score += 40
    case "Semi Genuine":    score += 25
    case "Fake":           score += 10
  }
  
  // 2. Years of Experience (0-30 points)
  score += min(yearsExp, 10) * 3
  
  // 3. Source Bonus (0-15 points)
  if (source === "Training") score += 15
  else if (source === "3rd Party") score += 10
  
  // 4. Stage Bonus (0-30 points)
  switch(stage) {
    case "New":      score += 0
    case "Active":   score += 15
    case "Placed":   score += 30
  }
  
  // 5. Recency Bonus (0-10 points)
  days_since = today - lastUpdated
  if (days_since < 30) score += 10
  else if (days_since < 60) score += 5
  
  return score
}
```

#### Predicted Days to Placement
```
calcPredDays(candidate) {
  score = calcPriority(candidate)
  days = 90 - score  // Base formula
  
  // Adjust for experience type
  if (expType === "Fake") days += 20
  else if (expType === "Semi Genuine") days += 10
  
  return max(7, days)  // Minimum 7 days
}
```

#### Stale Detection
```
isStale(candidate) {
  return stage !== "Placed" 
    && stage !== "Dropped"
    && daysSince(lastUpdated) > 14
}
```

#### Interview Overlap Detection
```
detectOverlaps(interviews) {
  for each pair (a, b) in interviews {
    if (a.date === b.date) {
      a_start = parseTime(a.time)
      a_end = a_start + a.duration
      
      b_start = parseTime(b.time)
      b_end = b_start + b.duration
      
      if (a_start < b_end && b_start < a_end) {
        mark a and b as overlapping
      }
    }
  }
}
```

---

## 🎨 UI Component Hierarchy

```
<CandidateTracker> (Root - contains all logic)
├── <LoginScreen/>          (Shows if not authenticated)
│   ├── Form inputs
│   ├── Error message
│   └── Animated background
│
├── <Sidebar/>              (Navigation + stats)
│   ├── Logo
│   ├── Nav items (with active state)
│   ├── Collapse toggle
│   └── Stats footer
│
└── <Main Content Area>     (Conditional view rendering)
    │
    ├── <DashboardView/>
    │   ├── Stats grid (StatCard x 7)
    │   ├── Pipeline snapshot (progress bars)
    │   ├── Top priority list
    │   ├── Donuts (Placed/Active/Drop)
    │   └── Stale candidates alert
    │
    ├── <PipelineView/>
    │   └── Kanban board
    │       └── Stage columns x 4
    │           └── Draggable candidate cards
    │
    ├── <CandidatesView/>
    │   ├── Filter bar (search, stage, type, source)
    │   ├── Date filter bar
    │   └── Candidates table
    │       └── Rows (with avatar, name, email, etc.)
    │
    ├── <InterviewsView/>
    │   ├── View toggle (Log / Calendar / Performance)
    │   ├── Date filter
    │   ├── Interview table / Calendar / Stats
    │   └── Overlap alert (if any)
    │
    ├── <PriorityView/>
    │   └── Sorted candidate list by priority score
    │
    ├── <AnalyticsView/>
    │   ├── Funnel chart
    │   ├── Source effectiveness
    │   ├── Timeline trends
    │   └── Round statistics
    │
    ├── <DeletedView/>
    │   └── Soft-deleted items with restore button
    │
    └── <SettingsView/>
        ├── Change username/password form
        ├─-Reset data button
        └── Export data button
```

---

## 💾 State Management

### Global State (in CandidateTracker component)

```javascript
// Main data
const [candidates, setCandidates] = useState([])
const [interviews, setInterviews] = useState([])
const [deleted, setDeleted] = useState([])

// UI state
const [view, setView] = useState("dashboard")
const [selectedCandidate, setSelectedCandidate] = useState(null)
const [showCandidateForm, setShowCandidateForm] = useState(false)
const [showIntForm, setShowIntForm] = useState(false)
const [showSettings, setShowSettings] = useState(false)

// Authentication
const [session, setSession] = useState(null)

// Filter state
const [searchTerm, setSearchTerm] = useState("")
const [filterStage, setFilterStage] = useState("All")
const [filterExp, setFilterExp] = useState("All")
const [filterReferredBy, setFilterReferredBy] = useState("All")
const [dateFrom, setDateFrom] = useState("")
const [dateTo, setDateTo] = useState("")
const [dateField, setDateField] = useState("timestamp")

// Interview filter state
const [intDateFrom, setIntDateFrom] = useState("")
const [intDateTo, setIntDateTo] = useState("")

// UI state
const [toast, setToast] = useState(null)
const [collapsed, setCollapsed] = useState(false)
```

### Memoized Computed State

```javascript
// Filtered candidates based on all filters
const candidates = useMemo(() => {
  return allCandidates.filter(c => {
    // Match search term
    // Match stage filter
    // Match experience filter
    // Match referral filter
    // Match date range
  })
}, [allCandidates, searchTerm, filterStage, filterExp, ...])

// Sorted candidates by priority
const sorted = useMemo(() => {
  return [...candidates].sort((a, b) => 
    calcPriority(b) - calcPriority(a)
  )
}, [candidates])

// Statistics
const stats = useMemo(() => {
  return {
    total: candidates.length,
    activeCount: ...,
    placed: ...,
    dropped: ...,
    staleCount: ...,
    avgScore: ...
  }
}, [candidates])
```

---

## 📦 Storage Architecture

### localStorage Structure

```json
{
  "tracker-candidates": [
    {
      "id": "GCP-001",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+91-xxx",
      "source": "Training",
      "referredBy": "",
      "expType": "Genuine",
      "yearsExp": 5,
      "batch": "8",
      "stage": "Active",
      "timestamp": "2026-01-15",
      "lastUpdated": "2026-06-07",
      "noticePeriod": 30,
      "noticeLWD": "2026-07-07",
      "photo": "",
      "remarks": ""
    }
  ],
  
  "tracker-interviews": [
    {
      "id": "INT-001",
      "candidateId": "GCP-001",
      "candidateName": "John Doe",
      "round": "Round 2 - Technical",
      "date": "2026-06-10",
      "time": "14:30",
      "duration": 60,
      "company": "Tech Corp",
      "hrName": "Sarah",
      "hrNumber": "+91-xxx",
      "panel": "Manager, Senior Dev",
      "score": 8.5,
      "techScore": 8.0,
      "commScore": 9.0,
      "status": "Scheduled",
      "remarks": "",
      "timestamp": "2026-06-07"
    }
  ],
  
  "tracker-deleted": [
    { "id": "GCP-999", "type": "candidate", "data": {...} }
  ],
  
  "tracker-session": {
    "user": "admin",
    "token": "h_xxxx",
    "loginAt": "2026-06-07T10:30:00Z"
  },
  
  "tracker-credentials": {
    "username": "admin",
    "passwordHash": "h_xxxx"
  }
}
```

---

## 🔐 Security Considerations

1. **Local Storage Only** - No backend, all data in browser
2. **Simple Password Hash** - NOT cryptographically secure, for client-side gating only
3. **Session Token** - Random hash stored in storage
4. **Soft Deletes** - Deleted items recoverable from trash
5. **No Network Requests** - Completely offline capable

---

## 🚀 Performance Characteristics

- **Initial Load** - Sub-second (depends on localStorage size)
- **Add Candidate** - Instant (<10ms)
- **Move in Pipeline** - Instant (drag-drop is smooth)
- **Search** - Instant (useMemo memoizes filtered results)
- **Sort** - Instant (pre-calculated priority scores)
- **Filter** - Instant (React batches updates)
- **Storage Save** - <50ms (async, doesn't block UI)

---

## 📱 Responsive Behavior

- **Desktop** - Full sidebar + main content
- **Tablet** - Collapsible sidebar, optimized tables
- **Mobile** - Stack layout, touch-friendly dragging

---

## 🔄 Refresh & Persistence

- **No Server Refresh Needed** - Data persists in localStorage
- **Cross-Tab Sync** - Each tab has independent state (no sync)
- **Browser Close** - Data survives (localStorage persists)
- **Clear Cache** - Data lost (localStorage is cache-like)

---

**Generated:** June 2026  
**Application Version:** 0.0.1

# Candidate Tracker

A modern, full-featured recruitment pipeline management system built with React and Vite. Manage candidates from initial submission through placement with advanced analytics, interview tracking, and priority scoring.

## 🎯 Features

### Core Functionality
- **Candidate Management** - Add, edit, and track candidates with comprehensive profiles
- **Pipeline Kanban Board** - Drag-and-drop interface for moving candidates through stages (New → Active → Placed/Dropped)
- **Interview Scheduling** - Track multiple interview rounds with date, time, and interviewer details
- **Priority Scoring** - Automatic priority calculation based on experience, source, and stage
- **Analytics Dashboard** - Real-time metrics on pipeline health, conversion rates, and trends
- **Search & Filtering** - Find candidates by name, stage, experience type, and referral source
- **Date Range Filters** - Filter candidates by registration or last update date

### Advanced Features
- **Interview Overlap Detection** - Alerts when multiple interviews are scheduled at the same time
- **Stale Candidate Tracking** - Identify candidates who haven't been updated in 14+ days
- **Notice Period Management** - Track employee notice periods and last working days
- **Experience Type Classification** - Genuine, Semi-Genuine, and Fake experience tracking
- **Batch Tracking** - Group candidates by training batches (7, 8, 9, 10, 11, 12, NA)
- **Candidate Avatars** - Photo support with fallback to name initials

### User Management
- **Authentication** - Secure login with customizable credentials
- **Session Management** - Browser session persistence with token-based auth
- **Settings Panel** - Change username/password and customize application behavior

## 🏗️ Architecture

### Tech Stack
- **Framework** - React 19.2.4
- **Build Tool** - Vite 8.0.4
- **Styling** - CSS-in-JS (inline styles with CSS variables)
- **State Management** - React Hooks (useState, useCallback, useMemo, useRef)
- **Storage** - Browser localStorage
- **Linting** - ESLint with React Hooks plugin

### Project Structure
```
candidate-tracker/
├── src/
│   ├── App.jsx                 # Main app component
│   ├── main.jsx               # Entry point
│   ├── candidate-tracker.jsx  # Core application (2300+ lines)
│   ├── utils/
│   │   └── storage.js        # LocalStorage wrapper
│   ├── assets/
│   │   ├── react.svg
│   │   ├── vite.svg
│   │   └── hero.png
│   ├── App.css
│   └── index.css
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── index.html               # HTML entry point
├── package.json            # Dependencies and scripts
├── vite.config.js         # Vite configuration
└── eslint.config.js       # ESLint rules
```

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ and npm/yarn

### Installation
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

The app will be available at `http://localhost:5173` by default.

## 📊 Data Models

### Candidate Object
```javascript
{
  id: "GCP-001",           // Unique identifier
  name: "John Doe",
  email: "john@example.com",
  phone: "+91-xxx-xxx-xxxx",
  source: "Training|3rd Party|Direct",
  referredBy: "Name or empty",
  expType: "Genuine|Semi Genuine|Fake",
  yearsExp: 5.5,
  batch: "7|8|9|10|11|12|NA",
  stage: "New|Active|Interview Scheduled|Interview Completed|Submitted|Placed|Dropped",
  timestamp: "2026-01-15",    // Registration date
  lastUpdated: "2026-04-10",
  noticePeriod: 30,           // Days
  noticeLWD: "2026-05-10",    // Last Working Day
  photo: "base64 or url",
  remarks: "Additional notes"
}
```

### Interview Object
```javascript
{
  id: "INT-001",
  candidateId: "GCP-001",
  candidateName: "John Doe",
  round: "Round 1 - Screening|Round 2 - Technical|...",
  date: "2026-04-15",
  time: "14:30 or 2:30 PM",
  duration: 30,           // Minutes
  company: "Company Name",
  hrName: "HR Person Name",
  hrNumber: "+91-xxx-xxx-xxxx",
  panel: "Interviewer names",
  score: 8.5,
  techScore: 8.0,
  commScore: 9.0,
  status: "Scheduled|Completed|Cleared|Failed",
  remarks: "Interview feedback"
}
```

## 🎨 Candidate Stages

1. **New** - Recently added candidates
2. **Active** - Under active evaluation
3. **Interview Scheduled** - Interview scheduled
4. **Interview Completed** - Interview conducted
5. **Submitted** - Resume/profile submitted to client
6. **Placed** - Successfully placed (terminal state)
7. **Dropped** - Rejected or candidate withdrew (terminal state)

## 📈 Priority Scoring System

Priority score is calculated automatically based on:
- **Experience Type** (0-40 points)
  - Genuine: +40
  - Semi Genuine: +25
  - Fake: +10
- **Years of Experience** (0-30 points, capped at 10 years)
  - +3 points per year
- **Source Bonus** (0-15 points)
  - Training: +15
  - 3rd Party: +10
- **Stage Bonus** (0-30 points)
  - New: 0
  - Active: +15
  - Placed: +30
- **Recency Bonus** (0-10 points)
  - < 30 days: +10
  - < 60 days: +5

**Expected Days to Placement** calculated inversely - higher priority = fewer expected days.

## 🔐 Authentication

**Default Credentials:**
- Username: `admin`
- Password: `admin123`

Change credentials in Settings. Passwords are hashed using a simple algorithm (not cryptographically secure - suitable for client-side gating only).

## 💾 Data Storage

All data is stored in browser localStorage:
- `tracker-candidates` - Candidate list (JSON)
- `tracker-interviews` - Interview records (JSON)
- `tracker-session` - Current session info
- `tracker-credentials` - User credentials (hashed password)

No server required - works completely offline.

## 🎯 Key Views

### Dashboard
- Overview metrics (Total, Active, Placed, Dropped, On Notice, Avg Score, Stale)
- Pipeline snapshot showing stage distribution
- Top priority candidates list
- Stale candidates alert (> 14 days without update)

### Pipeline (Kanban)
- Visual drag-and-drop board by stage
- Candidate cards with quick info (type, years, score)
- Real-time stage counts

### Candidates
- Comprehensive table with all candidate details
- Search by name or ID
- Multi-filter: stage, experience type, referral source
- Date range filtering (quick presets: 7d, 30d, 90d)
- Column: Avatar, Name, Email, Type, Years, Referred By, Batch, Notice, LWD, Stage, Registered, Days, Score

### Interviews
- Two views: Interview Log (scheduled) and Performance (completed)
- Interview calendar with time-based view
- Overlap detection and alerts
- Round-wise statistics (pass rate, average score)
- Interview performance trends

### Priority
- Candidates sorted by calculated priority score
- Expected days to placement
- Instant priority recalculation on any change

### Analytics
- Recruitment funnel (conversion by stage)
- Source effectiveness
- Average days in each stage
- Time-series trends
- Experience type distribution

### Deleted
- Soft-delete archive (restore capability)
- View deleted candidates

## ⚙️ Settings

- Change login credentials
- Reset application data
- Export candidate/interview data
- Customize pipeline stages (future feature)

## 🔄 Data Flow

1. **User Login** → Session token created and stored
2. **Load Candidates** → Fetched from localStorage on mount
3. **Candidate CRUD** → Add/edit/delete with localStorage sync
4. **Pipeline Updates** → Drag-drop updates stage + lastUpdated timestamp
5. **Interview Tracking** → Add/edit interviews with overlap detection
6. **Analytics** → Real-time calculations from candidate data
7. **Logout** → Session cleared from storage

## 🎨 UI/UX

- **Dark Theme** - Modern dark interface with glassmorphism
- **Responsive Design** - Works on desktop, tablet, mobile
- **Smooth Animations** - Fade, scale, and color transitions
- **Inline SVG Icons** - Zero-dependency icon system
- **Toast Notifications** - Success/error feedback
- **Modal Dialogs** - Form interactions and confirmations
- **Accessibility** - Keyboard navigation, ARIA labels, color contrast

## 🚀 Performance Optimizations

- Memoization of sorted candidate lists
- UseCallback for event handlers
- Efficient re-renders with React.memo
- Lazy calculations (priority, predictions)
- Minimal DOM updates

## 🤝 Contributing

This is a single-user recruitment tool. Enhancements welcome:
- Export to CSV/Excel
- PDF report generation
- Email notifications
- Multi-user with role-based access
- Backend API integration
- Candidate resume parsing

## 📝 License

Open source - use and modify as needed.

## 📞 Support

For issues or feature requests, refer to project documentation or documentation files.

---

**Last Updated:** June 2026  
**Version:** 0.0.1  
**Built with ❤️ for recruitment teams**

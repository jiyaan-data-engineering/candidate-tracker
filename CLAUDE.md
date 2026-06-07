# Candidate Tracker - Developer Guide

## Project Overview
**Candidate Tracker** is a modern recruitment pipeline management system that helps recruitment teams track candidates through multiple interview stages with real-time analytics and automated priority scoring.

## 📋 Quick Reference

### Project Type
- **Framework**: React 19.2.4 with Vite 8.0.4
- **Type**: Single-Page Application (SPA)
- **Database**: Browser localStorage (no backend)
- **Size**: ~2300 lines (main component)
- **Status**: Production-ready

### Getting Started
```bash
npm install          # Install dependencies
npm run dev         # Start dev server (localhost:5173)
npm run build       # Build for production
npm run lint        # Run ESLint
npm run preview     # Preview production build
```

### Default Credentials
- **Username**: `admin`
- **Password**: `admin123`
- Change in Settings panel after login

## 📂 Key Files

| File | Purpose | Size |
|------|---------|------|
| `src/candidate-tracker.jsx` | Main application component | 2326 lines |
| `src/App.jsx` | Entry component | 7 lines |
| `src/main.jsx` | React initialization | 11 lines |
| `src/utils/storage.js` | localStorage wrapper | 23 lines |
| `README.md` | Feature documentation | Comprehensive |
| `FLOW_DOCUMENTATION.md` | Technical architecture | Detailed |

## 🎯 Understanding the Codebase

### Main Component Structure
The entire application logic is in `src/candidate-tracker.jsx`:
- **Helper Components** (lines 6-21): BarRow, Step
- **Constants** (lines 26-37): STAGES, COLORS, ICONS, BATCH, INTERVIEW_ROUNDS
- **Utility Functions** (lines 42-113): calcPriority, calcPredDays, date formatting, storage
- **Login Screen** (lines 118-282): Authentication UI
- **UI Components** (lines 285-597): Sidebar, GlassCard, StatCard, Modal, etc.
- **Views** (lines 604-1500+): Dashboard, Pipeline, Candidates, Interviews, etc.
- **Main Export** (lines 1800+): CandidateTracker component

### Data Structure
```javascript
Candidate {
  id, name, email, phone, source, referredBy,
  expType, yearsExp, batch, stage, 
  timestamp, lastUpdated, noticePeriod, noticeLWD,
  photo, remarks
}

Interview {
  id, candidateId, candidateName, round, date, time,
  duration, company, hrName, hrNumber, panel,
  score, techScore, commScore, status, remarks, timestamp
}
```

### State Management Pattern
- Uses React hooks (useState, useCallback, useMemo, useRef)
- All state in main CandidateTracker component
- Memoized calculations for filtering, sorting, stats
- localStorage auto-sync on state changes

## 🔧 Common Tasks

### Add a New Candidate Field
1. Add to default candidate object (line 332-346)
2. Add to form modal (line 1200+ area)
3. Add to candidates table if needed
4. Update localStorage schema documentation

### Add a New View
1. Create view component function in candidate-tracker.jsx
2. Add nav item to STAGES constant or new constant
3. Add case in main render switch
4. Add to Sidebar navigation items
5. Update route handling in main component

### Modify Priority Scoring
1. Edit `calcPriority()` function (lines 42-55)
2. Update `calcPredDays()` if formula changes (lines 57-63)
3. Test with existing candidates
4. Update documentation in README.md

### Change Colors/Theme
All colors use hex codes in style objects. Search for:
- `#6366f1` (primary indigo)
- `#8b5cf6` (secondary purple)
- `#22c55e` (success green)
- `#ef4444` (danger red)
- `#f59e0b` (warning amber)

## 🐛 Debugging Tips

### Check localStorage
```javascript
// In browser console
localStorage.getItem('tracker-candidates')
localStorage.getItem('tracker-interviews')
localStorage.getItem('tracker-session')
```

### Enable Logging
Add console.log statements in:
- useEffect hooks for data changes
- Event handlers for user interactions
- Calculation functions for priority/scoring

### Common Issues
1. **Data not persisting**: Check localStorage quota in DevTools
2. **Slow performance**: Check DevTools Performance tab, look for excessive re-renders
3. **Modal not closing**: Check onClick handlers on overlay
4. **Filter not working**: Verify filter state and useMemo dependencies

## 📊 Performance Notes

- Large datasets (1000+ candidates): May need pagination
- Interview overlap detection: O(n²) algorithm, fine for <1000 interviews
- Priority recalculation: Happens on every render, consider memoization if slow
- localStorage: Browser limit typically 5-10MB (2000+ candidates fit easily)

## 🚀 Deployment

### Build for Production
```bash
npm run build          # Creates dist/ folder
# Upload dist/ contents to web server
```

### Vercel Deployment
- Vercel config files already present (.vercel/)
- Requires: Node 16+, npm/yarn
- Build command: `npm run build`
- Output directory: `dist`

### Environment Variables
- Currently none required
- Application is fully client-side
- If adding backend, create .env file

## 🔐 Security Notes

1. **Password Hashing**: Uses simple hash (NOT cryptographically secure)
   - Suitable only for client-side gating
   - Store real passwords never occur
   - Do NOT use for real authentication systems

2. **Data Privacy**: All data stored locally in browser
   - No data sent to servers
   - User responsible for backup
   - Lost if browser cache cleared

3. **localStorage Limits**: 
   - Typically 5-10MB per origin
   - Shared across all tabs/windows
   - Synchronous API (can block UI)

## 📝 Commit Message Format

Use descriptive commit messages:
```
Type: Brief description

Detailed explanation if needed. Reference what changed and why.

Co-Authored-By: Name <email>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`

Example:
```
feat: Add interview round statistics dashboard

- Calculate pass rate by interview round
- Display average scores (technical, communication)
- Show trends over time with line chart
- Add round filter in interviews view

Co-Authored-By: Claude <noreply@anthropic.com>
```

## 🎓 Learning Resources

### Understanding the Architecture
1. Read `FLOW_DOCUMENTATION.md` for system overview
2. Study `calcPriority()` function for scoring logic
3. Trace component tree starting from CandidateTracker
4. Look at useEffect hooks for data persistence

### Making Changes
1. Plan changes with git branches
2. Test in dev mode before building
3. Check localStorage for data integrity
4. Verify UI doesn't break on mobile

## 🔄 Git Workflow

```bash
# Create feature branch
git checkout -b feature/your-feature

# Make changes and commit
git add .
git commit -m "feat: Description of change"

# Push to remote (when ready to share)
git push origin feature/your-feature

# Create pull request for review
```

## 📦 Repository Naming Suggestions

When pushing to GitHub, consider these naming conventions:

### Recommended Names:
1. **`candidate-tracker`** - Simple, clear, matches project name
2. **`recruitment-pipeline`** - Describes functionality
3. **`gcp-tracker`** - Based on GCP identifier prefix
4. **`hr-pipeline-management`** - Describes use case

### Example GitHub Setup:
```bash
git remote add origin https://github.com/yourusername/candidate-tracker.git
git branch -M main
git push -u origin main
```

## 🤝 Contributing Guidelines

1. Branch naming: `feature/description` or `fix/description`
2. Keep commits atomic and well-described
3. Test before committing
4. Update documentation if changing features
5. Ensure ESLint passes: `npm run lint`

## 📞 Support & Issues

- Check FLOW_DOCUMENTATION.md for architecture
- Review inline comments in candidate-tracker.jsx
- Check browser DevTools console for errors
- Verify localStorage is enabled

---

**Last Updated**: June 2026  
**Version**: 0.0.1  
**Maintained by**: Satish Mudde

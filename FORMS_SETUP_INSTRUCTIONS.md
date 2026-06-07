# Google Forms Setup Instructions

## Option 1: Using Google Apps Script

1. **Open your Google Sheet** that contains the candidate tracker data

2. **Go to Extensions > Apps Script**

3. **Delete any existing code** and paste the contents of `Google_Forms_Setup.js`

4. **Click the save button** (or Ctrl+S)

5. **Run the script**:
   - Click the "Select function" dropdown
   - Choose `createForms`
   - Click the "Run" button (▶)
   - Authorize the script when prompted (choose "Review permissions" > "Advanced" > "Go to (unsafe)" > "Allow")

6. **View the form URLs**:
   - Click "View" > "Logs" to see the created form URLs
   - Or run `getFormUrls()` function to get the URLs

## Option 2: Manual Form Creation

### Candidate Registration Form

Create a new Google Form with these fields:

| Field Name | Type | Required | Options/Format |
|------------|------|----------|----------------|
| Full Name | Short answer | Yes | |
| Email Address | Short answer | Yes | |
| Phone Number | Short answer | No | |
| Source | Multiple choice | Yes | Training, 3rd Party, Direct, Referral, LinkedIn, Job Portal |
| Referred By | Short answer | No | |
| Experience Type | Multiple choice | Yes | Genuine, Fake, Semi Genuine |
| Years of Experience | Short answer | Yes | |
| GCP Certifications | Checkboxes | No | PDE, ACE, PCA, Both PDE & ACE, None |
| Key Skills | Short answer | Yes | |
| Primary Technology | Short answer | Yes | |
| Batch | Short answer | No | |

**Set up response destination:**
- Go to "Responses" tab
- Click "Link to Sheets"
- Select your existing spreadsheet or create new

### Interview Tracker Form

| Field Name | Type | Required | Options/Format |
|------------|------|----------|----------------|
| Candidate ID | Short answer | Yes | GCP-001 format |
| Candidate Name | Short answer | Yes | |
| Interview Round | Multiple choice | Yes | Round 1 - Screening, Round 2 - Technical, Round 3 - Managerial, Round 4 - Client, HR Round, Final Round |
| Interview Date | Date | Yes | |
| Interview Time | Time | No | |
| Company Name | Short answer | Yes | |
| HR Name | Short answer | No | |
| HR Contact Number | Short answer | No | |
| Interview Mode | Multiple choice | Yes | Video, Phone, In-Person |
| Duration (minutes) | Short answer | No | |
| Interview Status | Multiple choice | Yes | Scheduled, Completed, Passed, Failed, Pending, Rescheduled |
| Overall Score | Linear scale | No | 1-10 |
| Technical Score | Linear scale | No | 1-10 |
| Communication Score | Linear scale | No | 1-10 |
| Feedback | Paragraph | No | |
| Questions Asked | Paragraph | No | |
| Next Step | Multiple choice | No | Next Round, Offer Discussion, Rejected, Pending, Withdrawn |
| Follow-up Date | Date | No | |

## Automating Form Responses (Optional)

To automatically process form submissions, add this script:

```javascript
function onFormSubmit(e) {
  // This runs automatically when form is submitted
  // Add your processing logic here
}
```

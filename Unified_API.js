// ==========================================
// GCP CANDIDATE TRACKER - UNIFIED API
// Paste into Apps Script (Extensions > Apps Script)
// ==========================================

function doGet(e) {
  const action = e.parameter.action;
  
  if (action === "all") {
    const data = getAllData();
    return ContentService.createTextOutput(JSON.stringify(data))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  return ContentService.createTextOutput(JSON.stringify({error: "Invalid action"}))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    if (action === "addCandidate") {
      const result = addCandidate(data.candidate);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "updateStage") {
      const result = updateCandidateField(data.id, "Stage", data.stage);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "updateCandidate") {
      const result = updateCandidate(data.id, data.fields);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "addInterview") {
      const result = addInterview(data.interview);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "deleteCandidate") {
      const result = deleteCandidate(data.id);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "restoreCandidate") {
      const result = restoreCandidate(data.id);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === "permanentDeleteCandidate") {
      const result = permanentDeleteCandidate(data.id);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({error: "Invalid action"}))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch(err) {
    console.error("API error:", err);
    return ContentService.createTextOutput(JSON.stringify({error: err.message}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getAllData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const candidates = getCandidates();
  const interviews = getInterviews();
  const deleted = getDeleted();
  
  return {candidates, interviews, deleted};
}

function getCandidates() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Candidates");
  if (!sheet) {
    const sheets = ss.getSheets();
    sheet = sheets.find(s => s.getName().toLowerCase().includes("candidate"));
  }
  if (!sheet) return [];
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  
  const fieldMap = {
    "Candidate Name": "name", 
    "Email address": "email", 
    "Phone": "phone",
    "Source": "source", 
    "Referred By": "referredBy", 
    "Experience Type": "expType",
    "Years of Experience": "yearsExp", 
    "Batch": "batch",
    "Timestamp": "timestamp", 
    "Stage": "stage",
    "Notice Period (Days)": "noticePeriod",
    "If Service Notice Period, Please select last working day": "noticeLWD",
    "Candidate Photo (HD Image)": "photo",
    "Remarks (any PF issues, etc)": "remarks",
    "ID Proof PAN / Aadhar (PAN Preferred)": "idProof",
    "Offer Date": "offerDate", 
    "Company": "company"
  };
  
  return data.map(row => {
    const obj = {};
    headers.forEach((h, i) => {
      const key = fieldMap[h] || h.toLowerCase().replace(/ /g, "");
      obj[key] = row[i];
    });
    return obj;
  }).filter(c => c.name);
}

function getInterviews() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Interviews");
  if (!sheet) {
    const sheets = ss.getSheets();
    sheet = sheets.find(s => s.getName().toLowerCase().includes("interview"));
  }
  if (!sheet) return [];
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getDisplayValues();
  
  const fieldMap = {
    "Candidate Name": "candidateName", "Round": "round",
    "Date": "date", "Time": "time", "Company": "company",
    "Name of HR": "hrName", "HR Number": "hrNumber",
    "Duration": "duration", "Status": "status",
    "Feedback": "feedback", "Questions Asked": "questions",
    "Follow-up Date": "followUpDate", "Timestamp": "timestamp",
    "Interview": "Interview", "Support": "Support",
    "Panel": "panel"
  };
  
  return data.map(row => {
    const obj = {};
    headers.forEach((h, i) => {
      const key = fieldMap[h] || h.toLowerCase().replace(/ /g, "");
      obj[key] = row[i];
    });
    return obj;
  }).filter(i => i.candidateName);
}

function addCandidate(c) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Candidates");
  if (!sheet) return {success: false, error: "Candidates sheet not found"};
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const today = new Date();
  
  const row = headers.map(h => {
    const keyMap = {
      "Candidate Name": c.name || "",
      "Email address": c.email || "",
      "Phone": c.phone || "",
      "Source": c.source || "Training",
      "Referred By": c.referredBy || "",
      "Experience Type": c.expType || "Semi Genuine",
      "Years of Experience": c.yearsExp || 0,
      "Batch": c.batch || "NA",
      "Timestamp": today,
      "Notice Period (Days)": c.noticePeriod || "",
      "Stage": c.stage || "New"
    };
    return keyMap[h] || "";
  });
  
  sheet.appendRow(row);
  return {success: true, id: String(c.phone).trim()};
}

function updateCandidateField(id, field, value) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Candidates");
  if (!sheet) return {success: false, error: "Candidates sheet not found"};
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idCol = headers.indexOf("Phone");
  const fieldCol = headers.indexOf(field);
  
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][idCol]).trim() === String(id).trim() && fieldCol >= 0) {
      sheet.getRange(i + 2, fieldCol + 1).setValue(value);
      return {success: true};
    }
  }
  return {success: false, error: "Candidate ID not found in sheet"};
}

function updateCandidate(id, fields) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Candidates");
  if (!sheet) return {success: false, error: "Candidates sheet not found"};
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idCol = headers.indexOf("Phone");
  
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  
  const fieldMap = {
    "Candidate Name": "name", 
    "Email address": "email", 
    "Phone": "phone",
    "Source": "source", 
    "Referred By": "referredBy", 
    "Experience Type": "expType",
    "Years of Experience": "yearsExp", 
    "Batch": "batch",
    "Timestamp": "timestamp", 
    "Stage": "stage",
    "Notice Period (Days)": "noticePeriod",
    "If Service Notice Period, Please select last working day": "noticeLWD",
    "Candidate Photo (HD Image)": "photo",
    "Remarks (any PF issues, etc)": "remarks",
    "ID Proof PAN / Aadhar (PAN Preferred)": "idProof",
    "Offer Date": "offerDate", 
    "Company": "company"
  };
  
  const reverseMap = {};
  Object.keys(fieldMap).forEach(k => reverseMap[fieldMap[k]] = k);
  
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][idCol]).trim() === String(id).trim()) {
      Object.keys(fields).forEach(key => {
        const headerName = reverseMap[key] || key;
        const col = headers.indexOf(headerName);
        if (col >= 0) sheet.getRange(i + 2, col + 1).setValue(fields[key]);
      });
      return {success: true};
    }
  }
  return {success: false, error: "Candidate ID not found in sheet"};
}

// Helper: normalize any date string to YYYY-MM-DD for reliable comparison
function normalizeDateToYMD(dateStr) {
  if (!dateStr) return "";
  var s = String(dateStr).trim();
  // Strip time portion from ISO or full timestamps
  if (s.includes("T")) s = s.split("T")[0];
  // Remove any time portion after a space (e.g. "08/05/2026 12:00:00")
  if (s.includes(" ")) s = s.split(" ")[0];
  var parts = s.split(/[\/\-]/);
  if (parts.length === 3) {
    // DD/MM/YYYY or DD-MM-YYYY
    if (parts[2].length === 4) {
      return parts[2] + "-" + parts[1].padStart(2, "0") + "-" + parts[0].padStart(2, "0");
    }
    // YYYY-MM-DD already
    if (parts[0].length === 4) {
      return parts[0] + "-" + parts[1].padStart(2, "0") + "-" + parts[2].padStart(2, "0");
    }
  }
  // Last resort: try JS Date parsing
  try {
    var d = new Date(s);
    if (!isNaN(d.getTime())) {
      var mm = String(d.getMonth() + 1).padStart(2, "0");
      var dd = String(d.getDate()).padStart(2, "0");
      return d.getFullYear() + "-" + mm + "-" + dd;
    }
  } catch(e) {}
  return s;
}

// Helper: normalize time to HH:MM string (strips 1899 date artifacts)
function normalizeTime(timeStr) {
  if (!timeStr) return "";
  var s = String(timeStr).trim();
  // Handle "1899-12-30T22:00:00.000Z" or similar artifacts
  if (s.includes("1899") || s.includes("T")) {
    var tPart = s.includes("T") ? s.split("T")[1] : s;
    var hm = tPart.split(":");
    if (hm.length >= 2) return hm[0].padStart(2, "0") + ":" + hm[1].padStart(2, "0");
  }
  // Handle "12:00:00" → "12:00"
  var parts = s.split(":");
  if (parts.length >= 2) return parts[0].padStart(2, "0") + ":" + parts[1].padStart(2, "0");
  return s;
}

function addInterview(interview) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Interviews");
  if (!sheet) sheet = ss.getSheetByName("Interview");
  if (!sheet) return {success: false, error: "Interviews sheet not found"};
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
  
  const candCol = headers.indexOf("candidate name");
  const roundCol = headers.indexOf("round");
  const dateCol  = headers.indexOf("date");
  const compCol  = headers.indexOf("company");
  const statusCol = headers.indexOf("status");
  const interviewCol = headers.indexOf("interview");
  const supportCol = headers.indexOf("support");
  const panelCol = headers.indexOf("panel");
  
  // Normalize the incoming date for comparison
  const incomingDateNorm = normalizeDateToYMD(interview.date);
  
  if (candCol >= 0 && statusCol >= 0) {
    const data = sheet.getRange(2, 1, Math.max(1, sheet.getLastRow() - 1), sheet.getLastColumn()).getDisplayValues();
    for (let i = 0; i < data.length; i++) {
      const nameMatch = String(data[i][candCol]).trim().toLowerCase() === String(interview.candidateName || "").trim().toLowerCase();
      const roundMatch = roundCol < 0 || String(data[i][roundCol]).trim() === String(interview.round || "").trim();
      
      // Normalize both dates to YYYY-MM-DD before comparing
      const sheetDateNorm = normalizeDateToYMD(data[i][dateCol]);
      const dateMatch = dateCol < 0 || sheetDateNorm === incomingDateNorm;
      
      const compMatch = compCol < 0 || String(data[i][compCol]).trim().toLowerCase() === String(interview.company || "").trim().toLowerCase();

      if (nameMatch && roundMatch && dateMatch && compMatch) {
        sheet.getRange(i + 2, statusCol + 1).setValue(interview.status);
        if (interviewCol >= 0 && interview.Interview !== undefined) {
          sheet.getRange(i + 2, interviewCol + 1).setValue(interview.Interview);
        }
        if (supportCol >= 0 && interview.Support !== undefined) {
          sheet.getRange(i + 2, supportCol + 1).setValue(interview.Support);
        }
        if (panelCol >= 0 && interview.panel !== undefined) {
          sheet.getRange(i + 2, panelCol + 1).setValue(interview.panel);
        }
        return {success: true, id: "UPDATED", action: "updated"};
      }
    }
  }

  // Not found (or missing columns) -> Add as normal
  const lastRow = sheet.getLastRow();
  const id = "INT-" + String(lastRow).padStart(4, "0");
  
  // Format timestamp as a clean string (not a Date object) to prevent Sheets auto-formatting
  const now = new Date();
  const tsString = Utilities.formatDate(now, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
  
  // Ensure date and time are clean strings
  const cleanDate = normalizeDateToYMD(interview.date) || Utilities.formatDate(now, Session.getScriptTimeZone(), "dd/MM/yyyy");
  const cleanTime = normalizeTime(interview.time) || "10:00";
  
  const originalHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = originalHeaders.map(h => {
    const headerStr = String(h).trim().toLowerCase();
    const keyMap = {
      "candidate name": interview.candidateName || "",
      "round": interview.round || "Round 1 - Screening",
      "date": cleanDate,
      "time": cleanTime,
      "company": interview.company || "",
      "name of hr": interview.hrName || "",
      "hr number": interview.hrNumber || "",
      "duration": interview.duration || "60",
      "status": interview.status || "Scheduled",
      "feedback": interview.feedback || "",
      "questions asked": interview.questions || "",
      "follow-up date": interview.followUpDate || "",
      "interview": interview.Interview || "",
      "support": interview.Support || "",
      "panel": interview.panel || "",
      "timestamp": tsString
    };
    return keyMap[headerStr] !== undefined ? keyMap[headerStr] : "";
  });
  
  sheet.appendRow(row);
  return {success: true, id: id, action: "appended"};
}

function deleteCandidate(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Candidates");
  if (!sheet) return {success: false, error: "Candidates sheet not found"};
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const finalIdCol = headers.indexOf("Phone");
  if (finalIdCol < 0) return {success: false, error: "Phone column not found"};
  
  // Get or create Deleted sheet
  let deletedSheet = ss.getSheetByName("Deleted");
  if (!deletedSheet) {
    deletedSheet = ss.insertSheet("Deleted");
    deletedSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][finalIdCol]).trim() === String(id).trim()) {
      // Copy row to Deleted sheet
      const rowData = data[i];
      deletedSheet.appendRow(rowData);
      // Remove from Candidates
      sheet.deleteRow(i + 2);
      break;
    }
  }
  return {success: true};
}

function getDeleted() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Deleted");
  if (!sheet) return [];
  if (sheet.getLastRow() < 2) return [];
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  
  const fieldMap = {
    "Candidate Name": "name", 
    "Email address": "email", 
    "Phone": "phone",
    "Source": "source", 
    "Referred By": "referredBy", 
    "Experience Type": "expType",
    "Years of Experience": "yearsExp", 
    "Batch": "batch",
    "Timestamp": "timestamp", 
    "Stage": "stage",
    "Notice Period (Days)": "noticePeriod",
    "If Service Notice Period, Please select last working day": "noticeLWD",
    "Candidate Photo (HD Image)": "photo",
    "Remarks (any PF issues, etc)": "remarks",
    "ID Proof PAN / Aadhar (PAN Preferred)": "idProof",
    "Offer Date": "offerDate", 
    "Company": "company"
  };
  
  return data.map(row => {
    const obj = {};
    headers.forEach((h, i) => {
      const key = fieldMap[h] || h.toLowerCase().replace(/ /g, "");
      obj[key] = row[i];
    });
    return obj;
  }).filter(c => c.name);
}

function restoreCandidate(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const deletedSheet = ss.getSheetByName("Deleted");
  if (!deletedSheet) return {success: false, error: "Deleted sheet not found"};
  if (deletedSheet.getLastRow() < 2) return {success: false, error: "No deleted candidates"};
  
  const candidatesSheet = ss.getSheetByName("Candidates");
  if (!candidatesSheet) return {success: false, error: "Candidates sheet not found"};
  
  const headers = deletedSheet.getRange(1, 1, 1, deletedSheet.getLastColumn()).getValues()[0];
  const idCol = headers.indexOf("Phone");
  if (idCol < 0) return {success: false, error: "Phone column not found"};
  
  const data = deletedSheet.getRange(2, 1, deletedSheet.getLastRow() - 1, deletedSheet.getLastColumn()).getValues();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][idCol]).trim() === String(id).trim()) {
      // Copy row back to Candidates
      candidatesSheet.appendRow(data[i]);
      // Remove from Deleted
      deletedSheet.deleteRow(i + 2);
      return {success: true, action: "restored"};
    }
  }
  return {success: false, error: "Candidate not found in Deleted sheet"};
}

function permanentDeleteCandidate(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const deletedSheet = ss.getSheetByName("Deleted");
  if (!deletedSheet) return {success: false, error: "Deleted sheet not found"};
  if (deletedSheet.getLastRow() < 2) return {success: false, error: "No deleted candidates"};
  
  const headers = deletedSheet.getRange(1, 1, 1, deletedSheet.getLastColumn()).getValues()[0];
  const idCol = headers.indexOf("Phone");
  if (idCol < 0) return {success: false, error: "Phone column not found"};
  
  const data = deletedSheet.getRange(2, 1, deletedSheet.getLastRow() - 1, deletedSheet.getLastColumn()).getValues();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][idCol]).trim() === String(id).trim()) {
      deletedSheet.deleteRow(i + 2);
      return {success: true, action: "permanently_deleted"};
    }
  }
  return {success: false, error: "Candidate not found in Deleted sheet"};
}

// ==========================================
// DAILY DIGEST
// ==========================================

function sendDailyDigest() {
  const data = getAllData();
  const candidates = data.candidates || [];
  const interviews = data.interviews || [];
  
  const upcoming = interviews.filter(i => i.status === "Scheduled").length;
  const completed = interviews.filter(i => i.status === "Completed" || i.status === "Passed").length;
  
  let message = "GCP Candidate Tracker - Daily Digest\n\n";
  message += "Total Candidates: " + candidates.length + "\n";
  message += "Scheduled Interviews: " + upcoming + "\n";
  message += "Completed Interviews: " + completed + "\n";
  
  try {
    const configSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Config");
    if (configSheet) {
      const email = configSheet.getRange("B2").getValue();
      if (email && email.includes("@")) {
        GmailApp.sendEmail(email, "GCP Tracker - Daily Digest", message);
      }
    }
  } catch(e) {}
}

// ==========================================
// SETUP TRIGGER
// ==========================================

function setupTriggers() {
  ScriptApp.newTrigger("sendDailyDigest")
    .timeBased()
    .atHour(8)
    .everyDays(1)
    .create();
}

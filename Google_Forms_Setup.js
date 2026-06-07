// ==========================================
// GCP CANDIDATE TRACKER - GOOGLE FORMS SETUP
// Run this script to create Google Forms
// ==========================================

function createForms() {
  const formProps = PropertiesService.getDocumentProperties();
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  
  const candidateForm = createCandidateRegistrationForm(spreadsheet);
  formProps.setProperty('CANDIDATE_FORM_URL', candidateForm.getPublishedUrl());
  Logger.log('Candidate Form URL: ' + candidateForm.getPublishedUrl());
  
  const interviewForm = createInterviewTrackerForm(spreadsheet);
  formProps.setProperty('INTERVIEW_FORM_URL', interviewForm.getPublishedUrl());
  Logger.log('Interview Form URL: ' + interviewForm.getPublishedUrl());
  
  return {
    candidateFormUrl: candidateForm.getPublishedUrl(),
    interviewFormUrl: interviewForm.getPublishedUrl()
  };
}

function createCandidateRegistrationForm(spreadsheet) {
  const form = FormApp.create('GCP Candidate Registration');
  form.setTitle('GCP Candidate Registration');
  form.setDescription('Register new candidates for GCP placement process');
  form.setConfirmationMessage('Thank you! Candidate has been registered successfully.');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, spreadsheet.getId());
  
  // Name
  const nameItem = form.addTextItem();
  nameItem.setTitle('Name');
  nameItem.setHelpText('Enter candidate full name');
  nameItem.setRequired(true);
  
  // Email
  const emailItem = form.addTextItem();
  emailItem.setTitle('Email');
  emailItem.setHelpText('Enter valid email address');
  emailItem.setRequired(true);
  
  // Phone
  const phoneItem = form.addTextItem();
  phoneItem.setTitle('Phone');
  phoneItem.setHelpText('Enter 10-digit mobile number');
  phoneItem.setRequired(false);
  
  // Source
  const sourceChoices = ['Training', '3rd Party', 'Direct', 'Referral', 'LinkedIn', 'Job Portal'];
  const sourceItem = form.addListItem();
  sourceItem.setTitle('Source');
  sourceItem.setHelpText('How did you find this candidate?');
  sourceItem.setChoiceValues(sourceChoices);
  sourceItem.setRequired(true);
  
  // Referred By
  const refItem = form.addTextItem();
  refItem.setTitle('Referred By');
  refItem.setHelpText('Name of person who referred (if any)');
  refItem.setRequired(false);
  
  // Experience Type
  const expTypeChoices = ['Genuine', 'Fake', 'Semi Genuine'];
  const expItem = form.addListItem();
  expItem.setTitle('Experience Type');
  expItem.setChoiceValues(expTypeChoices);
  expItem.setRequired(true);
  
  // Years of Experience
  const yearsItem = form.addTextItem();
  yearsItem.setTitle('Years of Experience');
  yearsItem.setHelpText('Total work experience in years');
  yearsItem.setRequired(true);
  
  // GCP Certifications
  const certChoices = ['PDE', 'ACE', 'PCA', 'Both PDE & ACE', 'None'];
  const certItem = form.addCheckboxItem();
  certItem.setTitle('GCP Certifications');
  certItem.setChoiceValues(certChoices);
  certItem.setRequired(false);
  
  // Key Skills
  const skillsItem = form.addTextItem();
  skillsItem.setTitle('Key Skills');
  skillsItem.setHelpText('Comma separated skills (e.g., BigQuery, Python, SQL)');
  skillsItem.setRequired(true);
  
  // Technology
  const techItem = form.addTextItem();
  techItem.setTitle('Technology');
  techItem.setHelpText('Main technology domain (e.g., GCP, Azure, AWS)');
  techItem.setRequired(true);
  
  // Batch
  const batchItem = form.addTextItem();
  batchItem.setTitle('Batch');
  batchItem.setHelpText('Training batch number (e.g., 7, 8, 9)');
  batchItem.setRequired(false);
  
  return form;
}

function createInterviewTrackerForm(spreadsheet) {
  const form = FormApp.create('GCP Interview Tracker');
  form.setTitle('GCP Interview Tracker');
  form.setDescription('Track interview rounds and feedback');
  form.setConfirmationMessage('Thank you! Interview details have been recorded.');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, spreadsheet.getId());
  
  // Candidate ID
  const candIdItem = form.addTextItem();
  candIdItem.setTitle('Candidate ID');
  candIdItem.setHelpText('Enter Candidate ID (e.g., GCP-001)');
  candIdItem.setRequired(true);
  
  // Candidate Name
  const candNameItem = form.addTextItem();
  candNameItem.setTitle('Candidate Name');
  candNameItem.setHelpText('Enter candidate full name');
  candNameItem.setRequired(true);
  
  // Round
  const roundChoices = ['Round 1 - Screening', 'Round 2 - Technical', 'Round 3 - Managerial', 'Round 4 - Client', 'HR Round', 'Final Round'];
  const roundItem = form.addListItem();
  roundItem.setTitle('Round');
  roundItem.setChoiceValues(roundChoices);
  roundItem.setRequired(true);
  
  // Date
  const dateItem = form.addDateItem();
  dateItem.setTitle('Date');
  dateItem.setRequired(true);
  
  // Time
  const timeItem = form.addTimeItem();
  timeItem.setTitle('Time');
  timeItem.setRequired(false);
  
  // Company
  const compItem = form.addTextItem();
  compItem.setTitle('Company');
  compItem.setHelpText('Name of the company');
  compItem.setRequired(true);
  
  // Name of HR
  const hrNameItem = form.addTextItem();
  hrNameItem.setTitle('Name of HR');
  hrNameItem.setRequired(false);
  
  // HR Number
  const hrNumItem = form.addTextItem();
  hrNumItem.setTitle('HR Number');
  hrNumItem.setRequired(false);
  
  // Interview Mode
  const modeChoices = ['Video', 'Phone', 'In-Person'];
  const modeItem = form.addListItem();
  modeItem.setTitle('Interview Mode');
  modeItem.setChoiceValues(modeChoices);
  modeItem.setRequired(true);
  
  // Duration
  const durItem = form.addTextItem();
  durItem.setTitle('Duration');
  durItem.setHelpText('Duration in minutes');
  durItem.setRequired(false);
  
  // Status
  const statusChoices = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Pending', 'Rescheduled'];
  const statusItem = form.addListItem();
  statusItem.setTitle('Status');
  statusItem.setChoiceValues(statusChoices);
  statusItem.setRequired(true);
  
  // Overall Score
  const overallItem = form.addScaleItem();
  overallItem.setTitle('Overall Score');
  overallItem.setHelpText('1 = Poor, 10 = Excellent');
  overallItem.setBounds(1, 10);
  overallItem.setRequired(false);
  
  // Technical Score
  const techItem = form.addScaleItem();
  techItem.setTitle('Technical Score');
  techItem.setHelpText('1 = Poor, 10 = Excellent');
  techItem.setBounds(1, 10);
  techItem.setRequired(false);
  
  // Communication Score
  const commItem = form.addScaleItem();
  commItem.setTitle('Communication Score');
  commItem.setHelpText('1 = Poor, 10 = Excellent');
  commItem.setBounds(1, 10);
  commItem.setRequired(false);
  
  // Feedback
  const fbItem = form.addParagraphTextItem();
  fbItem.setTitle('Feedback');
  fbItem.setRequired(false);
  
  // Questions Asked
  const qItem = form.addParagraphTextItem();
  qItem.setTitle('Questions Asked');
  qItem.setRequired(false);
  
  // Next Step
  const nextStepChoices = ['Next Round', 'Offer Discussion', 'Rejected', 'Pending', 'Withdrawn'];
  const nextItem = form.addListItem();
  nextItem.setTitle('Next Step');
  nextItem.setChoiceValues(nextStepChoices);
  nextItem.setRequired(false);
  
  // Follow-up Date
  const followItem = form.addDateItem();
  followItem.setTitle('Follow-up Date');
  followItem.setRequired(false);
  
  return form;
}

// ==========================================
// GET FORM URLs
// ==========================================

function getFormUrls() {
  const props = PropertiesService.getDocumentProperties();
  return {
    candidateForm: props.getProperty('CANDIDATE_FORM_URL'),
    interviewForm: props.getProperty('INTERVIEW_FORM_URL')
  };
}

// ==========================================
// FORM SUBMISSION HANDLERS
// ==========================================

function onCandidateFormSubmit(e) {
  const responses = e.response.getItemResponses();
  const candidate = {};
  
  responses.forEach(response => {
    const title = response.getItem().getTitle();
    const value = response.getResponse();
    candidate[title] = value;
  });
  
  addCandidate(candidate);
}

function onInterviewFormSubmit(e) {
  const responses = e.response.getItemResponses();
  const interview = {};
  
  responses.forEach(response => {
    const title = response.getItem().getTitle();
    const value = response.getResponse();
    interview[title] = value;
  });
  
  addInterview(interview);
}

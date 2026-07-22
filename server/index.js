import express from 'express';
import cors from 'cors';
import db from './db.js';
import { startScheduler, stopScheduler, getSchedulerStatus, processPendingEmails } from './scheduler.js';

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// ----------------------------------------------------
// 1. FIELDS & OPTIONS APIs (tblField & tblFieldOption)
// ----------------------------------------------------

// Get all pre-configured fields with their options
app.get('/api/fields', (req, res) => {
  try {
    const fields = db.prepare('SELECT * FROM tblField').all();
    const options = db.prepare('SELECT * FROM tblFieldOption').all();

    const fieldsWithOptions = fields.map(field => {
      const fieldOpts = options.filter(opt => opt.FieldId === field.FieldId);
      return {
        ...field,
        options: fieldOpts.map(o => o.OptionTitle)
      };
    });

    res.json({ success: true, fields: fieldsWithOptions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add a custom field to tblField & tblFieldOption
app.post('/api/fields', (req, res) => {
  try {
    const { fieldName, inputType, options } = req.body;
    if (!fieldName || !inputType) {
      return res.status(400).json({ success: false, error: 'FieldName and InputType are required' });
    }

    const insertField = db.prepare('INSERT INTO tblField (FieldName, InputType) VALUES (?, ?)');
    const result = insertField.run(fieldName, inputType);
    const fieldId = result.lastInsertRowid;

    if (Array.isArray(options) && options.length > 0) {
      const insertOption = db.prepare('INSERT INTO tblFieldOption (FieldId, OptionTitle) VALUES (?, ?)');
      for (const opt of options) {
        if (opt.trim()) {
          insertOption.run(fieldId, opt.trim());
        }
      }
    }

    res.json({ success: true, fieldId, message: 'Field added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// ----------------------------------------------------
// 2. FORMS APIs (tblForm & tblFormField)
// ----------------------------------------------------

// Get all forms
app.get('/api/forms', (req, res) => {
  try {
    const forms = db.prepare(`
      SELECT f.FormId, f.FormName, f.CreatedAt, f.UpdatedAt,
        (SELECT COUNT(*) FROM tblFormField ff WHERE ff.FormId = f.FormId) as FieldCount,
        (SELECT COUNT(*) FROM tblFormData fd WHERE fd.FormId = f.FormId) as SubmissionCount
      FROM tblForm f
      ORDER BY f.FormId DESC
    `).all();

    res.json({ success: true, forms });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single form details with mapped fields
app.get('/api/forms/:id', (req, res) => {
  try {
    const formId = req.params.id;
    const form = db.prepare('SELECT * FROM tblForm WHERE FormId = ?').get(formId);
    if (!form) {
      return res.status(404).json({ success: false, error: 'Form not found' });
    }

    const formFields = db.prepare(`
      SELECT ff.FormFieldId, ff.FormId, ff.FieldId, ff.IsRequired, ff.SortOrder,
             f.FieldName, f.InputType
      FROM tblFormField ff
      JOIN tblField f ON ff.FieldId = f.FieldId
      WHERE ff.FormId = ?
      ORDER BY ff.SortOrder ASC, ff.FormFieldId ASC
    `).all(formId);

    const allOptions = db.prepare('SELECT * FROM tblFieldOption').all();

    const fieldsWithOptions = formFields.map(ff => {
      const options = allOptions.filter(o => o.FieldId === ff.FieldId).map(o => o.OptionTitle);
      return {
        ...ff,
        IsRequired: Boolean(ff.IsRequired),
        options
      };
    });

    res.json({
      success: true,
      form: {
        ...form,
        fields: fieldsWithOptions
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create new form
app.post('/api/forms', (req, res) => {
  try {
    const { formName, fields } = req.body;
    if (!formName || !formName.trim()) {
      return res.status(400).json({ success: false, error: 'Form name is required' });
    }

    const insertForm = db.prepare('INSERT INTO tblForm (FormName) VALUES (?)');
    const result = insertForm.run(formName.trim());
    const formId = result.lastInsertRowid;

    if (Array.isArray(fields) && fields.length > 0) {
      const insertFF = db.prepare('INSERT INTO tblFormField (FormId, FieldId, IsRequired, SortOrder) VALUES (?, ?, ?, ?)');
      fields.forEach((f, idx) => {
        insertFF.run(formId, f.FieldId, f.IsRequired ? 1 : 0, idx + 1);
      });
    }

    res.json({ success: true, formId, message: 'Form created successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update existing form
app.put('/api/forms/:id', (req, res) => {
  try {
    const formId = req.params.id;
    const { formName, fields } = req.body;

    if (!formName || !formName.trim()) {
      return res.status(400).json({ success: false, error: 'Form name is required' });
    }

    db.prepare('UPDATE tblForm SET FormName = ?, UpdatedAt = CURRENT_TIMESTAMP WHERE FormId = ?').run(formName.trim(), formId);

    // Replace form fields
    db.prepare('DELETE FROM tblFormField WHERE FormId = ?').run(formId);

    if (Array.isArray(fields) && fields.length > 0) {
      const insertFF = db.prepare('INSERT INTO tblFormField (FormId, FieldId, IsRequired, SortOrder) VALUES (?, ?, ?, ?)');
      fields.forEach((f, idx) => {
        insertFF.run(formId, f.FieldId, f.IsRequired ? 1 : 0, idx + 1);
      });
    }

    res.json({ success: true, message: 'Form updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete form
app.delete('/api/forms/:id', (req, res) => {
  try {
    const formId = req.params.id;
    db.prepare('DELETE FROM tblForm WHERE FormId = ?').run(formId);
    res.json({ success: true, message: 'Form deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// ----------------------------------------------------
// 3. FORM SUBMISSION & EMAIL LOG (tblFormData & tblEmailLog)
// ----------------------------------------------------

app.post('/api/forms/:id/submit', (req, res) => {
  try {
    const formId = req.params.id;
    const { submissionData } = req.body;

    if (!submissionData || typeof submissionData !== 'object') {
      return res.status(400).json({ success: false, error: 'Invalid submission data' });
    }

    // Save in tblFormData
    const insertData = db.prepare('INSERT INTO tblFormData (FormId, SubmissionData) VALUES (?, ?)');
    const dataRes = insertData.run(formId, JSON.stringify(submissionData));

    // Extract Name and Email from submission data for tblEmailLog
    let name = 'Anonymous User';
    let email = 'user@example.com';

    // Search keys case-insensitively for Name and Email
    Object.entries(submissionData).forEach(([key, val]) => {
      const lowerKey = key.toLowerCase();
      if ((lowerKey.includes('name') || lowerKey.includes('full name')) && typeof val === 'string' && val.trim()) {
        name = val.trim();
      }
      if (lowerKey.includes('email') && typeof val === 'string' && val.trim()) {
        email = val.trim();
      }
    });

    // Save in tblEmailLog (Name, Email, IsSent = 0)
    const insertEmailLog = db.prepare('INSERT INTO tblEmailLog (Name, Email, IsSent, FormId) VALUES (?, ?, 0, ?)');
    const emailRes = insertEmailLog.run(name, email, formId);

    res.json({
      success: true,
      submissionId: dataRes.lastInsertRowid,
      emailLogId: emailRes.lastInsertRowid,
      message: 'Form submitted successfully. Email log created.'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Fetch report data for a form
app.get('/api/forms/:id/report', (req, res) => {
  try {
    const formId = req.params.id;
    const submissions = db.prepare('SELECT * FROM tblFormData WHERE FormId = ? ORDER BY SubmittedAt DESC').all(formId);

    const parsedSubmissions = submissions.map(sub => ({
      FormDataId: sub.FormDataId,
      FormId: sub.FormId,
      SubmittedAt: sub.SubmittedAt,
      data: JSON.parse(sub.SubmissionData)
    }));

    res.json({ success: true, submissions: parsedSubmissions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// ----------------------------------------------------
// 4. EMAIL LOGS & SCHEDULER APIs
// ----------------------------------------------------

app.get('/api/email-logs', (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT el.*, f.FormName 
      FROM tblEmailLog el
      LEFT JOIN tblForm f ON el.FormId = f.FormId
      ORDER BY el.Id DESC
    `).all();

    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/scheduler/status', (req, res) => {
  try {
    const status = getSchedulerStatus();
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/scheduler/trigger', (req, res) => {
  try {
    processPendingEmails();
    const status = getSchedulerStatus();
    res.json({ success: true, message: 'Scheduler triggered manually', status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Start background email scheduler (runs every 15s)
startScheduler(15000);

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

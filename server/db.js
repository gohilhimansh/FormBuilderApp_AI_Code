import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Initialize Tables
function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tblField (
      FieldId INTEGER PRIMARY KEY AUTOINCREMENT,
      FieldName TEXT NOT NULL,
      InputType TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tblFieldOption (
      FieldOptionId INTEGER PRIMARY KEY AUTOINCREMENT,
      FieldId INTEGER NOT NULL,
      OptionTitle TEXT NOT NULL,
      FOREIGN KEY (FieldId) REFERENCES tblField(FieldId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tblForm (
      FormId INTEGER PRIMARY KEY AUTOINCREMENT,
      FormName TEXT NOT NULL,
      CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tblFormField (
      FormFieldId INTEGER PRIMARY KEY AUTOINCREMENT,
      FormId INTEGER NOT NULL,
      FieldId INTEGER NOT NULL,
      IsRequired INTEGER DEFAULT 0,
      SortOrder INTEGER DEFAULT 0,
      FOREIGN KEY (FormId) REFERENCES tblForm(FormId) ON DELETE CASCADE,
      FOREIGN KEY (FieldId) REFERENCES tblField(FieldId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tblFormData (
      FormDataId INTEGER PRIMARY KEY AUTOINCREMENT,
      FormId INTEGER NOT NULL,
      SubmissionData TEXT NOT NULL,
      SubmittedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (FormId) REFERENCES tblForm(FormId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tblEmailLog (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NOT NULL,
      Email TEXT NOT NULL,
      IsSent INTEGER DEFAULT 0,
      SentAt DATETIME,
      FormId INTEGER,
      CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed tblField and tblFieldOption if empty
  const fieldCount = db.prepare('SELECT COUNT(*) as count FROM tblField').get().count;
  if (fieldCount === 0) {
    seedData();
  }
}

function seedData() {
  console.log('Seeding sample records into tblField and tblFieldOption...');

  const insertField = db.prepare('INSERT INTO tblField (FieldName, InputType) VALUES (?, ?)');
  const insertOption = db.prepare('INSERT INTO tblFieldOption (FieldId, OptionTitle) VALUES (?, ?)');

  const fieldsData = [
    { name: 'Full Name', type: 'Text' },
    { name: 'Email Address', type: 'Email' },
    { name: 'Gender', type: 'Radio', options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
    { name: 'Country', type: 'Dropdown', options: ['United States', 'India', 'United Kingdom', 'Canada', 'Germany', 'Australia'] },
    { name: 'Age', type: 'Number' },
    { name: 'Date of Birth', type: 'Date' },
    { name: 'Subscribe to Newsletter', type: 'Checkbox', options: ['Daily Updates', 'Weekly Summary', 'Product Releases'] },
    { name: 'Role / Designation', type: 'Dropdown', options: ['Software Engineer', 'Product Manager', 'UI/UX Designer', 'Data Analyst', 'Other'] },
    { name: 'Feedback & Notes', type: 'TextArea' },
    { name: 'Agreed to Terms', type: 'Checkbox', options: ['I accept the Privacy Policy and Terms of Service'] }
  ];

  for (const item of fieldsData) {
    const res = insertField.run(item.name, item.type);
    const fieldId = res.lastInsertRowid;

    if (item.options && item.options.length > 0) {
      for (const opt of item.options) {
        insertOption.run(fieldId, opt);
      }
    }
  }

  // Create a default sample form as well if no form exists
  const formCount = db.prepare('SELECT COUNT(*) as count FROM tblForm').get().count;
  if (formCount === 0) {
    const insertForm = db.prepare('INSERT INTO tblForm (FormName) VALUES (?)');
    const insertFF = db.prepare('INSERT INTO tblFormField (FormId, FieldId, IsRequired, SortOrder) VALUES (?, ?, ?, ?)');

    const fRes = insertForm.run('Customer Feedback Form');
    const formId = fRes.lastInsertRowid;

    // Attach Full Name (Field 1, req), Email Address (Field 2, req), Gender (Field 3), Country (Field 4), Feedback & Notes (Field 9)
    insertFF.run(formId, 1, 1, 1);
    insertFF.run(formId, 2, 1, 2);
    insertFF.run(formId, 3, 0, 3);
    insertFF.run(formId, 4, 0, 4);
    insertFF.run(formId, 9, 0, 5);
  }

  console.log('Database seeded successfully.');
}

initDb();

export default db;

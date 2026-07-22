import React, { useState, useEffect } from 'react';
import { 
  Plus, FormInput, FileText, BarChart3, Mail, RefreshCw, 
  Trash2, Edit3, CheckCircle2, AlertCircle, Clock, X, ArrowLeft, Send
} from 'lucide-react';

export default function App() {
  // Navigation Tabs: 'list', 'builder', 'filler', 'reports', 'emails'
  const [activeTab, setActiveTab] = useState('list');

  // Master Data
  const [dbFields, setDbFields] = useState([]);
  const [forms, setForms] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [schedulerStatus, setSchedulerStatus] = useState(null);

  // Form Builder State
  const [editingFormId, setEditingFormId] = useState(null);
  const [formName, setFormName] = useState('');
  const [selectedFormFields, setSelectedFormFields] = useState([]); // Array of { FieldId, FieldName, InputType, IsRequired, options }

  // Modal State for "Add Form Field" Popup
  const [isAddFieldModalOpen, setIsAddFieldModalOpen] = useState(false);
  const [popupSelectedFieldId, setPopupSelectedFieldId] = useState('');
  const [popupIsRequired, setPopupIsRequired] = useState(false);

  // Form Filler State
  const [fillingForm, setFillingForm] = useState(null); // Form object to fill
  const [formDataValues, setFormDataValues] = useState({}); // { [FieldName]: value }
  const [validationErrors, setValidationErrors] = useState({});
  const [formSubmittedSuccess, setFormSubmittedSuccess] = useState(false);

  // Reports State
  const [reportSelectedFormId, setReportSelectedFormId] = useState('');
  const [reportSubmissions, setReportSubmissions] = useState([]);

  // Create Custom Field Modal
  const [isCreateFieldModalOpen, setIsCreateFieldModalOpen] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('Text');
  const [newFieldOptions, setNewFieldOptions] = useState('');

  // Notifications / Feedback
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // --------------------------------------------------
  // Initial Data Loading
  // --------------------------------------------------
  useEffect(() => {
    fetchDbFields();
    fetchForms();
    fetchEmailLogs();
    fetchSchedulerStatus();

    // Auto-refresh scheduler status & email logs every 5s
    const timer = setInterval(() => {
      fetchEmailLogs();
      fetchSchedulerStatus();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const fetchDbFields = async () => {
    try {
      const res = await fetch('/api/fields');
      const data = await res.json();
      if (data.success) {
        setDbFields(data.fields);
        if (data.fields.length > 0 && !popupSelectedFieldId) {
          setPopupSelectedFieldId(data.fields[0].FieldId.toString());
        }
      }
    } catch (err) {
      console.error('Failed to fetch tblField:', err);
    }
  };

  const fetchForms = async () => {
    try {
      const res = await fetch('/api/forms');
      const data = await res.json();
      if (data.success) {
        setForms(data.forms);
      }
    } catch (err) {
      console.error('Failed to fetch forms:', err);
    }
  };

  const fetchEmailLogs = async () => {
    try {
      const res = await fetch('/api/email-logs');
      const data = await res.json();
      if (data.success) {
        setEmailLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch email logs:', err);
    }
  };

  const fetchSchedulerStatus = async () => {
    try {
      const res = await fetch('/api/scheduler/status');
      const data = await res.json();
      if (data.success) {
        setSchedulerStatus(data.status);
      }
    } catch (err) {
      console.error('Failed to fetch scheduler status:', err);
    }
  };

  // --------------------------------------------------
  // Form Builder Actions
  // --------------------------------------------------
  const handleOpenCreateForm = () => {
    setEditingFormId(null);
    setFormName('');
    setSelectedFormFields([]);
    setActiveTab('builder');
  };

  const handleEditForm = async (formId) => {
    try {
      const res = await fetch(`/api/forms/${formId}`);
      const data = await res.json();
      if (data.success) {
        setEditingFormId(formId);
        setFormName(data.form.FormName);
        setSelectedFormFields(data.form.fields);
        setActiveTab('builder');
      }
    } catch (err) {
      console.error('Failed to fetch form details:', err);
    }
  };

  const handleDeleteForm = async (formId) => {
    if (!window.confirm('Are you sure you want to delete this form?')) return;
    try {
      const res = await fetch(`/api/forms/${formId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('Form deleted successfully');
        fetchForms();
      }
    } catch (err) {
      console.error('Failed to delete form:', err);
    }
  };

  const handleAddFormFieldFromPopup = () => {
    if (!popupSelectedFieldId) return;

    const masterField = dbFields.find(f => f.FieldId.toString() === popupSelectedFieldId.toString());
    if (!masterField) return;

    const newFieldObj = {
      FieldId: masterField.FieldId,
      FieldName: masterField.FieldName,
      InputType: masterField.InputType,
      IsRequired: popupIsRequired,
      options: masterField.options || []
    };

    setSelectedFormFields(prev => [...prev, newFieldObj]);
    setIsAddFieldModalOpen(false);
    showToast(`Added '${masterField.FieldName}' to form`);
  };

  const handleRemoveFieldFromForm = (index) => {
    setSelectedFormFields(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveForm = async () => {
    if (!formName.trim()) {
      alert('Please enter a Form Name.');
      return;
    }
    if (selectedFormFields.length === 0) {
      alert('Please add at least one field to the form.');
      return;
    }

    const payload = {
      formName,
      fields: selectedFormFields
    };

    try {
      const url = editingFormId ? `/api/forms/${editingFormId}` : '/api/forms';
      const method = editingFormId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        showToast(editingFormId ? 'Form updated successfully!' : 'Form created successfully!');
        fetchForms();
        setActiveTab('list');
      } else {
        alert(data.error || 'Failed to save form');
      }
    } catch (err) {
      console.error('Error saving form:', err);
    }
  };

  // --------------------------------------------------
  // Add Custom Field to tblField Action
  // --------------------------------------------------
  const handleSaveNewCustomField = async () => {
    if (!newFieldName.trim()) return;

    const optionsArray = ['Dropdown', 'Radio', 'Checkbox'].includes(newFieldType)
      ? newFieldOptions.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    try {
      const res = await fetch('/api/fields', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldName: newFieldName,
          inputType: newFieldType,
          options: optionsArray
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('New Master Field added to tblField!');
        setIsCreateFieldModalOpen(false);
        setNewFieldName('');
        setNewFieldOptions('');
        fetchDbFields();
      }
    } catch (err) {
      console.error('Failed to create master field:', err);
    }
  };

  // --------------------------------------------------
  // Form Filler & Validation Actions
  // --------------------------------------------------
  const handleOpenFormFiller = async (formObj) => {
    try {
      const res = await fetch(`/api/forms/${formObj.FormId}`);
      const data = await res.json();
      if (data.success) {
        setFillingForm(data.form);
        setFormDataValues({});
        setValidationErrors({});
        setFormSubmittedSuccess(false);
        setActiveTab('filler');
      }
    } catch (err) {
      console.error('Failed to load form fields for filling:', err);
    }
  };

  const handleInputChange = (fieldName, value, isCheckbox = false) => {
    if (isCheckbox) {
      const currentValues = formDataValues[fieldName] || [];
      const updated = currentValues.includes(value)
        ? currentValues.filter(item => item !== value)
        : [...currentValues, value];
      setFormDataValues(prev => ({ ...prev, [fieldName]: updated }));
    } else {
      setFormDataValues(prev => ({ ...prev, [fieldName]: value }));
    }

    // Clear error if resolved
    if (validationErrors[fieldName]) {
      setValidationErrors(prev => ({ ...prev, [fieldName]: null }));
    }
  };

  const handleSubmitFormData = async (e) => {
    e.preventDefault();
    if (!fillingForm) return;

    // Validate Required Fields
    const errors = {};
    fillingForm.fields.forEach(field => {
      if (field.IsRequired) {
        const val = formDataValues[field.FieldName];
        if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
          errors[field.FieldName] = `${field.FieldName} is required.`;
        }
      }
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      // 1. Submit to Backend API (Saves in tblFormData & creates record in tblEmailLog)
      const res = await fetch(`/api/forms/${fillingForm.FormId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionData: formDataValues })
      });
      const data = await res.json();

      if (data.success) {
        // 2. Save in LocalStorage Form-Wise Requirement 5
        const localStorageKey = `form_data_${fillingForm.FormId}`;
        const existingLocalData = JSON.parse(localStorage.getItem(localStorageKey) || '[]');
        const newLocalSubmission = {
          submissionId: data.submissionId,
          submittedAt: new Date().toISOString(),
          data: formDataValues
        };
        localStorage.setItem(localStorageKey, JSON.stringify([newLocalSubmission, ...existingLocalData]));

        setFormSubmittedSuccess(true);
        fetchEmailLogs();
        fetchSchedulerStatus();
        fetchForms();
        showToast('Form submitted & saved in LocalStorage + Database!');
      } else {
        alert(data.error || 'Submission failed');
      }
    } catch (err) {
      console.error('Error submitting form data:', err);
    }
  };

  // --------------------------------------------------
  // Reports View Actions
  // --------------------------------------------------
  const handleOpenReports = async (formId = null) => {
    setActiveTab('reports');
    const targetId = formId || (forms.length > 0 ? forms[0].FormId : '');
    if (targetId) {
      setReportSelectedFormId(targetId.toString());
      fetchReportSubmissions(targetId);
    }
  };

  const fetchReportSubmissions = async (formId) => {
    try {
      const res = await fetch(`/api/forms/${formId}/report`);
      const data = await res.json();
      if (data.success) {
        setReportSubmissions(data.submissions);
      }
    } catch (err) {
      console.error('Failed to load report submissions:', err);
    }
  };

  const handleReportFormChange = (e) => {
    const id = e.target.value;
    setReportSelectedFormId(id);
    if (id) fetchReportSubmissions(id);
  };

  // Manual Trigger Scheduler
  const handleTriggerScheduler = async () => {
    try {
      const res = await fetch('/api/scheduler/trigger', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast('Scheduler triggered! Processed pending emails.');
        fetchEmailLogs();
        fetchSchedulerStatus();
      }
    } catch (err) {
      console.error('Failed to trigger scheduler:', err);
    }
  };

  // --------------------------------------------------
  // RENDER APP
  // --------------------------------------------------
  return (
    <div>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: 'var(--accent-primary)',
          color: 'white',
          padding: '0.8rem 1.4rem',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-glow)',
          zIndex: 9999,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <CheckCircle2 size={18} /> {toastMessage}
        </div>
      )}

      {/* Top Header Navigation */}
      <header className="app-header">
        <div className="header-container">
          <div className="brand">
            <div className="brand-icon">
              <FormInput size={22} />
            </div>
            <span>FormBuilder Pro</span>
          </div>

          <nav className="nav-tabs">
            <button 
              className={`nav-btn ${activeTab === 'list' ? 'active' : ''}`}
              onClick={() => setActiveTab('list')}
            >
              <FileText size={16} /> All Forms
            </button>
            <button 
              className={`nav-btn ${activeTab === 'builder' ? 'active' : ''}`}
              onClick={handleOpenCreateForm}
            >
              <Plus size={16} /> Create Form
            </button>
            <button 
              className={`nav-btn ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => handleOpenReports()}
            >
              <BarChart3 size={16} /> Reports
            </button>
            <button 
              className={`nav-btn ${activeTab === 'emails' ? 'active' : ''}`}
              onClick={() => setActiveTab('emails')}
            >
              <Mail size={16} /> Email Log & Scheduler
            </button>
          </nav>
        </div>
      </header>

      {/* Main Body Content */}
      <main className="main-content">

        {/* -------------------------------------------------- */}
        {/* TAB 1: FORM LIST */}
        {/* -------------------------------------------------- */}
        {activeTab === 'list' && (
          <div>
            <div className="section-header">
              <div>
                <h1 className="section-title">Created Forms</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Manage existing forms, fill responses, or inspect submission analytics.
                </p>
              </div>
              <button className="btn-primary" onClick={handleOpenCreateForm}>
                <Plus size={18} /> Create New Form
              </button>
            </div>

            {forms.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)'
              }}>
                <FileText size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <h3>No Forms Created Yet</h3>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: '1.5rem' }}>
                  Click "Create New Form" to design your first custom form.
                </p>
                <button className="btn-primary" style={{ margin: '0 auto' }} onClick={handleOpenCreateForm}>
                  <Plus size={18} /> Create Form Now
                </button>
              </div>
            ) : (
              <div className="forms-grid">
                {forms.map(form => (
                  <div key={form.FormId} className="form-card">
                    <div>
                      <h3 className="form-card-title">{form.FormName}</h3>
                      <div className="form-card-meta">
                        <span className="meta-item">
                          <FormInput size={14} /> {form.FieldCount} Fields
                        </span>
                        <span className="meta-item">
                          <FileText size={14} /> {form.SubmissionCount} Submissions
                        </span>
                      </div>
                    </div>

                    <div className="form-card-actions">
                      <button 
                        className="btn-action fill" 
                        title="Fill Form"
                        onClick={() => handleOpenFormFiller(form)}
                      >
                        <Send size={14} /> Add Form Data
                      </button>
                      <button 
                        className="btn-action" 
                        title="Edit Form"
                        onClick={() => handleEditForm(form.FormId)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button 
                        className="btn-action" 
                        title="View Report"
                        onClick={() => handleOpenReports(form.FormId)}
                      >
                        <BarChart3 size={14} /> Report
                      </button>
                      <button 
                        className="btn-action delete" 
                        title="Delete Form"
                        onClick={() => handleDeleteForm(form.FormId)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}


        {/* -------------------------------------------------- */}
        {/* TAB 2: FORM BUILDER (CREATE / EDIT) */}
        {/* -------------------------------------------------- */}
        {activeTab === 'builder' && (
          <div>
            <div className="section-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button className="btn-secondary" onClick={() => setActiveTab('list')}>
                  <ArrowLeft size={16} /> Back
                </button>
                <h1 className="section-title">
                  {editingFormId ? 'Edit Form' : 'Create New Form'}
                </h1>
              </div>
              <button className="btn-primary" onClick={handleSaveForm}>
                <CheckCircle2 size={18} /> Save Form
              </button>
            </div>

            <div className="builder-layout">
              {/* Left Section as requested: Form Name, Form Fields list, Add Form Field button */}
              <div className="builder-left-section">
                <div className="form-group">
                  <label className="form-label">Form Name</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. Employee Onboarding Form" 
                    value={formName} 
                    onChange={e => setFormName(e.target.value)}
                  />
                </div>

                <div className="fields-list-container">
                  <div className="fields-list-header">
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Selected Form Fields</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Fields added to this form layout.
                      </p>
                    </div>
                    {/* Add Form Field Button */}
                    <button 
                      className="btn-secondary" 
                      style={{ background: 'rgba(99, 102, 241, 0.15)', borderColor: 'rgba(99, 102, 241, 0.3)', color: '#a5b4fc' }}
                      onClick={() => setIsAddFieldModalOpen(true)}
                    >
                      <Plus size={16} /> Add Form Field
                    </button>
                  </div>

                  <div className="builder-fields-list">
                    {selectedFormFields.length === 0 ? (
                      <div style={{
                        textAlign: 'center',
                        padding: '2.5rem 1rem',
                        border: '2px dashed var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--text-muted)'
                      }}>
                        <p>No fields added yet.</p>
                        <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                          Click <strong>+ Add Form Field</strong> to select fields from <code>tblField</code>.
                        </p>
                      </div>
                    ) : (
                      selectedFormFields.map((field, idx) => (
                        <div key={idx} className="field-item-card">
                          <div className="field-info">
                            <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                              #{idx + 1}
                            </span>
                            <div>
                              <strong style={{ display: 'block', fontSize: '0.95rem' }}>{field.FieldName}</strong>
                              {field.options && field.options.length > 0 && (
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                  Options: {field.options.join(', ')}
                                </span>
                              )}
                            </div>
                            <span className="field-badge">{field.InputType}</span>
                            {field.IsRequired && (
                              <span className="field-required-badge">Required</span>
                            )}
                          </div>
                          <button 
                            className="btn-close"
                            onClick={() => handleRemoveFieldFromForm(idx)}
                            title="Remove Field"
                          >
                            <Trash2 size={16} style={{ color: 'var(--accent-rose)' }} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right Section: Master Database tblField & tblFieldOption Inspector */}
              <div style={{
                background: 'var(--bg-card)',
                backdropFilter: 'var(--glass-backdrop)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Master Fields (tblField)</h3>
                  <button 
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                    onClick={() => setIsCreateFieldModalOpen(true)}
                  >
                    <Plus size={14} /> Add Master Field
                  </button>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Pre-configured sample fields in database schema.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '420px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                  {dbFields.map(f => (
                    <div key={f.FieldId} style={{
                      background: 'var(--bg-secondary)',
                      padding: '0.6rem 0.8rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.85rem',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justify-content: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{f.FieldName}</div>
                        {f.options && f.options.length > 0 && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {f.options.slice(0, 3).join(', ')}{f.options.length > 3 ? '...' : ''}
                          </div>
                        )}
                      </div>
                      <span className="field-badge">{f.InputType}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}


        {/* -------------------------------------------------- */}
        {/* ADD FORM FIELD POPUP / MODAL (User Diagram Match) */}
        {/* -------------------------------------------------- */}
        {isAddFieldModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3 className="modal-title">Add Form Field</h3>
                <button className="btn-close" onClick={() => setIsAddFieldModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className="form-group">
                <label className="form-label">Select Field from tblField</label>
                <select 
                  className="form-control"
                  value={popupSelectedFieldId}
                  onChange={e => setPopupSelectedFieldId(e.target.value)}
                >
                  {dbFields.map(f => (
                    <option key={f.FieldId} value={f.FieldId}>
                      {f.FieldName} ({f.InputType})
                    </option>
                  ))}
                </select>
              </div>

              <label className="checkbox-group">
                <input 
                  type="checkbox" 
                  checked={popupIsRequired}
                  onChange={e => setPopupIsRequired(e.target.checked)}
                />
                <span>Is Required Field?</span>
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button className="btn-secondary" onClick={() => setIsAddFieldModalOpen(false)}>
                  Cancel
                </button>
                <button className="btn-primary" onClick={handleAddFormFieldFromPopup}>
                  <Plus size={16} /> Add Field
                </button>
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------- */}
        {/* CREATE CUSTOM MASTER FIELD MODAL */}
        {/* -------------------------------------------------- */}
        {isCreateFieldModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3 className="modal-title">Add Master Field to tblField</h3>
                <button className="btn-close" onClick={() => setIsCreateFieldModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className="form-group">
                <label className="form-label">FieldName</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. Preferred Contact Time"
                  value={newFieldName}
                  onChange={e => setNewFieldName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">InputType</label>
                <select 
                  className="form-control"
                  value={newFieldType}
                  onChange={e => setNewFieldType(e.target.value)}
                >
                  <option value="Text">Text</option>
                  <option value="Number">Number</option>
                  <option value="Email">Email</option>
                  <option value="Dropdown">Dropdown</option>
                  <option value="Radio">Radio</option>
                  <option value="Checkbox">Checkbox</option>
                  <option value="TextArea">TextArea</option>
                  <option value="Date">Date</option>
                </select>
              </div>

              {['Dropdown', 'Radio', 'Checkbox'].includes(newFieldType) && (
                <div className="form-group">
                  <label className="form-label">Options for tblFieldOption (comma-separated)</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="e.g. Morning, Afternoon, Evening"
                    value={newFieldOptions}
                    onChange={e => setNewFieldOptions(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button className="btn-secondary" onClick={() => setIsCreateFieldModalOpen(false)}>
                  Cancel
                </button>
                <button className="btn-primary" onClick={handleSaveNewCustomField}>
                  Save to Database
                </button>
              </div>
            </div>
          </div>
        )}


        {/* -------------------------------------------------- */}
        {/* TAB 3: FORM FILLER & REQUIRED VALIDATION */}
        {/* -------------------------------------------------- */}
        {activeTab === 'filler' && fillingForm && (
          <div>
            <div className="section-header" style={{ maxWidth: '650px', margin: '0 auto 1.5rem' }}>
              <button className="btn-secondary" onClick={() => setActiveTab('list')}>
                <ArrowLeft size={16} /> Back to Forms
              </button>
            </div>

            <div className="form-filler-card">
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                {fillingForm.FormName}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>
                Please complete the form below. Required fields are marked with red asterisk (*).
              </p>

              {formSubmittedSuccess ? (
                <div style={{
                  textAlign: 'center',
                  padding: '2.5rem',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: 'var(--radius-lg)'
                }}>
                  <CheckCircle2 size={54} style={{ color: 'var(--accent-emerald)', marginBottom: '1rem' }} />
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Form Submitted Successfully!</h3>
                  <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
                    Data was saved in <code>localStorage</code> form-wise and inserted into database tables (<code>tblFormData</code> & <code>tblEmailLog</code>).
                  </p>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <button className="btn-secondary" onClick={() => handleOpenFormFiller(fillingForm)}>
                      Submit Another Response
                    </button>
                    <button className="btn-primary" onClick={() => handleOpenReports(fillingForm.FormId)}>
                      <BarChart3 size={16} /> View Form Report
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitFormData}>
                  {fillingForm.fields.map(field => {
                    const error = validationErrors[field.FieldName];
                    const val = formDataValues[field.FieldName] || '';

                    return (
                      <div key={field.FormFieldId} className="form-group">
                        <label className="form-label">
                          <span>
                            {field.FieldName}
                            {field.IsRequired && <span style={{ color: 'var(--accent-rose)', marginLeft: '4px' }}>*</span>}
                          </span>
                          <span className="field-badge">{field.InputType}</span>
                        </label>

                        {/* Input Type: Text, Number, Email, Date */}
                        {['Text', 'Number', 'Email', 'Date'].includes(field.InputType) && (
                          <input 
                            type={field.InputType.toLowerCase()}
                            className="form-control"
                            style={error ? { borderColor: 'var(--accent-rose)' } : {}}
                            value={val}
                            onChange={e => handleInputChange(field.FieldName, e.target.value)}
                          />
                        )}

                        {/* Input Type: TextArea */}
                        {field.InputType === 'TextArea' && (
                          <textarea 
                            className="form-control"
                            rows={3}
                            style={error ? { borderColor: 'var(--accent-rose)' } : {}}
                            value={val}
                            onChange={e => handleInputChange(field.FieldName, e.target.value)}
                          />
                        )}

                        {/* Input Type: Dropdown */}
                        {field.InputType === 'Dropdown' && (
                          <select 
                            className="form-control"
                            style={error ? { borderColor: 'var(--accent-rose)' } : {}}
                            value={val}
                            onChange={e => handleInputChange(field.FieldName, e.target.value)}
                          >
                            <option value="">-- Select Option --</option>
                            {field.options && field.options.map((opt, i) => (
                              <option key={i} value={opt}>{opt}</option>
                            ))}
                          </select>
                        )}

                        {/* Input Type: Radio */}
                        {field.InputType === 'Radio' && (
                          <div className="options-group">
                            {field.options && field.options.map((opt, i) => (
                              <label key={i} className="option-item">
                                <input 
                                  type="radio" 
                                  name={`radio_${field.FormFieldId}`}
                                  value={opt}
                                  checked={val === opt}
                                  onChange={e => handleInputChange(field.FieldName, e.target.value)}
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {/* Input Type: Checkbox */}
                        {field.InputType === 'Checkbox' && (
                          <div className="options-group">
                            {field.options && field.options.map((opt, i) => {
                              const checkedArr = Array.isArray(val) ? val : [];
                              return (
                                <label key={i} className="option-item">
                                  <input 
                                    type="checkbox"
                                    value={opt}
                                    checked={checkedArr.includes(opt)}
                                    onChange={() => handleInputChange(field.FieldName, opt, true)}
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {/* Validation Error Message */}
                        {error && (
                          <div className="validation-error">
                            <AlertCircle size={14} /> {error}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1.5rem', justifyContent: 'center' }}>
                    <Send size={18} /> Submit Form
                  </button>
                </form>
              )}
            </div>
          </div>
        )}


        {/* -------------------------------------------------- */}
        {/* TAB 4: REPORTS VIEW */}
        {/* -------------------------------------------------- */}
        {activeTab === 'reports' && (
          <div>
            <div className="section-header">
              <div>
                <h1 className="section-title">Form Submission Reports</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  View stored submission data for selected forms.
                </p>
              </div>

              {/* Form Selector Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Select Form:</span>
                <select 
                  className="form-control" 
                  style={{ width: '250px' }}
                  value={reportSelectedFormId}
                  onChange={handleReportFormChange}
                >
                  <option value="">-- Choose Form --</option>
                  {forms.map(f => (
                    <option key={f.FormId} value={f.FormId}>{f.FormName}</option>
                  ))}
                </select>
              </div>
            </div>

            {reportSubmissions.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)'
              }}>
                <BarChart3 size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <h3>No Submissions Found</h3>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Select a form with submissions or submit a response first.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th># Submission ID</th>
                      <th>Submitted At</th>
                      {Object.keys(reportSubmissions[0].data).map((key, i) => (
                        <th key={i}>{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportSubmissions.map(sub => (
                      <tr key={sub.FormDataId}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>#{sub.FormDataId}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sub.SubmittedAt}</td>
                        {Object.keys(reportSubmissions[0].data).map((key, i) => {
                          const val = sub.data[key];
                          const displayVal = Array.isArray(val) ? val.join(', ') : (val || '-');
                          return <td key={i}>{displayVal}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}


        {/* -------------------------------------------------- */}
        {/* TAB 5: EMAIL LOG & SCHEDULER */}
        {/* -------------------------------------------------- */}
        {activeTab === 'emails' && (
          <div>
            <div className="section-header">
              <div>
                <h1 className="section-title">Sent Email Log & Scheduler</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Tracks email logs generated upon form filling and monitors the background email scheduler.
                </p>
              </div>

              <button className="btn-secondary" onClick={handleTriggerScheduler}>
                <RefreshCw size={16} /> Run Scheduler Now
              </button>
            </div>

            {/* Scheduler Status Live Indicator */}
            {schedulerStatus && (
              <div className="scheduler-status-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div className="pulse-indicator"></div>
                  <div>
                    <strong style={{ fontSize: '1.05rem', display: 'block' }}>
                      Background Scheduler Active (Runs every 15s)
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Last Executed: {schedulerStatus.lastRun ? new Date(schedulerStatus.lastRun).toLocaleTimeString() : 'Just now'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '2rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>PENDING EMAILS</span>
                    <strong style={{ fontSize: '1.4rem', color: 'var(--accent-amber)' }}>{schedulerStatus.pendingCount}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>PROCESSED SENT</span>
                    <strong style={{ fontSize: '1.4rem', color: 'var(--accent-emerald)' }}>{schedulerStatus.sentCount}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Email Log Table */}
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Form Name</th>
                    <th>IsSent Status</th>
                    <th>Created At</th>
                    <th>Sent At</th>
                  </tr>
                </thead>
                <tbody>
                  {emailLogs.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        No email log records found in <code>tblEmailLog</code>. Submit a form to trigger an email record.
                      </td>
                    </tr>
                  ) : (
                    emailLogs.map(log => (
                      <tr key={log.Id}>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>#{log.Id}</td>
                        <td style={{ fontWeight: 600 }}>{log.Name}</td>
                        <td>{log.Email}</td>
                        <td>{log.FormName || `Form #${log.FormId}`}</td>
                        <td>
                          {log.IsSent === 1 ? (
                            <span className="badge-status badge-sent">
                              <CheckCircle2 size={12} /> Sent (1)
                            </span>
                          ) : (
                            <span className="badge-status badge-pending">
                              <Clock size={12} /> Pending (0)
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.CreatedAt}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.SentAt || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

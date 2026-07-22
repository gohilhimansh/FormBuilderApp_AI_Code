import db from './db.js';

let schedulerInterval = null;
let isSchedulerRunning = false;
let lastRunTimestamp = null;
let processedCountTotal = 0;

export function processPendingEmails() {
  lastRunTimestamp = new Date().toISOString();
  try {
    const pendingEmails = db.prepare('SELECT * FROM tblEmailLog WHERE IsSent = 0').all();
    if (pendingEmails.length > 0) {
      console.log(`[Scheduler] Processing ${pendingEmails.length} unsent email log(s)...`);
      const updateStmt = db.prepare('UPDATE tblEmailLog SET IsSent = 1, SentAt = CURRENT_TIMESTAMP WHERE Id = ?');
      
      for (const emailLog of pendingEmails) {
        updateStmt.run(emailLog.Id);
        console.log(`[Scheduler] Email successfully marked as sent to: ${emailLog.Email} (Name: ${emailLog.Name})`);
      }
      processedCountTotal += pendingEmails.length;
    }
  } catch (err) {
    console.error('[Scheduler] Error processing pending emails:', err);
  }
}

export function startScheduler(intervalMs = 15000) {
  if (isSchedulerRunning) return;
  console.log(`[Scheduler] Background email scheduler started (Interval: ${intervalMs / 1000}s)...`);
  isSchedulerRunning = true;
  // Run immediately once
  processPendingEmails();
  schedulerInterval = setInterval(() => {
    processPendingEmails();
  }, intervalMs);
}

export function stopScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
  isSchedulerRunning = false;
  console.log('[Scheduler] Background email scheduler stopped.');
}

export function getSchedulerStatus() {
  const pendingCount = db.prepare('SELECT COUNT(*) as count FROM tblEmailLog WHERE IsSent = 0').get().count;
  const sentCount = db.prepare('SELECT COUNT(*) as count FROM tblEmailLog WHERE IsSent = 1').get().count;

  return {
    isRunning: isSchedulerRunning,
    lastRun: lastRunTimestamp,
    pendingCount,
    sentCount,
    processedCountTotal
  };
}

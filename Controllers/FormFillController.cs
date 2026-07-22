using FormBuilderApp.Data;
using FormBuilderApp.Models;
using FormBuilderApp.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace FormBuilderApp.Controllers
{
    public class FormFillController : Controller
    {
        private readonly AppDbContext _context;

        public FormFillController(AppDbContext context)
        {
            _context = context;
        }

        // GET: FormFill/Fill/5
        public async Task<IActionResult> Fill(int id)
        {
            var form = await _context.Forms
                .Include(f => f.FormFields.OrderBy(ff => ff.SortOrder))
                    .ThenInclude(ff => ff.Field)
                        .ThenInclude(f => f.FieldOptions)
                .FirstOrDefaultAsync(f => f.FormId == id);

            if (form == null)
            {
                return NotFound("Form not found.");
            }

            var model = new FormSubmissionViewModel
            {
                FormId = form.FormId,
                FormTitle = form.FormTitle,
                Description = form.Description,
                Fields = form.FormFields.Select(ff => new FormFieldDetailDto
                {
                    FormFieldId = ff.FormFieldId,
                    FieldId = ff.FieldId,
                    FieldName = ff.Field.FieldName,
                    InputType = ff.Field.InputType,
                    IsRequired = ff.IsRequired,
                    Options = ff.Field.FieldOptions.Select(o => o.OptionTitle).ToList()
                }).ToList()
            };

            return View(model);
        }

        // POST: FormFill/Submit
        [HttpPost]
        public async Task<IActionResult> Submit([FromBody] SubmitFormDataRequest request)
        {
            if (request == null || request.FormId <= 0 || request.FieldValues == null)
            {
                return BadRequest(new { success = false, message = "Invalid form submission data." });
            }

            var form = await _context.Forms.FindAsync(request.FormId);
            if (form == null)
            {
                return NotFound(new { success = false, message = "Form not found." });
            }

            // 1. Save submission into tblFormData
            var jsonString = JsonSerializer.Serialize(request.FieldValues);
            var submission = new FormSubmission
            {
                FormId = request.FormId,
                SubmittedDataJson = jsonString,
                SubmittedAt = DateTime.UtcNow
            };
            _context.FormSubmissions.Add(submission);

            // 2. Extract Name and Email for tblSentEmail
            string extractedName = "Anonymous User";
            string extractedEmail = "no-reply@example.com";

            foreach (var kvp in request.FieldValues)
            {
                string keyLower = kvp.Key.ToLower();
                if (keyLower.Contains("name") && !string.IsNullOrWhiteSpace(kvp.Value))
                {
                    extractedName = kvp.Value.Trim();
                }
                else if (keyLower.Contains("email") && !string.IsNullOrWhiteSpace(kvp.Value))
                {
                    extractedEmail = kvp.Value.Trim();
                }
            }

            // Insert record into tblSentEmail (Requirement 7)
            var emailLog = new EmailLog
            {
                FormId = request.FormId,
                Name = extractedName,
                Email = extractedEmail,
                IsSent = false, // Background scheduler will process this
                CreatedAt = DateTime.UtcNow
            };
            _context.EmailLogs.Add(emailLog);

            await _context.SaveChangesAsync();

            return Json(new
            {
                success = true,
                message = "Form submitted successfully! Email log queued for background scheduler.",
                submissionId = submission.SubmissionId,
                data = request.FieldValues
            });
        }
    }
}

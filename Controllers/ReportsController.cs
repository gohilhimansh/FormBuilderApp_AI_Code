using FormBuilderApp.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace FormBuilderApp.Controllers
{
    public class ReportsController : Controller
    {
        private readonly AppDbContext _context;

        public ReportsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: Reports
        public async Task<IActionResult> Index(int? selectedFormId)
        {
            var forms = await _context.Forms.OrderBy(f => f.FormTitle).ToListAsync();
            ViewBag.Forms = forms;
            ViewBag.SelectedFormId = selectedFormId ?? (forms.FirstOrDefault()?.FormId ?? 0);

            return View();
        }

        // GET: Reports/GetReportData?formId=1
        [HttpGet]
        public async Task<IActionResult> GetReportData(int formId)
        {
            var form = await _context.Forms
                .Include(f => f.FormFields.OrderBy(ff => ff.SortOrder))
                    .ThenInclude(ff => ff.Field)
                .FirstOrDefaultAsync(f => f.FormId == formId);

            if (form == null)
            {
                return NotFound(new { success = false, message = "Form not found" });
            }

            var fields = form.FormFields.Select(ff => ff.Field.FieldName).ToList();

            var submissions = await _context.FormSubmissions
                .Where(s => s.FormId == formId)
                .OrderByDescending(s => s.SubmittedAt)
                .ToListAsync();

            var parsedSubmissions = submissions.Select(s => new
            {
                s.SubmissionId,
                SubmittedAt = s.SubmittedAt.ToString("yyyy-MM-dd HH:mm:ss"),
                Data = JsonSerializer.Deserialize<Dictionary<string, string>>(s.SubmittedDataJson)
            }).ToList();

            return Json(new
            {
                success = true,
                formTitle = form.FormTitle,
                fields = fields,
                submissions = parsedSubmissions
            });
        }
    }
}

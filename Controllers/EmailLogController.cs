using FormBuilderApp.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FormBuilderApp.Controllers
{
    public class EmailLogController : Controller
    {
        private readonly AppDbContext _context;

        public EmailLogController(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IActionResult> Index()
        {
            var logs = await _context.EmailLogs
                .OrderByDescending(e => e.CreatedAt)
                .ToListAsync();

            return View(logs);
        }

        [HttpGet]
        public async Task<IActionResult> GetLogsApi()
        {
            var logs = await _context.EmailLogs
                .OrderByDescending(e => e.CreatedAt)
                .Select(e => new
                {
                    e.Id,
                    e.Name,
                    e.Email,
                    e.IsSent,
                    CreatedAt = e.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss"),
                    SentAt = e.SentAt.HasValue ? e.SentAt.Value.ToString("yyyy-MM-dd HH:mm:ss") : "-"
                })
                .ToListAsync();

            return Json(logs);
        }
    }
}

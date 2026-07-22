using FormBuilderApp.Data;
using FormBuilderApp.Models;
using FormBuilderApp.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FormBuilderApp.Controllers
{
    public class FormsController : Controller
    {
        private readonly AppDbContext _context;

        public FormsController(AppDbContext context)
        {
            _context = context;
        }

        // 1) List of forms created
        public async Task<IActionResult> Index()
        {
            var forms = await _context.Forms
                .Include(f => f.FormFields)
                .ThenInclude(ff => ff.Field)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();

            return View(forms);
        }

        // GET: Forms/Create
        public async Task<IActionResult> Create()
        {
            ViewBag.AvailableFields = await _context.Fields
                .Include(f => f.FieldOptions)
                .OrderBy(f => f.FieldName)
                .ToListAsync();

            var model = new FormCreateViewModel();
            return View("CreateEdit", model);
        }

        // POST: Forms/Create
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Create(FormCreateViewModel model)
        {
            if (!ModelState.IsValid)
            {
                ViewBag.AvailableFields = await _context.Fields
                    .Include(f => f.FieldOptions)
                    .OrderBy(f => f.FieldName)
                    .ToListAsync();
                return View("CreateEdit", model);
            }

            var form = new Form
            {
                FormTitle = model.FormTitle,
                Description = model.Description,
                CreatedAt = DateTime.UtcNow
            };

            _context.Forms.Add(form);
            await _context.SaveChangesAsync();

            if (model.SelectedFields != null && model.SelectedFields.Count > 0)
            {
                int order = 1;
                foreach (var item in model.SelectedFields)
                {
                    _context.FormFields.Add(new FormField
                    {
                        FormId = form.FormId,
                        FieldId = item.FieldId,
                        IsRequired = item.IsRequired,
                        SortOrder = order++
                    });
                }
                await _context.SaveChangesAsync();
            }

            TempData["SuccessMessage"] = $"Form '{form.FormTitle}' created successfully!";
            return RedirectToAction(nameof(Index));
        }

        // GET: Forms/Edit/5
        public async Task<IActionResult> Edit(int id)
        {
            var form = await _context.Forms
                .Include(f => f.FormFields)
                .ThenInclude(ff => ff.Field)
                .FirstOrDefaultAsync(f => f.FormId == id);

            if (form == null)
            {
                return NotFound();
            }

            ViewBag.AvailableFields = await _context.Fields
                .Include(f => f.FieldOptions)
                .OrderBy(f => f.FieldName)
                .ToListAsync();

            var model = new FormCreateViewModel
            {
                FormId = form.FormId,
                FormTitle = form.FormTitle,
                Description = form.Description,
                SelectedFields = form.FormFields.OrderBy(ff => ff.SortOrder).Select(ff => new SelectedFormFieldDto
                {
                    FieldId = ff.FieldId,
                    FieldName = ff.Field.FieldName,
                    InputType = ff.Field.InputType,
                    IsRequired = ff.IsRequired,
                    SortOrder = ff.SortOrder
                }).ToList()
            };

            return View("CreateEdit", model);
        }

        // POST: Forms/Edit/5
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Edit(FormCreateViewModel model)
        {
            if (!ModelState.IsValid)
            {
                ViewBag.AvailableFields = await _context.Fields
                    .Include(f => f.FieldOptions)
                    .OrderBy(f => f.FieldName)
                    .ToListAsync();
                return View("CreateEdit", model);
            }

            var form = await _context.Forms
                .Include(f => f.FormFields)
                .FirstOrDefaultAsync(f => f.FormId == model.FormId);

            if (form == null)
            {
                return NotFound();
            }

            form.FormTitle = model.FormTitle;
            form.Description = model.Description;

            // Remove old form fields
            _context.FormFields.RemoveRange(form.FormFields);

            // Add updated fields
            if (model.SelectedFields != null && model.SelectedFields.Count > 0)
            {
                int order = 1;
                foreach (var item in model.SelectedFields)
                {
                    _context.FormFields.Add(new FormField
                    {
                        FormId = form.FormId,
                        FieldId = item.FieldId,
                        IsRequired = item.IsRequired,
                        SortOrder = order++
                    });
                }
            }

            await _context.SaveChangesAsync();
            TempData["SuccessMessage"] = $"Form '{form.FormTitle}' updated successfully!";
            return RedirectToAction(nameof(Index));
        }

        // POST: Forms/Delete/5
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Delete(int id)
        {
            var form = await _context.Forms.FindAsync(id);
            if (form != null)
            {
                _context.Forms.Remove(form);
                await _context.SaveChangesAsync();
                TempData["SuccessMessage"] = "Form deleted successfully.";
            }

            return RedirectToAction(nameof(Index));
        }

        // API Endpoint for dynamic field fetching
        [HttpGet]
        public async Task<IActionResult> GetAvailableFields()
        {
            var fields = await _context.Fields
                .Include(f => f.FieldOptions)
                .Select(f => new
                {
                    f.FieldId,
                    f.FieldName,
                    f.InputType,
                    Options = f.FieldOptions.Select(o => o.OptionTitle).ToList()
                })
                .OrderBy(f => f.FieldName)
                .ToListAsync();

            return Json(fields);
        }
    }
}

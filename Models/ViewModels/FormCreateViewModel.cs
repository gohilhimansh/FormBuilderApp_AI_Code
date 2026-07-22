using System.ComponentModel.DataAnnotations;

namespace FormBuilderApp.Models.ViewModels
{
    public class FormCreateViewModel
    {
        public int FormId { get; set; }

        [Required(ErrorMessage = "Form Title is required")]
        [StringLength(150)]
        public string FormTitle { get; set; } = string.Empty;

        public string? Description { get; set; }

        public List<SelectedFormFieldDto> SelectedFields { get; set; } = new List<SelectedFormFieldDto>();
    }

    public class SelectedFormFieldDto
    {
        public int FieldId { get; set; }
        public string FieldName { get; set; } = string.Empty;
        public string InputType { get; set; } = string.Empty;
        public bool IsRequired { get; set; }
        public int SortOrder { get; set; }
    }
}

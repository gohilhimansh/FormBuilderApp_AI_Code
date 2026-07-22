namespace FormBuilderApp.Models.ViewModels
{
    public class FormSubmissionViewModel
    {
        public int FormId { get; set; }
        public string FormTitle { get; set; } = string.Empty;
        public string? Description { get; set; }
        public List<FormFieldDetailDto> Fields { get; set; } = new List<FormFieldDetailDto>();
    }

    public class FormFieldDetailDto
    {
        public int FormFieldId { get; set; }
        public int FieldId { get; set; }
        public string FieldName { get; set; } = string.Empty;
        public string InputType { get; set; } = string.Empty;
        public bool IsRequired { get; set; }
        public List<string> Options { get; set; } = new List<string>();
    }

    public class SubmitFormDataRequest
    {
        public int FormId { get; set; }
        public Dictionary<string, string> FieldValues { get; set; } = new Dictionary<string, string>();
    }
}

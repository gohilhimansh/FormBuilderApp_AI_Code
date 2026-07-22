using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FormBuilderApp.Models
{
    [Table("tblForm")]
    public class Form
    {
        [Key]
        public int FormId { get; set; }

        [Required]
        [StringLength(150)]
        public string FormTitle { get; set; } = string.Empty;

        [StringLength(500)]
        public string? Description { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<FormField> FormFields { get; set; } = new List<FormField>();
        public virtual ICollection<FormSubmission> FormSubmissions { get; set; } = new List<FormSubmission>();
    }
}

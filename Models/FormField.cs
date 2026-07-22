using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FormBuilderApp.Models
{
    [Table("tblFormField")]
    public class FormField
    {
        [Key]
        public int FormFieldId { get; set; }

        [Required]
        public int FormId { get; set; }

        [ForeignKey("FormId")]
        public virtual Form Form { get; set; } = null!;

        [Required]
        public int FieldId { get; set; }

        [ForeignKey("FieldId")]
        public virtual Field Field { get; set; } = null!;

        public bool IsRequired { get; set; } = false;

        public int SortOrder { get; set; } = 0;
    }
}

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FormBuilderApp.Models
{
    [Table("tblField")]
    public class Field
    {
        [Key]
        public int FieldId { get; set; }

        [Required]
        [StringLength(100)]
        public string FieldName { get; set; } = string.Empty;

        [Required]
        [StringLength(50)]
        public string InputType { get; set; } = string.Empty; // Text, Number, Email, Dropdown, TextArea, Checkbox, Radio, Date

        public virtual ICollection<FieldOption> FieldOptions { get; set; } = new List<FieldOption>();
        public virtual ICollection<FormField> FormFields { get; set; } = new List<FormField>();
    }
}

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FormBuilderApp.Models
{
    [Table("tblFieldOption")]
    public class FieldOption
    {
        [Key]
        public int FieldOptionId { get; set; }

        [Required]
        public int FieldId { get; set; }

        [ForeignKey("FieldId")]
        public virtual Field Field { get; set; } = null!;

        [Required]
        [StringLength(150)]
        public string OptionTitle { get; set; } = string.Empty;
    }
}

using Microsoft.EntityFrameworkCore;
using FormBuilderApp.Models;

namespace FormBuilderApp.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Field> Fields => Set<Field>();
        public DbSet<FieldOption> FieldOptions => Set<FieldOption>();
        public DbSet<Form> Forms => Set<Form>();
        public DbSet<FormField> FormFields => Set<FormField>();
        public DbSet<FormSubmission> FormSubmissions => Set<FormSubmission>();
        public DbSet<EmailLog> EmailLogs => Set<EmailLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure Table Names
            modelBuilder.Entity<Field>().ToTable("tblField");
            modelBuilder.Entity<FieldOption>().ToTable("tblFieldOption");
            modelBuilder.Entity<Form>().ToTable("tblForm");
            modelBuilder.Entity<FormField>().ToTable("tblFormField");
            modelBuilder.Entity<FormSubmission>().ToTable("tblFormData");
            modelBuilder.Entity<EmailLog>().ToTable("tblSentEmail");

            // Seed tblField
            modelBuilder.Entity<Field>().HasData(
                new Field { FieldId = 1, FieldName = "Full Name", InputType = "Text" },
                new Field { FieldId = 2, FieldName = "Email Address", InputType = "Email" },
                new Field { FieldId = 3, FieldName = "Phone Number", InputType = "Number" },
                new Field { FieldId = 4, FieldName = "Gender", InputType = "Radio" },
                new Field { FieldId = 5, FieldName = "Department", InputType = "Dropdown" },
                new Field { FieldId = 6, FieldName = "Feedback & Comments", InputType = "TextArea" },
                new Field { FieldId = 7, FieldName = "Interests & Hobbies", InputType = "Checkbox" },
                new Field { FieldId = 8, FieldName = "Date of Birth", InputType = "Date" }
            );

            // Seed tblFieldOption
            modelBuilder.Entity<FieldOption>().HasData(
                // Options for Gender (FieldId = 4)
                new FieldOption { FieldOptionId = 1, FieldId = 4, OptionTitle = "Male" },
                new FieldOption { FieldOptionId = 2, FieldId = 4, OptionTitle = "Female" },
                new FieldOption { FieldOptionId = 3, FieldId = 4, OptionTitle = "Non-binary" },
                new FieldOption { FieldOptionId = 4, FieldId = 4, OptionTitle = "Prefer not to say" },

                // Options for Department (FieldId = 5)
                new FieldOption { FieldOptionId = 5, FieldId = 5, OptionTitle = "Engineering & IT" },
                new FieldOption { FieldOptionId = 6, FieldId = 5, OptionTitle = "Marketing & Media" },
                new FieldOption { FieldOptionId = 7, FieldId = 5, OptionTitle = "Sales & Operations" },
                new FieldOption { FieldOptionId = 8, FieldId = 5, OptionTitle = "Human Resources" },
                new FieldOption { FieldOptionId = 9, FieldId = 5, OptionTitle = "Finance & Accounting" },

                // Options for Interests (FieldId = 7)
                new FieldOption { FieldOptionId = 10, FieldId = 7, OptionTitle = "Technology & Coding" },
                new FieldOption { FieldOptionId = 11, FieldId = 7, OptionTitle = "Sports & Fitness" },
                new FieldOption { FieldOptionId = 12, FieldId = 7, OptionTitle = "Reading & Literature" },
                new FieldOption { FieldOptionId = 13, FieldId = 7, OptionTitle = "Music & Performing Arts" },
                new FieldOption { FieldOptionId = 14, FieldId = 7, OptionTitle = "Travel & Outdoors" }
            );

            // Seed initial Sample Form
            modelBuilder.Entity<Form>().HasData(
                new Form { FormId = 1, FormTitle = "Employee Onboarding Form", Description = "Sample form for employee details collection", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) }
            );

            // Seed FormFields for Sample Form
            modelBuilder.Entity<FormField>().HasData(
                new FormField { FormFieldId = 1, FormId = 1, FieldId = 1, IsRequired = true, SortOrder = 1 },
                new FormField { FormFieldId = 2, FormId = 1, FieldId = 2, IsRequired = true, SortOrder = 2 },
                new FormField { FormFieldId = 3, FormId = 1, FieldId = 4, IsRequired = false, SortOrder = 3 },
                new FormField { FormFieldId = 4, FormId = 1, FieldId = 5, IsRequired = true, SortOrder = 4 },
                new FormField { FormFieldId = 5, FormId = 1, FieldId = 6, IsRequired = false, SortOrder = 5 }
            );
        }
    }
}

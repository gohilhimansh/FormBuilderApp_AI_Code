using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace FormBuilderApp.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tblField",
                columns: table => new
                {
                    FieldId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FieldName = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                    InputType = table.Column<string>(type: "TEXT", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblField", x => x.FieldId);
                });

            migrationBuilder.CreateTable(
                name: "tblForm",
                columns: table => new
                {
                    FormId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FormTitle = table.Column<string>(type: "TEXT", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "TEXT", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblForm", x => x.FormId);
                });

            migrationBuilder.CreateTable(
                name: "tblSentEmail",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 150, nullable: false),
                    Email = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    IsSent = table.Column<bool>(type: "INTEGER", nullable: false),
                    SentAt = table.Column<DateTime>(type: "TEXT", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    FormId = table.Column<int>(type: "INTEGER", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblSentEmail", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "tblFieldOption",
                columns: table => new
                {
                    FieldOptionId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FieldId = table.Column<int>(type: "INTEGER", nullable: false),
                    OptionTitle = table.Column<string>(type: "TEXT", maxLength: 150, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblFieldOption", x => x.FieldOptionId);
                    table.ForeignKey(
                        name: "FK_tblFieldOption_tblField_FieldId",
                        column: x => x.FieldId,
                        principalTable: "tblField",
                        principalColumn: "FieldId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tblFormData",
                columns: table => new
                {
                    SubmissionId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FormId = table.Column<int>(type: "INTEGER", nullable: false),
                    SubmittedDataJson = table.Column<string>(type: "TEXT", nullable: false),
                    SubmittedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblFormData", x => x.SubmissionId);
                    table.ForeignKey(
                        name: "FK_tblFormData_tblForm_FormId",
                        column: x => x.FormId,
                        principalTable: "tblForm",
                        principalColumn: "FormId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tblFormField",
                columns: table => new
                {
                    FormFieldId = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FormId = table.Column<int>(type: "INTEGER", nullable: false),
                    FieldId = table.Column<int>(type: "INTEGER", nullable: false),
                    IsRequired = table.Column<bool>(type: "INTEGER", nullable: false),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tblFormField", x => x.FormFieldId);
                    table.ForeignKey(
                        name: "FK_tblFormField_tblField_FieldId",
                        column: x => x.FieldId,
                        principalTable: "tblField",
                        principalColumn: "FieldId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_tblFormField_tblForm_FormId",
                        column: x => x.FormId,
                        principalTable: "tblForm",
                        principalColumn: "FormId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "tblField",
                columns: new[] { "FieldId", "FieldName", "InputType" },
                values: new object[,]
                {
                    { 1, "Full Name", "Text" },
                    { 2, "Email Address", "Email" },
                    { 3, "Phone Number", "Number" },
                    { 4, "Gender", "Radio" },
                    { 5, "Department", "Dropdown" },
                    { 6, "Feedback & Comments", "TextArea" },
                    { 7, "Interests & Hobbies", "Checkbox" },
                    { 8, "Date of Birth", "Date" }
                });

            migrationBuilder.InsertData(
                table: "tblForm",
                columns: new[] { "FormId", "CreatedAt", "Description", "FormTitle" },
                values: new object[] { 1, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Sample form for employee details collection", "Employee Onboarding Form" });

            migrationBuilder.InsertData(
                table: "tblFieldOption",
                columns: new[] { "FieldOptionId", "FieldId", "OptionTitle" },
                values: new object[,]
                {
                    { 1, 4, "Male" },
                    { 2, 4, "Female" },
                    { 3, 4, "Non-binary" },
                    { 4, 4, "Prefer not to say" },
                    { 5, 5, "Engineering & IT" },
                    { 6, 5, "Marketing & Media" },
                    { 7, 5, "Sales & Operations" },
                    { 8, 5, "Human Resources" },
                    { 9, 5, "Finance & Accounting" },
                    { 10, 7, "Technology & Coding" },
                    { 11, 7, "Sports & Fitness" },
                    { 12, 7, "Reading & Literature" },
                    { 13, 7, "Music & Performing Arts" },
                    { 14, 7, "Travel & Outdoors" }
                });

            migrationBuilder.InsertData(
                table: "tblFormField",
                columns: new[] { "FormFieldId", "FieldId", "FormId", "IsRequired", "SortOrder" },
                values: new object[,]
                {
                    { 1, 1, 1, true, 1 },
                    { 2, 2, 1, true, 2 },
                    { 3, 4, 1, false, 3 },
                    { 4, 5, 1, true, 4 },
                    { 5, 6, 1, false, 5 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_tblFieldOption_FieldId",
                table: "tblFieldOption",
                column: "FieldId");

            migrationBuilder.CreateIndex(
                name: "IX_tblFormData_FormId",
                table: "tblFormData",
                column: "FormId");

            migrationBuilder.CreateIndex(
                name: "IX_tblFormField_FieldId",
                table: "tblFormField",
                column: "FieldId");

            migrationBuilder.CreateIndex(
                name: "IX_tblFormField_FormId",
                table: "tblFormField",
                column: "FormId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tblFieldOption");

            migrationBuilder.DropTable(
                name: "tblFormData");

            migrationBuilder.DropTable(
                name: "tblFormField");

            migrationBuilder.DropTable(
                name: "tblSentEmail");

            migrationBuilder.DropTable(
                name: "tblField");

            migrationBuilder.DropTable(
                name: "tblForm");
        }
    }
}

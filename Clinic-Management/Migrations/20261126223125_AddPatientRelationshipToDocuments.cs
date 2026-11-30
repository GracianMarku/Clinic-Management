using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinic_Management.Migrations
{
    /// <inheritdoc />
    public partial class AddPatientRelationshipToDocuments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Documents_Visits_VisitId",
                table: "Documents");

            migrationBuilder.AlterColumn<int>(
                name: "VisitId",
                table: "Documents",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "PatientId",
                table: "Documents",
                type: "int",
                nullable: true);

                        migrationBuilder.Sql(@"
                UPDATE d
                SET d.PatientId = v.PatientId
                FROM Documents d
                INNER JOIN Visits v ON d.VisitId = v.VisitId
            ");

            migrationBuilder.AlterColumn<int>(
                name: "PatientId",
                table: "Documents",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Documents_PatientId",
                table: "Documents",
                column: "PatientId");

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_Patients_PatientId",
                table: "Documents",
                column: "PatientId",
                principalTable: "Patients",
                principalColumn: "PatientId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_Visits_VisitId",
                table: "Documents",
                column: "VisitId",
                principalTable: "Visits",
                principalColumn: "VisitId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
    IF EXISTS (SELECT 1 FROM Documents WHERE VisitId IS NULL)
        THROW 50001, 'Cannot roll back while documents without visits exist.', 1;
");

            migrationBuilder.DropForeignKey(
                name: "FK_Documents_Patients_PatientId",
                table: "Documents");

            migrationBuilder.DropForeignKey(
                name: "FK_Documents_Visits_VisitId",
                table: "Documents");

            migrationBuilder.DropIndex(
                name: "IX_Documents_PatientId",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "PatientId",
                table: "Documents");

            migrationBuilder.AlterColumn<int>(
                name: "VisitId",
                table: "Documents",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_Visits_VisitId",
                table: "Documents",
                column: "VisitId",
                principalTable: "Visits",
                principalColumn: "VisitId",
                onDelete: ReferentialAction.Cascade);
        }
    }
}

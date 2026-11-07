using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Clinic_Management.Migrations
{
    /// <inheritdoc />
    public partial class AddRelationships : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PrescriptionsItems_Prescriptions_PrescriptionId",
                table: "PrescriptionsItems");

            migrationBuilder.DropPrimaryKey(
                name: "PK_PrescriptionsItems",
                table: "PrescriptionsItems");

            migrationBuilder.RenameTable(
                name: "PrescriptionsItems",
                newName: "PrescriptionItems");

            migrationBuilder.RenameIndex(
                name: "IX_PrescriptionsItems_PrescriptionId",
                table: "PrescriptionItems",
                newName: "IX_PrescriptionItems_PrescriptionId");

            migrationBuilder.AddColumn<int>(
                name: "Status",
                table: "Appointments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddPrimaryKey(
                name: "PK_PrescriptionItems",
                table: "PrescriptionItems",
                column: "PrescriptionItemId");

            migrationBuilder.AddForeignKey(
                name: "FK_PrescriptionItems_Prescriptions_PrescriptionId",
                table: "PrescriptionItems",
                column: "PrescriptionId",
                principalTable: "Prescriptions",
                principalColumn: "PrescriptionId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PrescriptionItems_Prescriptions_PrescriptionId",
                table: "PrescriptionItems");

            migrationBuilder.DropPrimaryKey(
                name: "PK_PrescriptionItems",
                table: "PrescriptionItems");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Appointments");

            migrationBuilder.RenameTable(
                name: "PrescriptionItems",
                newName: "PrescriptionsItems");

            migrationBuilder.RenameIndex(
                name: "IX_PrescriptionItems_PrescriptionId",
                table: "PrescriptionsItems",
                newName: "IX_PrescriptionsItems_PrescriptionId");

            migrationBuilder.AddPrimaryKey(
                name: "PK_PrescriptionsItems",
                table: "PrescriptionsItems",
                column: "PrescriptionItemId");

            migrationBuilder.AddForeignKey(
                name: "FK_PrescriptionsItems_Prescriptions_PrescriptionId",
                table: "PrescriptionsItems",
                column: "PrescriptionId",
                principalTable: "Prescriptions",
                principalColumn: "PrescriptionId",
                onDelete: ReferentialAction.Cascade);
        }
    }
}

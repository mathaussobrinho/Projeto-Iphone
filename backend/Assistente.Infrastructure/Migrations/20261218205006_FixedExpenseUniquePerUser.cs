using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Assistente.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class FixedExpenseUniquePerUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_FixedExpenses_UserId",
                table: "FixedExpenses");

            migrationBuilder.CreateIndex(
                name: "IX_FixedExpenses_UserId_Title",
                table: "FixedExpenses",
                columns: new[] { "UserId", "Title" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_FixedExpenses_UserId_Title",
                table: "FixedExpenses");

            migrationBuilder.CreateIndex(
                name: "IX_FixedExpenses_UserId",
                table: "FixedExpenses",
                column: "UserId");
        }
    }
}

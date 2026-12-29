using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Assistente.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class UserBodyMetrics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "HeightCm",
                table: "UserSettings",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "WeightKg",
                table: "UserSettings",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HeightCm",
                table: "UserSettings");

            migrationBuilder.DropColumn(
                name: "WeightKg",
                table: "UserSettings");
        }
    }
}

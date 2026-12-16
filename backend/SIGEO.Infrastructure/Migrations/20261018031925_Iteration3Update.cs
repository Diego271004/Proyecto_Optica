using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SIGEO.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Iteration3Update : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "precio",
                table: "producto",
                newName: "precio_venta");

            migrationBuilder.AddColumn<string>(
                name: "categoria",
                table: "producto",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<decimal>(
                name: "costo_adquisicion",
                table: "producto",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "fecha_baja",
                table: "producto",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "fecha_registro",
                table: "producto",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.CreateTable(
                name: "entrega",
                columns: table => new
                {
                    id_entrega = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_pedido = table.Column<long>(type: "bigint", nullable: false),
                    fecha_hora = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    id_usuario = table.Column<Guid>(type: "uuid", nullable: true),
                    id_sede = table.Column<short>(type: "smallint", nullable: false),
                    observaciones = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_entrega", x => x.id_entrega);
                    table.ForeignKey(
                        name: "FK_entrega_pedido_id_pedido",
                        column: x => x.id_pedido,
                        principalTable: "pedido",
                        principalColumn: "id_pedido",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "inventario",
                columns: table => new
                {
                    id_inventario = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_producto = table.Column<long>(type: "bigint", nullable: false),
                    id_sede = table.Column<short>(type: "smallint", nullable: false),
                    stock_inicial = table.Column<int>(type: "integer", nullable: false),
                    stock_actual = table.Column<int>(type: "integer", nullable: false),
                    stock_minimo = table.Column<int>(type: "integer", nullable: false),
                    fecha_actualizacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_inventario", x => x.id_inventario);
                    table.ForeignKey(
                        name: "FK_inventario_producto_id_producto",
                        column: x => x.id_producto,
                        principalTable: "producto",
                        principalColumn: "id_producto",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "alerta_stock",
                columns: table => new
                {
                    id_alerta = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_inventario = table.Column<long>(type: "bigint", nullable: false),
                    stock_actual = table.Column<int>(type: "integer", nullable: false),
                    stock_minimo = table.Column<int>(type: "integer", nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    fecha_generacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    fecha_atencion = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    observaciones = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_alerta_stock", x => x.id_alerta);
                    table.ForeignKey(
                        name: "FK_alerta_stock_inventario_id_inventario",
                        column: x => x.id_inventario,
                        principalTable: "inventario",
                        principalColumn: "id_inventario",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_pedido_id_laboratorio",
                table: "pedido",
                column: "id_laboratorio");

            migrationBuilder.CreateIndex(
                name: "IX_pedido_id_venta",
                table: "pedido",
                column: "id_venta");

            migrationBuilder.CreateIndex(
                name: "IX_alerta_stock_id_inventario",
                table: "alerta_stock",
                column: "id_inventario");

            migrationBuilder.CreateIndex(
                name: "IX_entrega_id_pedido",
                table: "entrega",
                column: "id_pedido",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_inventario_id_producto_id_sede",
                table: "inventario",
                columns: new[] { "id_producto", "id_sede" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_pedido_laboratorio_optico_id_laboratorio",
                table: "pedido",
                column: "id_laboratorio",
                principalTable: "laboratorio_optico",
                principalColumn: "id_laboratorio",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_pedido_venta_id_venta",
                table: "pedido",
                column: "id_venta",
                principalTable: "venta",
                principalColumn: "id_venta",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_pedido_laboratorio_optico_id_laboratorio",
                table: "pedido");

            migrationBuilder.DropForeignKey(
                name: "FK_pedido_venta_id_venta",
                table: "pedido");

            migrationBuilder.DropTable(
                name: "alerta_stock");

            migrationBuilder.DropTable(
                name: "entrega");

            migrationBuilder.DropTable(
                name: "inventario");

            migrationBuilder.DropIndex(
                name: "IX_pedido_id_laboratorio",
                table: "pedido");

            migrationBuilder.DropIndex(
                name: "IX_pedido_id_venta",
                table: "pedido");

            migrationBuilder.DropColumn(
                name: "categoria",
                table: "producto");

            migrationBuilder.DropColumn(
                name: "costo_adquisicion",
                table: "producto");

            migrationBuilder.DropColumn(
                name: "fecha_baja",
                table: "producto");

            migrationBuilder.DropColumn(
                name: "fecha_registro",
                table: "producto");

            migrationBuilder.RenameColumn(
                name: "precio_venta",
                table: "producto",
                newName: "precio");
        }
    }
}

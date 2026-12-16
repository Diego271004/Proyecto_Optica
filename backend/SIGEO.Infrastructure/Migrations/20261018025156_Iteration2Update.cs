using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SIGEO.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Iteration2Update : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "id_cliente",
                table: "pedido",
                newName: "id_venta");

            migrationBuilder.AddColumn<decimal>(
                name: "descuento",
                table: "venta",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<Guid>(
                name: "id_usuario",
                table: "venta",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "subtotal",
                table: "venta",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<bool>(
                name: "tiene_lunas",
                table: "venta",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "fecha_estimada",
                table: "pedido",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<int>(
                name: "id_laboratorio",
                table: "pedido",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<long>(
                name: "id_prescripcion",
                table: "pedido",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<string>(
                name: "observaciones",
                table: "pedido",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "detalle_venta",
                columns: table => new
                {
                    id_detalle_venta = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_venta = table.Column<long>(type: "bigint", nullable: false),
                    id_producto = table.Column<long>(type: "bigint", nullable: true),
                    tipo_item = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    descripcion = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    cantidad = table.Column<int>(type: "integer", nullable: false),
                    precio_unitario = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    subtotal = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_detalle_venta", x => x.id_detalle_venta);
                    table.ForeignKey(
                        name: "FK_detalle_venta_venta_id_venta",
                        column: x => x.id_venta,
                        principalTable: "venta",
                        principalColumn: "id_venta",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "laboratorio_optico",
                columns: table => new
                {
                    id_laboratorio = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    ruc = table.Column<string>(type: "character varying(11)", maxLength: 11, nullable: true),
                    telefono = table.Column<string>(type: "text", nullable: true),
                    direccion = table.Column<string>(type: "text", nullable: true),
                    activo = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_laboratorio_optico", x => x.id_laboratorio);
                });

            migrationBuilder.CreateTable(
                name: "medio_pago",
                columns: table => new
                {
                    id_medio_pago = table.Column<short>(type: "smallint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nombre = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    activo = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_medio_pago", x => x.id_medio_pago);
                });

            migrationBuilder.CreateTable(
                name: "pago",
                columns: table => new
                {
                    id_pago = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_venta = table.Column<long>(type: "bigint", nullable: false),
                    id_usuario = table.Column<Guid>(type: "uuid", nullable: true),
                    fecha_pago = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    monto_total = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    es_anticipo = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pago", x => x.id_pago);
                    table.ForeignKey(
                        name: "FK_pago_venta_id_venta",
                        column: x => x.id_venta,
                        principalTable: "venta",
                        principalColumn: "id_venta",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "producto",
                columns: table => new
                {
                    id_producto = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    codigo = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    nombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    precio = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    stock = table.Column<int>(type: "integer", nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_producto", x => x.id_producto);
                });

            migrationBuilder.CreateTable(
                name: "detalle_pago",
                columns: table => new
                {
                    id_detalle_pago = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_pago = table.Column<long>(type: "bigint", nullable: false),
                    id_medio_pago = table.Column<short>(type: "smallint", nullable: false),
                    monto = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    monto_recibido = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    vuelto = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    referencia = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_detalle_pago", x => x.id_detalle_pago);
                    table.ForeignKey(
                        name: "FK_detalle_pago_pago_id_pago",
                        column: x => x.id_pago,
                        principalTable: "pago",
                        principalColumn: "id_pago",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_venta_numero_venta",
                table: "venta",
                column: "numero_venta",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_detalle_pago_id_pago",
                table: "detalle_pago",
                column: "id_pago");

            migrationBuilder.CreateIndex(
                name: "IX_detalle_venta_id_venta",
                table: "detalle_venta",
                column: "id_venta");

            migrationBuilder.CreateIndex(
                name: "IX_pago_id_venta",
                table: "pago",
                column: "id_venta");

            migrationBuilder.CreateIndex(
                name: "IX_producto_codigo",
                table: "producto",
                column: "codigo",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "detalle_pago");

            migrationBuilder.DropTable(
                name: "detalle_venta");

            migrationBuilder.DropTable(
                name: "laboratorio_optico");

            migrationBuilder.DropTable(
                name: "medio_pago");

            migrationBuilder.DropTable(
                name: "producto");

            migrationBuilder.DropTable(
                name: "pago");

            migrationBuilder.DropIndex(
                name: "IX_venta_numero_venta",
                table: "venta");

            migrationBuilder.DropColumn(
                name: "descuento",
                table: "venta");

            migrationBuilder.DropColumn(
                name: "id_usuario",
                table: "venta");

            migrationBuilder.DropColumn(
                name: "subtotal",
                table: "venta");

            migrationBuilder.DropColumn(
                name: "tiene_lunas",
                table: "venta");

            migrationBuilder.DropColumn(
                name: "fecha_estimada",
                table: "pedido");

            migrationBuilder.DropColumn(
                name: "id_laboratorio",
                table: "pedido");

            migrationBuilder.DropColumn(
                name: "id_prescripcion",
                table: "pedido");

            migrationBuilder.DropColumn(
                name: "observaciones",
                table: "pedido");

            migrationBuilder.RenameColumn(
                name: "id_venta",
                table: "pedido",
                newName: "id_cliente");
        }
    }
}

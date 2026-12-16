using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SIGEO.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Iteration1Update : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "pedido",
                columns: table => new
                {
                    id_pedido = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_cliente = table.Column<long>(type: "bigint", nullable: false),
                    numero_pedido = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    fecha_pedido = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    total = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    saldo = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pedido", x => x.id_pedido);
                });

            migrationBuilder.CreateTable(
                name: "prescripcion",
                columns: table => new
                {
                    id_prescripcion = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_cliente = table.Column<long>(type: "bigint", nullable: false),
                    fecha_prescripcion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    od_esfera = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    od_cilindro = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    od_eje = table.Column<short>(type: "smallint", nullable: true),
                    oi_esfera = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    oi_cilindro = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    oi_eje = table.Column<short>(type: "smallint", nullable: true),
                    adicion = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    distancia_pupilar = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: true),
                    observaciones = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_prescripcion", x => x.id_prescripcion);
                });

            migrationBuilder.CreateTable(
                name: "usuario",
                columns: table => new
                {
                    id_usuario = table.Column<Guid>(type: "uuid", nullable: false),
                    id_rol = table.Column<short>(type: "smallint", nullable: false),
                    id_sede = table.Column<short>(type: "smallint", nullable: true),
                    usuario = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    correo = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    clave_hash = table.Column<string>(type: "text", nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    intentos_fallidos = table.Column<short>(type: "smallint", nullable: false),
                    bloqueado_hasta = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    fecha_registro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_usuario", x => x.id_usuario);
                });

            migrationBuilder.CreateTable(
                name: "venta",
                columns: table => new
                {
                    id_venta = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    id_cliente = table.Column<long>(type: "bigint", nullable: false),
                    numero_venta = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    fecha_venta = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    id_sede = table.Column<short>(type: "smallint", nullable: false),
                    total = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    saldo = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_venta", x => x.id_venta);
                });

            migrationBuilder.CreateIndex(
                name: "IX_usuario_usuario",
                table: "usuario",
                column: "usuario",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "pedido");

            migrationBuilder.DropTable(
                name: "prescripcion");

            migrationBuilder.DropTable(
                name: "usuario");

            migrationBuilder.DropTable(
                name: "venta");
        }
    }
}

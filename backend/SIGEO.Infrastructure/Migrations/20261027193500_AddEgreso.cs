using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;
using SIGEO.Infrastructure.Data;

#nullable disable

namespace SIGEO.Infrastructure.Migrations;

[DbContext(typeof(SigeoDbContext))]
[Migration("20261027193500_AddEgreso")]
public partial class AddEgreso : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "egreso",
            columns: table => new
            {
                id_egreso = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", Npgsql.EntityFrameworkCore.PostgreSQL.Metadata.NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                id_sede = table.Column<short>(type: "smallint", nullable: false),
                id_usuario = table.Column<Guid>(type: "uuid", nullable: true),
                fecha = table.Column<DateTime>(type: "date", nullable: false),
                categoria = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                descripcion = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                comprobante = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                monto = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_egreso", x => x.id_egreso);
                table.CheckConstraint("CK_egreso_monto_positivo", "monto > 0");
                table.ForeignKey(
                    name: "FK_egreso_sede_id_sede",
                    column: x => x.id_sede,
                    principalTable: "sede",
                    principalColumn: "id_sede",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_egreso_usuario_id_usuario",
                    column: x => x.id_usuario,
                    principalTable: "usuario",
                    principalColumn: "id_usuario",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateIndex(
            name: "ix_egreso_id_sede_fecha",
            table: "egreso",
            columns: new[] { "id_sede", "fecha" });

        migrationBuilder.CreateIndex(
            name: "ix_egreso_id_usuario",
            table: "egreso",
            column: "id_usuario");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "egreso");
    }

    protected override void BuildTargetModel(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity("SIGEO.Domain.Entities.Egreso", entity =>
        {
            entity.Property<long>("IdEgreso")
                .ValueGeneratedOnAdd()
                .HasColumnType("bigint")
                .HasColumnName("id_egreso");

            NpgsqlPropertyBuilderExtensions.UseIdentityByDefaultColumn(entity.Property<long>("IdEgreso"));

            entity.Property<string>("Categoria")
                .IsRequired()
                .HasMaxLength(30)
                .HasColumnType("character varying(30)")
                .HasColumnName("categoria");
            entity.Property<string>("Comprobante")
                .HasMaxLength(100)
                .HasColumnType("character varying(100)")
                .HasColumnName("comprobante");
            entity.Property<string>("Descripcion")
                .IsRequired()
                .HasMaxLength(200)
                .HasColumnType("character varying(200)")
                .HasColumnName("descripcion");
            entity.Property<DateTime>("Fecha")
                .HasColumnType("date")
                .HasColumnName("fecha");
            entity.Property<short>("IdSede")
                .HasColumnType("smallint")
                .HasColumnName("id_sede");
            entity.Property<Guid?>("IdUsuario")
                .HasColumnType("uuid")
                .HasColumnName("id_usuario");
            entity.Property<decimal>("Monto")
                .HasPrecision(10, 2)
                .HasColumnType("numeric(10,2)")
                .HasColumnName("monto");
            entity.HasKey("IdEgreso");
            entity.HasIndex("IdUsuario");
            entity.HasIndex("IdSede", "Fecha");
            entity.ToTable("egreso", (string)null);
        });
    }
}

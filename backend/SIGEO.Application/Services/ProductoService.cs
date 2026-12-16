using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class ProductoService : IProductoService
{
    // RF-19: categorías de producto que define el SRS
    public static readonly string[] Categorias = { "MONTURAS", "LENTES DE SOL", "ACCESORIOS", "GOTAS O SOLUCIONES" };

    private static string ValidarCategoria(string? categoria) =>
        Validador.ValidarOpcion(categoria?.Trim().ToUpper(), Categorias,
            "ELIJA UNA CATEGORÍA: MONTURAS, LENTES DE SOL, ACCESORIOS O GOTAS O SOLUCIONES");

    private readonly IProductoRepository _productoRepository;
    private readonly IInventarioRepository _inventarioRepository;

    public ProductoService(
        IProductoRepository productoRepository,
        IInventarioRepository inventarioRepository)
    {
        _productoRepository = productoRepository;
        _inventarioRepository = inventarioRepository;
    }

    public async Task<List<Producto>> ListarProductosAsync(string? criterio = null, string? categoria = null, bool incluirDeBaja = false)
    {
        return await _productoRepository.ObtenerTodosAsync(criterio, categoria, incluirDeBaja);
    }

    public async Task<Producto?> ObtenerPorIdAsync(long idProducto)
    {
        return await _productoRepository.ObtenerPorIdAsync(idProducto);
    }

    public async Task<Producto> RegistrarProductoAsync(CrearProductoRequestDto dto)
    {
        Validador.ValidarPresente(!string.IsNullOrWhiteSpace(dto.Codigo) && !string.IsNullOrWhiteSpace(dto.Nombre));

        var existente = await _productoRepository.ObtenerPorCodigoAsync(dto.Codigo.Trim().ToUpper());
        if (existente != null)
        {
            throw new InvalidOperationException("EL CÓDIGO DE PRODUCTO YA EXISTE");
        }

        ValidarPrecios(dto.PrecioVenta, dto.CostoAdquisicion);

        var producto = new Producto
        {
            Codigo = dto.Codigo.Trim().ToUpper(),
            Nombre = dto.Nombre.Trim(),
            Categoria = ValidarCategoria(dto.Categoria),
            PrecioVenta = dto.PrecioVenta,
            CostoAdquisicion = dto.CostoAdquisicion,
            Stock = dto.StockInicial,
            Estado = "ACTIVO",
            FechaRegistro = DateTime.UtcNow
        };

        // RD-06: el mínimo es 3 si no se indica; 0 es válido (sin alerta), un negativo no (MSG-18)
        Validador.ValidarRango(dto.StockMinimo, 0, 10000, "EL VALOR DEL STOCK MÍNIMO DEBE SER POSITIVO");

        var productoGuardado = await _productoRepository.InsertarAsync(producto);

        // Existencias iniciales en la Sede Principal (SIGEO opera con una sola sede)
        var inventario = new Inventario
        {
            IdProducto = productoGuardado.IdProducto,
            IdSede = 1,
            StockInicial = dto.StockInicial,
            StockActual = dto.StockInicial,
            StockMinimo = dto.StockMinimo,
            FechaActualizacion = DateTime.UtcNow
        };

        await _inventarioRepository.InsertarAsync(inventario);

        return productoGuardado;
    }

    public async Task<Producto> ActualizarProductoAsync(long idProducto, ActualizarProductoRequestDto dto)
    {
        var producto = await _productoRepository.ObtenerPorIdAsync(idProducto);
        if (producto == null)
        {
            throw new InvalidOperationException("PRODUCTO NO ENCONTRADO");
        }

        Validador.ValidarPresente(!string.IsNullOrWhiteSpace(dto.Nombre));
        ValidarPrecios(dto.PrecioVenta, dto.CostoAdquisicion);

        producto.Nombre = dto.Nombre.Trim();
        producto.Categoria = ValidarCategoria(dto.Categoria);
        producto.PrecioVenta = dto.PrecioVenta;
        producto.CostoAdquisicion = dto.CostoAdquisicion;

        await _productoRepository.ActualizarAsync(producto);
        return producto;
    }

    public async Task DarDeBajaAsync(long idProducto)
    {
        var producto = await _productoRepository.ObtenerPorIdAsync(idProducto);
        if (producto == null)
        {
            throw new InvalidOperationException("PRODUCTO NO ENCONTRADO");
        }

        await _productoRepository.DarDeBajaAsync(idProducto);
    }

    /// <summary>El precio de venta debe ser positivo y el costo, si se informa, no puede ser negativo.</summary>
    private static void ValidarPrecios(decimal precioVenta, decimal? costoAdquisicion)
    {
        Validador.ValidarCondicion(precioVenta > 0, "VALORES FUERA DE RANGO: El precio de venta debe ser mayor a 0");
        Validador.ValidarCentimos(precioVenta); // RN-05
        Validador.ValidarCondicion(costoAdquisicion is null or >= 0, "VALORES FUERA DE RANGO: El costo no puede ser negativo");
    }
}

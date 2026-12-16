using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class InventarioService : IInventarioService
{
    private readonly IInventarioRepository _inventarioRepository;
    private readonly IProductoRepository _productoRepository;
    private readonly IAlertaService _alertaService;

    public InventarioService(
        IInventarioRepository inventarioRepository,
        IProductoRepository productoRepository,
        IAlertaService alertaService)
    {
        _inventarioRepository = inventarioRepository;
        _productoRepository = productoRepository;
        _alertaService = alertaService;
    }

    public async Task<List<InventarioResponseDto>> ListarPorSedeAsync(short idSede, string? criterio = null)
    {
        var inventarios = await _inventarioRepository.ObtenerPorSedeAsync(idSede, criterio);

        return inventarios.Select(i => new InventarioResponseDto
        {
            IdInventario = i.IdInventario,
            IdProducto = i.IdProducto,
            CodigoProducto = i.Producto?.Codigo ?? string.Empty,
            NombreProducto = i.Producto?.Nombre ?? string.Empty,
            Categoria = i.Producto?.Categoria ?? "MONTURAS",
            PrecioVenta = i.Producto?.PrecioVenta ?? 0,
            IdSede = i.IdSede,
            StockInicial = i.StockInicial,
            StockActual = i.StockActual,
            StockMinimo = i.StockMinimo,
            FechaActualizacion = i.FechaActualizacion
        }).ToList();
    }

    public async Task<Inventario> ActualizarStockMinimoAsync(ActualizarStockMinimoRequestDto dto)
    {
        Validador.ValidarCondicion(dto.StockMinimo >= 0, "EL VALOR DEL STOCK MÍNIMO DEBE SER POSITIVO"); // MSG-18

        var inv = await _inventarioRepository.ObtenerPorIdAsync(dto.IdInventario);
        if (inv == null)
        {
            throw new InvalidOperationException("REGISTRO DE INVENTARIO NO ENCONTRADO");
        }

        inv.StockMinimo = dto.StockMinimo;
        inv.FechaActualizacion = DateTime.UtcNow;

        await _inventarioRepository.ActualizarAsync(inv);

        // Evaluar si con el nuevo umbral se genera una alerta de stock
        await _alertaService.EvaluarYGenerarAlertaAsync(inv);

        return inv;
    }

    /// <summary>
    /// Suma unidades al stock actual (ingreso de mercadería). Se calcula en el servidor sobre el
    /// stock vigente, para no pisar una venta registrada mientras se ingresaba la cantidad.
    /// </summary>
    public async Task<Inventario> AgregarStockAsync(AgregarStockRequestDto dto)
    {
        Validador.ValidarRango(dto.Cantidad, 1, 10000);
        var inv = await _inventarioRepository.ObtenerPorIdAsync(dto.IdInventario);
        if (inv == null)
        {
            throw new InvalidOperationException("REGISTRO DE INVENTARIO NO ENCONTRADO");
        }

        return await AjustarStockAsync(new AjustarStockRequestDto
        {
            IdInventario = dto.IdInventario,
            NuevoStock = inv.StockActual + dto.Cantidad,
            Motivo = $"Ingreso de {dto.Cantidad} unidad(es)"
        });
    }

    public async Task<Inventario> AjustarStockAsync(AjustarStockRequestDto dto)
    {
        Validador.ValidarCondicion(dto.NuevoStock >= 0, "VALORES FUERA DE RANGO: El stock no puede ser negativo");

        var inv = await _inventarioRepository.ObtenerPorIdAsync(dto.IdInventario);
        if (inv == null)
        {
            throw new InvalidOperationException("REGISTRO DE INVENTARIO NO ENCONTRADO");
        }

        inv.StockActual = dto.NuevoStock;
        inv.FechaActualizacion = DateTime.UtcNow;

        await _inventarioRepository.ActualizarAsync(inv);

        // Actualizar stock global del producto sumando todas las sedes
        var inventariosProd = await _inventarioRepository.ObtenerPorProductoAsync(inv.IdProducto);
        int totalStock = inventariosProd.Sum(x => x.IdInventario == inv.IdInventario ? dto.NuevoStock : x.StockActual);

        var producto = await _productoRepository.ObtenerPorIdAsync(inv.IdProducto);
        if (producto != null)
        {
            producto.Stock = totalStock;
            await _productoRepository.ActualizarAsync(producto);
        }

        // Evaluar alerta de stock en tiempo real
        await _alertaService.EvaluarYGenerarAlertaAsync(inv);

        return inv;
    }

    public async Task DescontarStockVentaAsync(long idProducto, short idSede, int cantidad)
    {
        var inv = await _inventarioRepository.ObtenerPorProductoSedeAsync(idProducto, idSede);
        if (inv == null)
        {
            // Si no existe inventario específico de sede, descontar al menos del producto general
            await _productoRepository.DescontarStockAsync(idProducto, cantidad);
            return;
        }

        if (inv.StockActual < cantidad)
        {
            throw new InvalidOperationException("STOCK INSUFICIENTE"); // MSG-10
        }

        inv.StockActual -= cantidad;
        inv.FechaActualizacion = DateTime.UtcNow;
        await _inventarioRepository.ActualizarAsync(inv);

        // Actualizar stock global del producto
        await _productoRepository.DescontarStockAsync(idProducto, cantidad);

        // Disparar evaluación y alerta si cae por debajo del stock mínimo
        await _alertaService.EvaluarYGenerarAlertaAsync(inv);
    }

    public async Task EvaluarAlertasAsync(IEnumerable<long> idsProducto, short idSede)
    {
        foreach (long idProducto in idsProducto.Distinct())
        {
            var inv = await _inventarioRepository.ObtenerPorProductoSedeAsync(idProducto, idSede);
            if (inv != null) await _alertaService.EvaluarYGenerarAlertaAsync(inv);
        }
    }
}

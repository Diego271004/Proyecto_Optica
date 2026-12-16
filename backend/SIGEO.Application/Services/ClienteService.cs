using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class ClienteService : IClienteService
{
    private readonly IClienteRepository _repository;
    private readonly IVentaRepository _ventaRepository;
    private readonly IPedidoRepository _pedidoRepository;
    private readonly IPrescripcionRepository _prescripcionRepository;

    public ClienteService(
        IClienteRepository repository,
        IVentaRepository ventaRepository,
        IPedidoRepository pedidoRepository,
        IPrescripcionRepository prescripcionRepository)
    {
        _repository = repository;
        _ventaRepository = ventaRepository;
        _pedidoRepository = pedidoRepository;
        _prescripcionRepository = prescripcionRepository;
    }

    public async Task<Cliente> RegistrarAsync(ClienteRequestDto dto)
    {
        var existe = await _repository.ExisteDniAsync(dto.Dni);
        if (existe)
        {
            throw new InvalidOperationException("EL CLIENTE YA EXISTE");
        }

        var cliente = new Cliente
        {
            Dni = dto.Dni,
            NombreCompleto = dto.NombreCompleto.Trim(),
            Telefono = dto.Telefono,
            FechaRegistro = DateTime.UtcNow,
            IdSedeRegistro = dto.IdSedeRegistro
        };

        return await _repository.InsertarAsync(cliente);
    }

    public async Task<Cliente> ActualizarAsync(long idCliente, ClienteRequestDto dto)
    {
        var cliente = await _repository.ObtenerPorIdAsync(idCliente);
        if (cliente == null)
        {
            throw new InvalidOperationException("CLIENTE NO ENCONTRADO");
        }

        if (cliente.Dni != dto.Dni)
        {
            var existe = await _repository.ExisteDniAsync(dto.Dni);
            if (existe)
            {
                throw new InvalidOperationException("EL CLIENTE YA EXISTE");
            }
        }

        cliente.Dni = dto.Dni;
        cliente.NombreCompleto = dto.NombreCompleto.Trim();
        cliente.Telefono = dto.Telefono;
        if (dto.IdSedeRegistro.HasValue)
        {
            cliente.IdSedeRegistro = dto.IdSedeRegistro;
        }

        await _repository.ActualizarAsync(cliente);
        return cliente;
    }

    public async Task<List<ClienteListadoResponseDto>> BuscarAsync(string criterio)
    {
        return await _repository.BuscarListadoAsync(criterio);
    }

    public async Task<Cliente?> ObtenerPorIdAsync(long idCliente)
    {
        return await _repository.ObtenerPorIdAsync(idCliente);
    }

    public async Task<HistorialComercialResponseDto> ObtenerHistorialAsync(long idCliente)
    {
        var cliente = await _repository.ObtenerPorIdAsync(idCliente);
        if (cliente == null)
        {
            throw new InvalidOperationException("CLIENTE NO ENCONTRADO");
        }

        // Los tres repositorios comparten el mismo DbContext de la petición y EF Core no admite
        // consultas simultáneas sobre un mismo contexto: se esperan una tras otra (async/await).
        var ventas = await _ventaRepository.ObtenerPorClienteAsync(idCliente);
        var pedidos = await _pedidoRepository.ObtenerPorClienteAsync(idCliente);
        var prescripciones = await _prescripcionRepository.ObtenerPorClienteAsync(idCliente);

        return new HistorialComercialResponseDto
        {
            Cliente = new ClienteResponseDto
            {
                Dni = cliente.Dni,
                NombreCompleto = cliente.NombreCompleto,
                Telefono = cliente.Telefono,
                IdSedeRegistro = cliente.IdSedeRegistro,
                FechaRegistro = cliente.FechaRegistro
            },
            Ventas = ventas.Select(v => new VentaResponseDto
            {
                IdVenta = v.IdVenta,
                IdCliente = v.IdCliente,
                NumeroVenta = v.NumeroVenta,
                FechaVenta = v.FechaVenta,
                IdSede = v.IdSede,
                Total = v.Total,
                Saldo = v.Saldo,
                Estado = v.Estado,
                Detalles = v.Detalles.Select(d => new DetalleCompraDto
                {
                    TipoItem = d.TipoItem,
                    Descripcion = d.Descripcion,
                    Cantidad = d.Cantidad,
                    PrecioUnitario = d.PrecioUnitario,
                    Subtotal = d.Subtotal
                }).ToList()
            }).ToList(),
            Pedidos = pedidos.Select(p => new PedidoResponseDto
            {
                IdPedido = p.IdPedido,
                IdCliente = idCliente,
                NumeroPedido = p.NumeroPedido,
                FechaPedido = p.FechaPedido,
                Total = p.Total,
                Saldo = p.Saldo,
                Estado = p.Estado
            }).ToList(),
            Prescripciones = prescripciones.Select(pr => new PrescripcionResponseDto
            {
                IdPrescripcion = pr.IdPrescripcion,
                IdCliente = pr.IdCliente,
                FechaPrescripcion = pr.FechaPrescripcion,
                OdEsfera = pr.OdEsfera,
                OdCilindro = pr.OdCilindro,
                OdEje = pr.OdEje,
                OiEsfera = pr.OiEsfera,
                OiCilindro = pr.OiCilindro,
                OiEje = pr.OiEje,
                Adicion = pr.Adicion,
                DistanciaPupilar = pr.DistanciaPupilar,
                Observaciones = pr.Observaciones
            }).ToList()
        };
    }
}

/**
 * Realistic sample daily sales rows for 1-click testing in Module 5.
 * Matches SKUs from SAMPLE_DIRTY_INVENTORY for automatic cost & rotation cross-referencing.
 */
export const SAMPLE_DAILY_SALES: Record<string, unknown>[] = [
  {
    Ticket: 'T-1001',
    Fecha: '2026-12-15',
    SKU: 'CAM-001',
    Producto: 'Camisa Polo Azul',
    Cantidad: 3,
    Precio: '$299.00',
    Metodo_Pago: 'Efectivo',
  },
  {
    Ticket: 'T-1002',
    Fecha: '2026-12-15',
    SKU: 'TEN-002',
    Producto: 'Tenis Deportivos Blancos',
    Cantidad: 2,
    Precio: '$899.50',
    Metodo_Pago: 'Tarjeta de crédito',
  },
  {
    Ticket: 'T-1003',
    Fecha: '2026-12-15',
    SKU: 'HOG-008',
    Producto: 'Lámpara Escritorio Led',
    Cantidad: 1,
    Precio: '$1,150.00',
    Metodo_Pago: 'Transferencia SPEI',
  },
  {
    Ticket: 'T-1004',
    Fecha: '2026-12-15',
    SKU: 'ELE-009',
    Producto: 'Audífonos Inalámbricos Pro',
    Cantidad: 2,
    Precio: '$799.00',
    Metodo_Pago: 'Tarjeta débito',
  },
  {
    Ticket: 'T-1005',
    Fecha: '2026-12-15',
    SKU: 'CAM-001',
    Producto: 'Camisa Polo Azul',
    Cantidad: 1,
    Precio: '$299.00',
    Metodo_Pago: 'Efectivo',
  },
];

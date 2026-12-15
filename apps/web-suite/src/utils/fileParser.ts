import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { NormalizedProduct } from '@nichan-retail/shared-types';

/**
 * Parses a CSV or Excel (.xlsx / .xls) file in the browser into an array of row objects.
 */
export async function parseSpreadsheetFile(file: File): Promise<Record<string, unknown>[]> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    return new Promise((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0 && results.data.length === 0) {
            reject(new Error(results.errors[0]?.message ?? 'Error al leer el archivo CSV.'));
            return;
          }
          resolve(results.data);
        },
        error: (err) => {
          reject(new Error(err.message || 'No se pudo procesar el archivo CSV.'));
        },
      });
    });
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('El archivo Excel no contiene hojas.');
    }
    const worksheet = workbook.Sheets[firstSheetName];
    if (!worksheet) {
      throw new Error('No se pudo leer la primera hoja del archivo Excel.');
    }
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });
  }

  throw new Error('Formato no compatible. Sube un archivo .csv, .xlsx o .xls.');
}

/**
 * Exports normalized products to a downloadable CSV file.
 */
export function exportProductsToCsv(
  products: NormalizedProduct[],
  filename = 'inventario-limpio.csv',
): void {
  const rows = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    costPrice: product.costPrice,
    salePrice: product.salePrice,
    stock: product.stock,
    minStockAlert: product.minStockAlert,
    isLowStock: product.isLowStock ? 'Sí' : 'No',
    isAvailable: product.isAvailable ? 'Sí' : 'No',
    description: product.description ?? '',
    imageUrl: product.imageUrl ?? '',
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

import Papa from 'papaparse';
import { RiseFileRow, PayoutFileRow } from '../types';

export const parseCSV = (file: File): Promise<any[]> => {
  return new Promise((resolve) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        // Extract header fields (column names)
        const headerFields = results.meta.fields || [];

        // Log any parse errors but don't reject
        if (results.errors.length > 0) {
          console.warn('CSV parse errors:', results.errors);
        }

        // Pad each row so it has all header keys (missing fields become empty strings)
        const data = (results.data as Record<string, any>[]).map(rawRow => {
          const paddedRow: Record<string, any> = {};
          headerFields.forEach(field => {
            paddedRow[field] = rawRow[field] ?? '';
          });
          return paddedRow;
        });

        resolve(data);
      },
    });
  });
};

export const downloadCSV = (data: any[], filename: string) => {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return true;
    } catch (fallbackErr) {
      document.body.removeChild(textArea);
      return false;
    }
  }
};

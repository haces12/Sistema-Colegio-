import { useState } from 'react';
import CoolAlert from 'coolalertjs/dist/coolalert.js';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { exportarExcel, exportarPDF } from '../utils/exportar.js';

/**
 * Botones "Excel" y "PDF".
 * - obtenerFilas: función async que trae TODAS las filas del filtro actual (no solo la página visible).
 * - filas: alternativa con las filas ya cargadas.
 */
export default function ExportarBotones({ titulo, archivo, columnas, filas, obtenerFilas, filtro }) {
    const [generando, setGenerando] = useState(null);

    async function exportar(tipo) {
        setGenerando(tipo);
        try {
            const datos = obtenerFilas ? await obtenerFilas() : (filas || []);
            if (!datos.length) {
                CoolAlert.show({
                    icon: 'info', title: 'Nada que exportar',
                    text: 'No hay registros con el filtro actual.',
                    confirmButtonText: 'Aceptar', showCancelButton: false
                });
                return;
            }
            const opciones = { titulo, archivo, columnas, filas: datos, filtro };
            if (tipo === 'excel') await exportarExcel(opciones);
            else await exportarPDF(opciones);
        } catch (err) {
            console.error(err);
            CoolAlert.show({
                icon: 'error', title: 'Error al exportar',
                text: err.message || 'No se pudo generar el archivo.',
                confirmButtonText: 'Aceptar', showCancelButton: false
            });
        } finally {
            setGenerando(null);
        }
    }

    return (
        <div className="toolbar-export">
            <button type="button" className="btn excel" disabled={!!generando}
                    onClick={() => exportar('excel')} title="Exportar a Excel">
                <FileSpreadsheet size={16} /> {generando === 'excel' ? 'Generando…' : 'Excel'}
            </button>
            <button type="button" className="btn pdf" disabled={!!generando}
                    onClick={() => exportar('pdf')} title="Exportar a PDF">
                <FileText size={16} /> {generando === 'pdf' ? 'Generando…' : 'PDF'}
            </button>
        </div>
    );
}

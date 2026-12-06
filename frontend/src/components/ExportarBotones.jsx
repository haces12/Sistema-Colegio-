import { useState } from 'react';
import CoolAlert from 'coolalertjs/dist/coolalert.js';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { exportarExcel, exportarPDF } from '../utils/exportar.js';

/**
 * Botones "Excel" y "PDF" para exportar lo que se ve en la tabla
 * (respeta la búsqueda/filtro aplicado).
 */
export default function ExportarBotones({ titulo, archivo, columnas, filas, filtro }) {
    const [generando, setGenerando] = useState(null);

    async function exportar(tipo) {
        if (!filas || filas.length === 0) {
            CoolAlert.show({
                icon: 'info', title: 'Nada que exportar',
                text: 'Primero consulta los registros para que aparezcan en la tabla.',
                confirmButtonText: 'Aceptar', showCancelButton: false
            });
            return;
        }
        setGenerando(tipo);
        try {
            const opciones = { titulo, archivo, columnas, filas, filtro };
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

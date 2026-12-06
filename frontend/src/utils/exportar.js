// Exportación de tablas a Excel (.xlsx) y PDF.
// Las librerías se cargan solo cuando se usan, para que la app abra rápido.

import logoUrl from '../logo1.png';

const NOMBRE_INSTITUCION = 'Sistema de Gestión Escolar';
const COLOR_PRINCIPAL = [59, 79, 224]; // --indigo

function fechaLegible(d = new Date()) {
    return d.toLocaleString('es-HN', { dateStyle: 'medium', timeStyle: 'short' });
}

function fechaArchivo(d = new Date()) {
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Convierte las filas a una matriz de textos/números según las columnas.
function prepararDatos(columnas, filas) {
    return filas.map(fila => columnas.map(c => {
        const v = c.valor(fila);
        return v === null || v === undefined ? '' : v;
    }));
}

function descargar(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function cargarLogo() {
    try {
        const res = await fetch(logoUrl);
        const blob = await res.blob();
        return await new Promise((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(lector.result);
            lector.onerror = reject;
            lector.readAsDataURL(blob);
        });
    } catch (_) {
        return null;
    }
}

/**
 * @param {object} opciones
 * @param {string} opciones.titulo   Ej: 'Estudiantes'
 * @param {string} opciones.archivo  Nombre base del archivo, ej: 'estudiantes'
 * @param {Array<{titulo:string, valor:(fila)=>any, ancho?:number}>} opciones.columnas
 * @param {Array<object>} opciones.filas
 * @param {string} [opciones.filtro] Texto de búsqueda aplicado (se muestra en el reporte)
 */
export async function exportarExcel({ titulo, archivo, columnas, filas, filtro }) {
    const { default: ExcelJS } = await import('exceljs');
    const libro = new ExcelJS.Workbook();
    libro.creator = NOMBRE_INSTITUCION;
    libro.created = new Date();

    const hoja = libro.addWorksheet(titulo.slice(0, 31), {
        views: [{ state: 'frozen', ySplit: 4 }],
        pageSetup: { orientation: columnas.length > 6 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    const ultimaCol = columnas.length;

    // Título y subtítulo
    hoja.mergeCells(1, 1, 1, ultimaCol);
    hoja.getCell(1, 1).value = `${NOMBRE_INSTITUCION} — ${titulo}`;
    hoja.getCell(1, 1).font = { bold: true, size: 14, color: { argb: 'FF3B4FE0' } };

    hoja.mergeCells(2, 1, 2, ultimaCol);
    hoja.getCell(2, 1).value =
        `Generado: ${fechaLegible()} · ${filas.length} registro(s)` + (filtro ? ` · Filtro: "${filtro}"` : '');
    hoja.getCell(2, 1).font = { italic: true, size: 10, color: { argb: 'FF6B7280' } };

    // Encabezados (fila 4)
    const encabezado = hoja.getRow(4);
    columnas.forEach((c, i) => {
        const celda = encabezado.getCell(i + 1);
        celda.value = c.titulo;
        celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B4FE0' } };
        celda.alignment = { vertical: 'middle', horizontal: 'center' };
        celda.border = { bottom: { style: 'thin', color: { argb: 'FF2735A6' } } };
    });
    encabezado.height = 20;

    // Datos
    prepararDatos(columnas, filas).forEach((valores, i) => {
        const fila = hoja.getRow(5 + i);
        valores.forEach((v, j) => { fila.getCell(j + 1).value = v; });
        if (i % 2 === 1) {
            fila.eachCell({ includeEmpty: true }, celda => {
                celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF0F7' } };
            });
        }
    });

    // Anchos de columna automáticos
    columnas.forEach((c, i) => {
        const largo = Math.max(
            c.titulo.length,
            ...filas.map(f => String(c.valor(f) ?? '').length)
        );
        hoja.getColumn(i + 1).width = c.ancho || Math.min(Math.max(largo + 2, 8), 50);
    });

    if (filas.length) {
        hoja.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + filas.length, column: ultimaCol } };
    }

    const buffer = await libro.xlsx.writeBuffer();
    descargar(
        new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `${archivo}_${fechaArchivo()}.xlsx`
    );
}

export async function exportarPDF({ titulo, archivo, columnas, filas, filtro }) {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const horizontal = columnas.length > 6;
    const doc = new jsPDF({ orientation: horizontal ? 'landscape' : 'portrait', unit: 'pt', format: 'letter', compress: true });
    const ancho = doc.internal.pageSize.getWidth();
    const margen = 40;

    const logo = await cargarLogo();
    let x = margen;
    if (logo) {
        doc.addImage(logo, 'PNG', margen, 28, 42, 42, undefined, 'FAST');
        x = margen + 54;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLOR_PRINCIPAL);
    doc.text(titulo, x, 46);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(NOMBRE_INSTITUCION, x, 60);
    const detalle = `Generado: ${fechaLegible()} · ${filas.length} registro(s)` + (filtro ? ` · Filtro: "${filtro}"` : '');
    doc.text(detalle, ancho - margen, 46, { align: 'right' });

    autoTable(doc, {
        startY: 84,
        margin: { left: margen, right: margen, bottom: 40 },
        head: [columnas.map(c => c.titulo)],
        body: prepararDatos(columnas, filas).map(f => f.map(v => String(v))),
        styles: { fontSize: 9, cellPadding: 5, overflow: 'linebreak' },
        headStyles: { fillColor: COLOR_PRINCIPAL, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [238, 240, 247] },
        didDrawPage: () => {
            const alto = doc.internal.pageSize.getHeight();
            doc.setFontSize(8);
            doc.setTextColor(156, 163, 175);
            doc.text(`Página ${doc.getCurrentPageInfo().pageNumber}`, ancho - margen, alto - 20, { align: 'right' });
            doc.text(`${NOMBRE_INSTITUCION} · ${titulo}`, margen, alto - 20);
        }
    });

    if (!filas.length) {
        doc.setFontSize(10);
        doc.setTextColor(107, 114, 128);
        doc.text('No hay registros para mostrar.', margen, 120);
    }

    doc.save(`${archivo}_${fechaArchivo()}.pdf`);
}

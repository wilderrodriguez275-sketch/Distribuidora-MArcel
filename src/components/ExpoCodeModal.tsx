import React, { useState, useMemo } from 'react';
import { X, Copy, Check, Download, Code2, FileJson } from 'lucide-react';
import { REACT_NATIVE_EXPO_FILES } from '../data/reactNativeExpoCode';
import { useCart } from '../context/CartContext';

interface ExpoCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExpoCodeModal: React.FC<ExpoCodeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { catalogDb, products } = useCart();
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  // Format 1: Complete 134-product JSON with id, nombre, presentacion, precio, categoria, estado, imagen_url
  const completeFlatJson = useMemo(() => {
    const arr = products.map((p, idx) => ({
      id: p.codigoId ?? idx + 1,
      nombre: p.nombre,
      presentacion: p.presentacion,
      precio: p.precio ?? 0,
      categoria: p.subcategoria || p.categoria,
      estado: p.estado || (p.disponible ? 'Disponible' : 'Agotada'),
      imagen_url: p.imagen,
    }));
    return JSON.stringify(arr, null, 2);
  }, [products]);

  // Format 2: Array of { producto, imagen_url }
  const exitoProductoUrlJson = useMemo(() => {
    const arr = products.map((p) => ({
      producto: `${p.nombre} ${p.presentacion}`.trim(),
      imagen_url: p.imagen,
    }));
    return JSON.stringify(arr, null, 2);
  }, [products]);

  if (!isOpen) return null;

  const allFiles = [
    {
      filename: 'productos_134_completo.json',
      path: 'src/data/exitoProductImages.json',
      description:
        'JSON oficial integrado de 134 productos con id, nombre, presentacion, precio, categoria, estado e imagen_url.',
      code: completeFlatJson,
    },
    {
      filename: 'imagenes_exito.json (producto / imagen_url)',
      path: 'src/data/imagenes_exito.json',
      description:
        'JSON resumido con "producto" e "imagen_url" desde el CDN de Éxito.',
      code: exitoProductoUrlJson,
    },
    {
      filename: 'catalogo_jerarquico.json',
      path: 'src/data/productos.json',
      description:
        'Base de datos jerárquica (Categorías -> Marcas -> Productos) generada automáticamente desde los 134 productos.',
      code: JSON.stringify(catalogDb, null, 2),
    },
    ...REACT_NATIVE_EXPO_FILES,
  ];

  const activeFile = allFiles[activeTabIdx] || allFiles[0];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeFile.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadActiveJson = () => {
    const blob = new Blob([activeFile.code], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'productos_exito.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expo-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-gray-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#059669] flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="expo-modal-title"
                className="text-base sm:text-lg font-bold text-[#374151] truncate"
              >
                JSON de Imágenes Éxito y Código React Native (Expo)
              </h2>
              <p className="text-xs text-[#4B5563] truncate">
                Copia directamente el JSON de productos con sus enlaces de imagen CDN o los módulos de React Native
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadActiveJson}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Descargar Archivo Actual</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white border border-gray-200 text-[#374151] hover:bg-gray-100 flex items-center justify-center cursor-pointer"
              aria-label="Cerrar ventana"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* File Selector Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-white border-b border-gray-200 overflow-x-auto no-scrollbar shrink-0">
          {allFiles.map((file, idx) => {
            const isSelected = idx === activeTabIdx;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActiveTabIdx(idx)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#374151] text-white'
                    : 'bg-gray-100 text-[#4B5563] hover:text-[#374151]'
                }`}
              >
                {file.filename.includes('.json') ? (
                  <FileJson className="w-3.5 h-3.5 text-[#10B981]" />
                ) : (
                  <Code2 className="w-3.5 h-3.5" />
                )}
                <span>{file.filename}</span>
              </button>
            );
          })}
        </div>

        {/* File Info & Copy Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3 bg-gray-50 border-b border-gray-200 shrink-0">
          <div className="text-xs text-[#4B5563]">
            <span className="font-mono-tabular font-bold text-[#374151]">
              {activeFile.path}
            </span>{' '}
            — {activeFile.description}
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:border-[#10B981] text-xs font-bold text-[#374151] flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#059669]" />
                <span className="text-[#059669]">JSON / Código copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#4B5563]" />
                <span>Copiar contenido</span>
              </>
            )}
          </button>
        </div>

        {/* Code Viewer */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#1F2937] text-gray-100">
          <pre className="text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto">
            <code>{activeFile.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};

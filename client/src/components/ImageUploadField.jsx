import React, { useRef, useState } from 'react';
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ImageUploadField({
  label = 'Image',
  value = '',
  onChange,
  hint = 'JPG, PNG ou WebP — 5 Mo max',
  allowUrl = true,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { notify } = useToast();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadImage(file);
      onChange(res.url);
      notify('Image téléversée avec succès.');
    } catch (err) {
      notify(err.message || 'Échec du téléversement.', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      {label && <label className="label-text">{label}</label>}
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
            {value ? (
              <img src={value} alt="Aperçu" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="h-6 w-6 text-slate-300" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="btn-secondary !px-3.5 !py-2 !text-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Envoi...' : value ? 'Remplacer la photo' : 'Importer une photo'}
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => onChange('')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Retirer
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">{hint}</p>
            {allowUrl && (
              <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Ou coller une URL d’image (https://...)"
                className="input-field !py-1.5 !text-xs"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

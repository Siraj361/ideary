import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { getImageUrl } from '../utils/imageUrl';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_MB = 10;

interface ImagePickerProps {
  file: File | null;            // abhi chuni hui photo
  currentImage?: string | null; // edit mein pehle se lagi photo
  onChange: (file: File | null) => void; // null = photo hatao
}

export const ImagePicker: React.FC<ImagePickerProps> = ({ file, currentImage, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;
    if (!TYPES.includes(selected.type)) return setError('Only JPG, PNG, WEBP or GIF images');
    if (selected.size > MAX_MB * 1024 * 1024) return setError(`Image must be under ${MAX_MB}MB`);
    setError('');
    onChange(selected);
  };

  const src = preview || (file ? '' : getImageUrl(currentImage));

  return (
    <div>
      <input ref={inputRef} type="file" accept={TYPES.join(',')} onChange={handleSelect} className="hidden" />
      {src ? (
        <div className="relative rounded-lg overflow-hidden border border-gray-800 bg-black">
          <img src={src} alt="Selected" className="w-full max-h-72 object-contain" />
          <div className="absolute top-2 right-2 flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black text-white text-sm"
            >
              Change
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Remove photo"
              className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-gray-700 text-sm font-medium text-gray-300 hover:bg-gray-800"
        >
          <ImagePlus className="w-5 h-5 text-green-400" />
          Add photo
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
};

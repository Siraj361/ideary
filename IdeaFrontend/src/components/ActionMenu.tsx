import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

interface ActionMenuProps {
  label: string;
  onEdit?: () => void;
  onDelete?: () => void;
}

// Teen dots wala menu (post aur comment dono par)
export const ActionMenu: React.FC<ActionMenuProps> = ({ label, onEdit, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const choose = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={label}
        aria-expanded={isOpen}
        className="p-1.5 rounded-full text-gray-500 hover:text-white hover:bg-gray-800"
      >
        <MoreHorizontal className="w-5 h-5" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-1 w-32 rounded-lg border border-gray-700 bg-gray-800 py-1 shadow-xl">
          {onEdit && (
            <button type="button" onClick={choose(onEdit)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-200 hover:bg-gray-700">
              <Pencil className="w-4 h-4" />
              Edit
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={choose(onDelete)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-gray-700">
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
};

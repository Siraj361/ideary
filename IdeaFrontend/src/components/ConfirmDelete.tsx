import { useEffect, useRef, useState } from 'react';

interface ConfirmDeleteProps {
  title: string;
  message: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}

// "Pakka delete karna hai?" wala popup
export const ConfirmDelete: React.FC<ConfirmDeleteProps> = ({ title, message, onConfirm, onClose }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const isSubmitting = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !isDeleting && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, isDeleting]);

  const handleConfirm = async () => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    setIsDeleting(true);
    setHasError(false);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Delete failed:', error);
      setHasError(true);
      setIsDeleting(false);
      isSubmitting.current = false;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !isDeleting && onClose()}
    >
      <div role="alertdialog" aria-modal="true" aria-label={title} className="card w-full max-w-sm p-5">
        <h2 className="text-lg font-bold text-white">{title}</h2>
        <p className="mt-2 text-sm text-gray-400">{message}</p>
        {hasError && <p role="alert" className="mt-3 text-sm text-red-400">Could not delete. Please try again.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            autoFocus
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-gray-800 text-gray-200 hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-500 disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};

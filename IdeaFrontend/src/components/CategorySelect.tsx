import { useEffect, useState } from 'react';
import { Category } from '../types/index';
import { apiService } from '../services/api';

const DEFAULT_SLUG = 'general';

interface CategorySelectProps {
  value: string; // category slug, khali ho to General chun leta hai
  onChange: (slug: string) => void;
}

export const CategorySelect: React.FC<CategorySelectProps> = ({ value, onChange }) => {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiService.getCategories()
      .then((list) => {
        if (cancelled) return;
        setCategories(list);
        const fallback = list.find((c) => c.slug === DEFAULT_SLUG) ?? list[0];
        if (!value && fallback) onChange(fallback.slug);
      })
      .catch((err) => console.error('Categories fetch failed', err));
    return () => { cancelled = true; };
  }, []);

  // List na aaye to bhi post ho sakti hai, server khud General laga deta hai
  if (categories.length === 0) return null;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Category"
      className="max-w-[11rem] flex-shrink-0 rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
    >
      {categories.map((c) => (
        <option key={c.slug} value={c.slug}>{c.emoji} {c.name}</option>
      ))}
    </select>
  );
};

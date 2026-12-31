// components/CategoryBadge.tsx
// ✅ PostCard, PostDetail, Profile — har jagah use karo

interface CategoryBadgeProps {
  category?: {
    name:  string;
    slug:  string;
    emoji: string;
    color: string;
  } | null;
  size?: 'sm' | 'md';
  className?: string;
  onClick?: () => void;
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  category,
  size = 'sm',
  className = '',
  onClick,
}) => {
  if (!category) return null;

  const sizeClasses = size === 'sm'
    ? 'px-2.5 py-0.5 text-xs'
    : 'px-3 py-1 text-sm';

  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full font-medium border ${sizeClasses} ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''} ${className}`}
      style={{
        backgroundColor: `${category.color}18`,
        color:           category.color,
        borderColor:     `${category.color}40`,
      }}
    >
      <span>{category.emoji}</span>
      <span>{category.name}</span>
    </span>
  );
};

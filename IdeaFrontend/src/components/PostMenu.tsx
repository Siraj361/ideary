import { useState } from 'react';
import { AuthState, Post } from '../types/index';
import { apiService } from '../services/api';
import { publishPostChange } from '../hooks/usePostUpdates';
import { ActionMenu } from './ActionMenu';
import { ConfirmDelete } from './ConfirmDelete';
import { CreatePostModal, PostDraft } from './CreatePostModal';

interface PostMenuProps {
  post: Post;
  auth: AuthState;
  onDeleted?: () => void;
}

const toDraft = (post: Post): PostDraft => ({
  type: post.type,
  title: post.title ?? '',
  content: post.content,
  categorySlug: post.category?.slug ?? '',
  image: null,
  currentImage: post.image ?? null,
});

// Apni post par Edit / Delete. Doosron ki post par kuch nahi dikhta
export const PostMenu: React.FC<PostMenuProps> = ({ post, auth, onDeleted }) => {
  const [draft, setDraft] = useState<PostDraft | null>(null); // null = edit band
  const [isDeleting, setIsDeleting] = useState(false);

  if (!auth.user || String(auth.user.id) !== String(post.author?.id)) return null;

  const handleSaved = ({ type, title, content, image, category }: Post) => {
    setDraft(null);
    publishPostChange(post.id, { type, title, content, image, category });
  };

  const handleDelete = async () => {
    await apiService.deletePost(post.id);
    onDeleted?.();
    publishPostChange(post.id, null);
  };

  return (
    <>
      <ActionMenu label="Post options" onEdit={() => setDraft(toDraft(post))} onDelete={() => setIsDeleting(true)} />
      {draft && (
        <CreatePostModal
          user={auth.user}
          postId={post.id}
          draft={draft}
          onChange={(changes) => setDraft((prev) => prev && { ...prev, ...changes })}
          onSaved={handleSaved}
          onClose={() => setDraft(null)}
        />
      )}
      {isDeleting && (
        <ConfirmDelete
          title="Delete post?"
          message="This post, its comments and likes will be removed. This cannot be undone."
          onConfirm={handleDelete}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
};

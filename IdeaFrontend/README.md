# Ideary - Modern Social Ideas Platform

A modern, production-ready React + TypeScript web app for sharing ideas and articles.

## Features

- **Share Ideas & Articles** - Post short ideas or long-form articles
- **Social Features** - Like, comment, and follow other users
- **User Profiles** - View user profiles with follower counts and post history
- **Responsive Design** - Beautiful dark mode UI that works on all devices
- **Authentication** - Login and registration system

## Tech Stack

- **React 18** - UI library
- **Vite** - Build tool
- **TypeScript** - Type safety
- **React Router v6** - Client-side routing
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── PostCard.tsx
│   ├── CommentBox.tsx
│   ├── FollowButton.tsx
│   ├── Navbar.tsx
│   └── TrendingSection.tsx
├── pages/              # Page components
│   ├── Home.tsx
│   ├── PostDetail.tsx
│   ├── Login.tsx
│   ├── CreatePost.tsx
│   └── Profile.tsx
├── layout/             # Layout wrapper
│   └── Layout.tsx
├── services/           # API services
│   └── api.ts
├── types/              # TypeScript types
│   └── index.ts
├── App.tsx             # Main app component
├── main.tsx            # Entry point
└── index.css           # Global styles
```

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Features Breakdown

### 🏠 Home Feed
- Browse all ideas and articles
- Like and comment on posts
- View trending topics
- Login prompt for guests

### 📝 Create Post
- Toggle between Idea and Article types
- Add title for articles
- Rich text editor
- Author info display

### 💬 Post Detail
- Full content view
- Comments section
- Like button with counter
- Author profile info
- Share button

### 👤 User Profiles
- User bio and stats
- Follow/Unfollow button
- User's post history
- Follower/Following counts

### 🔐 Authentication
- Modern login UI
- Demo account support
- Session persistence
- Protected routes

## UI/UX Highlights

- **Dark Mode** - Eye-friendly dark theme by default
- **Modern Design** - SaaS-style cards and components
- **Responsive** - Works perfectly on mobile, tablet, and desktop
- **Smooth Animations** - Subtle transitions and hover effects
- **Accessibility** - Semantic HTML and keyboard navigation
- **Loading States** - Skeleton screens and loading indicators

## MockData

The app uses mock data with realistic:
- User profiles with avatars (via DiceBear API)
- Posts and comments
- Trending topics
- Follow relationships

## Next Steps for Production

1. Connect to real backend API
2. Implement real authentication
3. Add image uploads
4. Add more filtering/search
5. Implement notifications
6. Add dark/light mode toggle
7. Add PWA support

---

Built with ❤️ for modern web development.

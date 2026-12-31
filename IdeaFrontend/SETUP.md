# Setup Guide for Ideary Frontend

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm installed

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 3. Login

Use the demo credentials:
- Email: `sara@ideary.com`
- Password: `password`

Or click "Try Demo Account" button.

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally

## Project Features

### ✅ Implemented
- [x] Home feed with ideas and articles
- [x] Post detail page with comments
- [x] User profiles with follow button
- [x] Create post page (ideas & articles)
- [x] Login page with demo account
- [x] Navbar with navigation
- [x] Trending topics section
- [x] Like/Comment buttons with auth checks
- [x] Responsive dark mode design
- [x] Mock API service with sample data

### 📋 Components

**Layout**
- `Navbar` - Navigation with login/profile

**Pages**
- `Home` - Main feed
- `PostDetail` - Full post with comments
- `Login` - Authentication page
- `CreatePost` - Post creation form
- `Profile` - User profile page

**Components**
- `PostCard` - Post preview card
- `CommentBox` - Comments section
- `FollowButton` - Follow/Unfollow
- `TrendingSection` - Trending topics

## Folder Structure

```
IdeaFrontend/
├── src/
│   ├── components/          # Reusable UI components
│   ├── pages/               # Page-level components
│   ├── layout/              # Layout components
│   ├── services/            # API services
│   ├── types/               # TypeScript interfaces
│   ├── App.tsx              # App router
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind imports
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── index.html
└── README.md
```

## Styling

- **Tailwind CSS** - Utility-first CSS framework
- **Dark Mode** - Dark theme by default with Tailwind classes
- **Responsive** - Mobile-first responsive design
- **Custom Components** - Reusable button and card classes in index.css

## TypeScript

- Strict mode enabled
- Full type safety across the app
- Interfaces for all major types (User, Post, Comment, AuthState)

## Routing

Uses React Router v6 with the following routes:

- `/` - Home feed
- `/post/:postId` - Post detail
- `/create` - Create new post
- `/profile/:userId` - User profile
- `/login` - Login page

## Mock Data

The app includes realistic mock data:

**Users**
- saradev - Full-stack developer
- devhub - Tech blogger
- designmaster - UI/UX Designer

**Posts**
- Mix of ideas and articles
- Realistic content
- Comment threads

**Trending Topics**
- #ReactJS, #WebDevelopment, #Coding, #TailwindCSS, #Vite

## Next Steps

To connect to a real backend:

1. Update `src/services/api.ts` with real API endpoints
2. Implement proper authentication with JWT tokens
3. Add error handling and retry logic
4. Implement real-time features (WebSockets)
5. Add file upload for images/avatars

---

For questions or issues, check the README.md file.

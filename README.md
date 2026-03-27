# 🧠 THOUGHT DUMP — Anonymous Thought Sharing Platform

> *Your brain's trash can, but make it aesthetic* ✨
> **Theme:** Purple Haze × Neon Glow × Memes & Emojis Everywhere

---

## 📁 Folder Structure

```
thought-dump/
├── backend/
│   ├── models/
│   │   ├── User.js          — User schema + anonymous name generator
│   │   ├── Thought.js       — Thought schema (content, category, mood, reactions)
│   │   ├── Comment.js       — Comment schema
│   │   └── Report.js        — Report schema
│   ├── routes/
│   │   ├── auth.js          — Register, Login, Admin Login, /me
│   │   ├── thoughts.js      — CRUD + likes + emoji reactions + reports
│   │   ├── comments.js      — Comment CRUD + likes + reports
│   │   └── admin.js         — Admin dashboard API
│   ├── middleware/
│   │   └── auth.js          — JWT protect + adminOnly + checkBlocked
│   ├── server.js            — Express app + MongoDB connection
│   ├── seed.js              — Sample data seeder
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── pages/
    │   ├── login.html       — Login page with meme cards
    │   ├── register.html    — Register with anonymous name preview
    │   ├── feed.html        — Main feed (thoughts, comments, reactions)
    │   └── admin.html       — Admin panel (reports, users, thoughts)
    ├── css/
    │   ├── shared.css       — Design system (Purple Haze × Neon Glow theme)
    │   ├── feed.css         — Feed page styles
    │   └── admin.css        — Admin dashboard styles
    └── js/
        ├── shared.js        — Auth helpers, API fetch, toasts, theme, utils
        ├── feed.js          — Feed logic (posts, likes, reactions, comments)
        └── admin.js         — Admin panel logic
```

---

## 🗄️ Database Schema

### Users Collection
```json
{
  "username": "string (unique, 3–20 chars)",
  "email": "string (unique)",
  "password": "string (bcrypt hashed)",
  "anonymousName": "string (auto-generated, e.g. SilentPanda7823)",
  "isAdmin": "boolean",
  "isBlocked": "boolean",
  "blockedAt": "Date",
  "blockedReason": "string",
  "createdAt": "Date"
}
```

### Thoughts Collection
```json
{
  "content": "string (200–1500 chars)",
  "author": "ObjectId (ref: User — NEVER exposed to frontend)",
  "anonymousName": "string (copied from user at post time)",
  "category": "Love | Life | Study | Confession | Funny | Motivation | Rant | Dream | Other",
  "mood": "Happy | Sad | Angry | Motivated | Anxious | Excited | Confused | Nostalgic | Grateful | Frustrated",
  "likes": "[ObjectId]",
  "reactions": { "😍": "[ObjectId]", "😢": "[ObjectId]", "🔥": "[ObjectId]", ... },
  "isDeleted": "boolean",
  "createdAt": "Date"
}
```

### Comments Collection
```json
{
  "thought": "ObjectId (ref: Thought)",
  "author": "ObjectId (ref: User — NEVER exposed)",
  "anonymousName": "string",
  "content": "string (1–500 chars)",
  "likes": "[ObjectId]",
  "isDeleted": "boolean",
  "createdAt": "Date"
}
```

### Reports Collection
```json
{
  "reporter": "ObjectId (ref: User)",
  "contentType": "thought | comment",
  "contentId": "ObjectId",
  "reason": "Spam | Hate Speech | Harassment | Misinformation | Inappropriate Content | Other",
  "description": "string (optional)",
  "status": "pending | reviewed | resolved | dismissed",
  "createdAt": "Date"
}
```

---

## ⚙️ Prerequisites

- **Node.js** v18+ — https://nodejs.org
- **MongoDB** v6+ running locally — https://www.mongodb.com/try/download/community
- **npm** v9+

---

## 🚀 Setup & Run Instructions

### Step 1: Install MongoDB
Make sure MongoDB is installed and running:
```bash
# macOS (with Homebrew)
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Ubuntu/Linux
sudo systemctl start mongod

# Windows
# Start MongoDB service from Services panel or:
net start MongoDB
```

### Step 2: Setup Backend
```bash
cd thought-dump/backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env if needed (defaults work out of the box)
# MONGODB_URI=mongodb://localhost:27017/thoughtdump
# JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
# PORT=5000
```

### Step 3: Seed Sample Data
```bash
# Still in backend/
npm run seed
```

This creates:
- 👤 Admin: `admin@thoughtdump.com` / `admin123`
- 👥 6 test users: `user1@test.com` through `user6@test.com` / `test123`
- 💭 8 sample thoughts across all categories
- 💬 Sample comments on thoughts

### Step 4: Start the Server
```bash
npm start
# or for development with auto-restart:
npm run dev
```

Server starts at: **http://localhost:5000**

### Step 5: Open in Browser
| Page | URL |
|------|-----|
| 🏠 Login | http://localhost:5000 |
| ✍️ Register | http://localhost:5000/register |
| 📜 Feed | http://localhost:5000/feed |
| 🛡️ Admin Panel | http://localhost:5000/admin |

---

## 🔑 Test Credentials

| Role | Email | Password |
|------|-------|----------|
| 🛡️ Admin | admin@thoughtdump.com | admin123 |
| 👤 User 1 | user1@test.com | test123 |
| 👤 User 2 | user2@test.com | test123 |
| 👤 User 3 | user3@test.com | test123 |

---

## ✨ Feature Checklist

### 🔐 Auth
- [x] Register with username, email, password
- [x] Login with JWT
- [x] Admin login (separate)
- [x] Auto-generated anonymous name (e.g. WackyUnicorn4821)
- [x] Password hashing with bcrypt

### 📝 Thoughts
- [x] Post thoughts anonymously (200–1500 chars)
- [x] Category + Mood selection
- [x] Character count with live validation
- [x] Feed with latest/trending/oldest sorting
- [x] Search by keywords (MongoDB text index)
- [x] Filter by category + mood
- [x] Pagination (8 per page)
- [x] Auto-refresh every 60 seconds
- [x] Copy & Share buttons

### ❤️ Interactions
- [x] Like/Unlike (once per user)
- [x] 8 emoji reactions (😍😢🔥😂😡🤯👏💔)
- [x] Toggle reactions on/off
- [x] Float-up emoji micro-animation on react

### 💬 Comments
- [x] Add anonymous comments
- [x] View all comments per thought
- [x] Like/Unlike comments
- [x] Report comments

### 🔥 Trending
- [x] Sidebar trending list (top 8 by likes)
- [x] Mood stats bar chart
- [x] Meme rotator widget

### 🚨 Reports
- [x] Report thoughts with reason + description
- [x] Report comments
- [x] Reports stored in DB with reporter, reason, timestamp, status

### 🌙 Dark/Light Mode
- [x] Toggle button in navbar
- [x] Preference saved to localStorage

### 🛑 Admin Panel
- [x] Separate admin login
- [x] Dashboard with 6 stat cards
- [x] Recent reports + top thoughts overview
- [x] Full reports table with status filter
- [x] Update report status (resolve/dismiss/reset)
- [x] Delete thoughts and comments
- [x] User management table
- [x] Block/Unblock users with reason
- [x] Blocked users cannot post, comment, or react

### 🎨 UI/UX
- [x] Purple Haze × Neon Glow theme
- [x] Floating emoji meme background animation
- [x] Card hover effects + glow shadows
- [x] Neon text effects
- [x] Toast notifications (success/error/info)
- [x] Loading spinners + shimmer effects
- [x] Responsive design (mobile, tablet, desktop)
- [x] Smooth animations on card appear
- [x] Floating ✍️ FAB button to post

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| POST | /api/auth/admin/login | Admin login |
| GET | /api/auth/me | Get current user |

### Thoughts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/thoughts | Feed (with ?page, ?sort, ?category, ?mood, ?search) |
| GET | /api/thoughts/trending | Top liked thoughts |
| GET | /api/thoughts/:id | Single thought |
| POST | /api/thoughts | Post thought (auth required) |
| POST | /api/thoughts/:id/like | Toggle like |
| POST | /api/thoughts/:id/react | Emoji reaction |
| POST | /api/thoughts/:id/report | Report thought |

### Comments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/thoughts/:id/comments | Get comments |
| POST | /api/thoughts/:id/comments | Add comment |
| POST | /api/thoughts/:id/comments/:cid/like | Like comment |
| POST | /api/thoughts/:id/comments/:cid/report | Report comment |

### Admin (requires admin JWT)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/stats | Dashboard stats |
| GET | /api/admin/reports | All reports |
| PATCH | /api/admin/reports/:id | Update report status |
| DELETE | /api/admin/thoughts/:id | Delete thought |
| DELETE | /api/admin/comments/:id | Delete comment |
| GET | /api/admin/users | All users |
| PATCH | /api/admin/users/:id/block | Block/Unblock user |
| GET | /api/admin/thoughts | All thoughts (admin view) |

---

## 🔒 Security Notes

- User `author` field is **never** returned in API responses (only `anonymousName`)
- JWT tokens expire in 7 days
- Rate limiting: 200 requests per 15 minutes
- Blocked users are prevented at middleware level
- Passwords hashed with bcrypt (12 rounds)
- Input validation on all POST endpoints

---

## 🐛 Troubleshooting

**MongoDB connection failed?**
- Make sure MongoDB is running: `mongod --version`
- Check your MONGODB_URI in `.env`

**Port already in use?**
- Change PORT in `.env` or kill the process on port 5000

**Seed fails?**
- Make sure MongoDB is running before seeding
- Try running `npm run seed` again

---

*Built with 💜 + chaos energy. Purple Haze × Neon Glow × Memes & Emojis.*

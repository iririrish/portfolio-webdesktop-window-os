# Web Desktop

A Windows 11-style desktop that runs in the browser. Visitors get a public desktop they can explore and play with; the owner gets a private `/admin` desktop to manage the permanent content.

> **Status:** Phases 1–4 are written. Phases 5–7 are planned (see the roadmap). Follow [docs/SETUP.md](docs/SETUP.md) to run it and to set up Supabase and Vercel. Check the build once on a Vercel preview before relying on it.

## What works now

| Area | Features |
|---|---|
| Desktop | Wallpaper, centered taskbar, Start menu with search, tray with clock, desktop icons, right-click menu, light and dark theme |
| Windows | Several at once; drag, resize, minimize, maximize, close; snap by dragging to a screen edge or with `Ctrl+Alt+Arrows`; full-screen windows on phones |
| File Explorer | Grid and list views, search, sort, new folder, upload (drag in or button), rename (F2), delete, drag to move, download, preview of images, PDFs and text |
| Portfolio | Resume viewer (pages, zoom, full screen, download); LinkedIn, GitHub, YouTube and Facebook shortcuts set in `src/lib/links.ts` |
| Apps | Notes (autosave), Paint, Camera, Browser, Media Player, Settings |
| Visitors | Files, notes, drawings and photos are stored in their own browser (IndexedDB). They can never change the owner’s content. |
| Admin (`/admin`) | GitHub sign-in, Admin Console, permanent files and folders in Supabase, wallpaper chosen from uploaded images, draft then **Publish** |

## Roadmap

- **Phase 5:** Widgets (calendar, notes, Spotify), desktop icon and taskbar settings in Admin.
- **Phase 6:** YouTube video app, image viewer, 3D viewer.
- **Phase 7:** Tests, mobile polish, performance, deployment checklist.

## Tech

Next.js (App Router), React, TypeScript, zustand, react-rnd, Fluent UI icons, idb-keyval, Supabase (Auth, Postgres, Storage). Plain CSS with design tokens in `src/app/globals.css`.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

It works without Supabase. The public desktop and the visitor features run fine. `/admin` needs Supabase (see [docs/SETUP.md](docs/SETUP.md)).

## How permissions work

- **Visitors** read only published rows (Row Level Security in Postgres). Their own files stay in the browser.
- **Admin** is whoever’s numeric GitHub id is in the `admins` table. The database checks it on every write (`is_admin()`). Hiding buttons is not what protects the data.
- No secret or service-role key is used anywhere. Only the public project URL and anon key are in the app.
- New files and folders stay drafts until **Publish**. Renames and deletes take effect immediately.

## Project layout

```
src/app/            pages: / (public), /admin, /auth/callback
src/desktop/        Desktop, Window (taskbar, Start menu and tray are in Desktop.tsx)
src/wm/store.ts     window manager state
src/apps/           one folder per app, registered in registry.tsx
src/fs/             fs.ts (visitor + admin file layer), remote.ts (Supabase)
src/lib/            supabase clients, site config, preferences
supabase/migrations tables, security policies, publish function
docs/               setup guide
```

## Add an app

1. Create `src/apps/myapp/MyApp.tsx` (a normal React component).
2. In `src/apps/registry.tsx`, add one entry to `APPS`: `title`, `icon`, `el`, optional `size: [width, height]`, optional `adminOnly: true`.

It then appears on the desktop, taskbar and Start menu in both environments.

## Keyboard

`Ctrl+Alt+←` / `→` snap left / right · `Ctrl+Alt+↑` maximize · `Ctrl+Alt+↓` restore · `F2` rename · `Delete` delete · `Esc` close menus.

## Licenses and assets

- Font: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (OFL)
- Icons: [Tabler Icons](https://github.com/tabler/tabler-icons) (MIT) and [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) (MIT). No Microsoft icons or wallpapers are used.
- The wallpaper in `public/wallpapers/` is user-provided artwork. Use only art you have the right to use.
- If you copy code or assets from other open-source projects, keep their license notices.

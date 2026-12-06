# Changelog

## Descriptions in the side preview
- Pictures and PDFs show a description under the File Explorer preview.

## Sync for two admins
- A Sync button in /admin combines both people's desktop changes; Publish shows them to visitors.

## Apps stay in place
- Visitors can't move or remove app icons.

## Icon size is admin only
- Visitors always see medium icons.

## Pink widgets
- Widgets are pink again, about 15% see-through.

## Clear widgets and About Me picture
- Widget positions are remembered; widgets are see-through.
- The shrink button appears only when pointing at a widget.
- Bigger desktop icons.
- About Me is a picture, uploaded in the Admin Console.

## Photo booth and taskbar
- Webcam redesigned as a photo booth with 4 filters and 4 effects.
- Apps can be removed from the desktop and pinned to the taskbar.
- Settings moved to Start; layout reset is admin only.
- Saved notes go into a My Notes folder.
- Widgets can be shrunk; scrollbars are thin.

## Pink widgets and desktop notes
- Removed the Browser app, Spotify app and Music folder (the music widget stays).
- Notes can be saved to the desktop, from the Notes app or the Notes widget.
- Separate wallpaper for portrait screens (set in Admin Console).
- New clock, calendar, notes and music widgets; new Settings layout.
- Video icons are the same size as the other icons.

All notable changes to this project. Dates are 2026-12-01 (the scaffold was written in one session).

## [Unreleased]
- Added: About Me, Projects, clock/calendar/note widgets, fuller Settings.
- Changed: desktop folders open in File Explorer; files can be moved with cut/paste or drag; photos and drawings save to Pictures; no padlocks; videos not listed in Start; Websites folder removed.
- Fixed: admin renames, moves and deletes wait for Publish (needs `0002_pending_changes.sql`).
- Changed: pink glass colors; social shortcuts open in a new tab again.
- Added: files in `public/files` appear in File Explorer, including `.url` website shortcuts and folder emblems.
- Changed: rounded glass look replaces the pixel theme.
- Added: Windows 11-style right-click menus with submenus, Start menu with places sidebar, quick settings panel, icon sizes, Properties.
- Changed: soft pixel theme (light by default); Paint, Notes and Webcam redesigned.
- Changed: LinkedIn, GitHub, YouTube and Facebook open in windows inside the site.
- Added: Spotify widget and app (`src/lib/spotify.ts`); custom app icons (`src/lib/icons.ts`).
- Added: desktop folders, cut/paste, drag into folders, multi-select, Refresh (all saved in the visitor's browser).
- Changed: app and folder icons now use Tabler Icons (MIT).
- Added: right-click menus on desktop icons and in File Explorer; calendar popup from the clock.
- Added: YouTube video shortcuts and player (list in `src/lib/videos.ts`).
- Added: Paint tool column, color palette, fill, color picker, text, undo/redo.
- Changed: dark, square, compact desktop style (dark by default); taskbar shows open windows with labels and a search button.
- Added: draggable desktop icons (remembered per browser, double-click to open); Explorer back/forward and details view.
- Added: Resume app with PDF viewer (pdfjs-dist, Apache-2.0); social link shortcuts.
- Fixed: database grants for the API roles; setup guide branch and redirect instructions.
- Planned: Phase 5 (widgets, social apps, admin settings), Phase 6 (video app, viewers), Phase 7 (tests, polish).

## [0.4.0] Phase 4: Supabase, admin and publishing
### Added
- Supabase schema and security policies (`supabase/migrations/0001_init.sql`): `admins`, `desktop_config`, `nodes`, public storage bucket `assets`.
- GitHub sign-in at `/admin`, with a server-side admin check and a session-refresh middleware.
- Admin mode in File Explorer: permanent files and folders stored in Supabase; 10 MB upload cap.
- Admin Console app: choose wallpaper (draft), **Publish** (one database transaction).
- Public desktop reads the published wallpaper (cached for 60 seconds) and published files.
### Security
- Admin identity comes from `auth.identities` (set by Supabase at GitHub login), not `user_metadata`, which users can edit.
- `publish()` is callable only by signed-in users and re-checks `is_admin()` inside.
### Known limits
- Only new files, folders and the wallpaper are drafts. Renames, moves and deletes apply immediately.
- No image compression for admin uploads yet.
- Draft file URLs are unguessable, but anyone who gets one can open it (public bucket).

## [0.3.0] Phase 3: Apps
### Added
- Paint (pen, eraser, line, rectangle, ellipse, color, size, clear, export PNG, save to This PC).
- Camera (permission prompt, photo preview, download, save to This PC).
- Browser (address bar, own back/forward history, Google search in a new tab, “Open in new tab”; http/https only).
- Media Player (local audio and video with the browser’s controls).
### Known limits
- No undo in Paint. Many sites refuse to load inside the Browser frame.
- No separate PDF or image viewer, no 3D viewer, no Markdown in Notes (planned).

## [0.2.0] Phase 2: File Explorer
### Added
- File Explorer with grid and list views, sidebar, path bar, search, sort, new folder, upload (button or drag), inline rename, delete, drag-to-move, download, previews.
- Visitor storage in IndexedDB (25 MB per file); name clashes become `name (2)`.
- Read-only permanent folders (Documents, Pictures, Videos).

## [0.1.0] Phase 1: Desktop foundation
### Added
- Next.js project, wallpaper, centered taskbar, Start menu with search, tray with clock.
- Window manager (drag, resize, minimize, maximize, restore, close, focus order, edge snap, keyboard snap).
- Desktop icons, right-click menu, light and dark theme saved in the browser, mobile full-screen windows.
- Notes and Settings apps.
### Known limits
- No snap-layout popup, no icon dragging, no notifications.

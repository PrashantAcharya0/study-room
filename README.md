# Study Room

A calm study and work timer in the browser, with a Pomodoro timer, Spotify music, a to-do list, notes and custom wallpapers.

## Features

- **Pomodoro timer:** focus, short break and long break modes with adjustable lengths. A long break comes after every 4 focus sessions.
- **Alarm:** 7 built-in sounds (chime, bell, digital beep, marimba, gong, soft rise, alarm clock) or upload your own, with adjustable volume.
- **Music:** paste a Spotify link (playlist, album or song) or a YouTube link (video, playlist or live stream). It keeps playing when the panel is closed, and **Clear** removes it.
- **To-do list:** add tasks, tick them off, and pick one to show under the timer. Drag tasks by their handle to reorder them (mouse, touch, or ↑/↓ keys). Clear completed tasks or clear all, with Undo.
- **Notes:** a small rich-text editor with bold, italic, underline, strikethrough, headings, bullet and numbered lists, and left/centre/right alignment. Notes save automatically as you type. Copy them in one click, or clear them with Undo.
- **Wallpaper:** upload your own image, choose a preset or paste an image link, and darken it with a slider.
- **Full screen mode** and keyboard shortcuts (**Space** starts or pauses the timer, **Esc** closes panels).

Everything is saved in your browser using `localStorage`. There's no account and no server.

## Project structure

```
study-room/
├── index.html   # page structure
├── style.css    # styling
└── script.js    # timer, music, to-do, notes, wallpaper logic
```

## Run locally

Open `index.html` in a browser. In VS Code, you can also use the **Live Server** extension.

## Deploy

Push this repository to GitHub, then import it on [Vercel](https://vercel.com). No build settings are needed.

## Built with

HTML, CSS and JavaScript, with no frameworks. Icons from [Lucide](https://lucide.dev), loaded from a CDN. If they can't load (offline), buttons show text labels instead.

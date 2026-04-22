# Chess Royal

Chess Royal is a React chess game with a polished dark theme, solo play against a simple AI, and local two-player mode.

## Features

- Solo mode against AI
- Three AI difficulty levels: Squire, Knight, and Grand Master
- Local two-player mode on the same screen
- Legal chess moves with check, checkmate, and stalemate detection
- Castling, en passant, and pawn promotion
- Move history with board coordinates
- Captured pieces display
- Board flip option
- Production Docker setup with Nginx

## Tech Stack

- React 18
- Create React App
- JavaScript
- CSS
- Docker
- Nginx

## Project Structure

```text
chess-game/
  public/
    index.html
  src/
    App.js
    App.css
    chess.js
    index.js
  Dockerfile
  docker-compose.yml
  nginx.conf
  package.json
  README.md
```

## Requirements

- Node.js 18 or newer
- npm
- Docker and Docker Compose, only if you want to run the production container

## Run Locally

Install dependencies:

```bash
npm install --legacy-peer-deps
```

Start the development server:

```bash
npm start
```

Open the app at:

```text
http://localhost:3000
```

## Build for Production

```bash
npm run build
```

The production files will be generated in the `build/` directory.

## Run with Docker

Using Docker Compose:

```bash
docker-compose up --build
```

Then open:

```text
http://localhost:3000
```

Using Docker manually:

```bash
docker build -t chess-royal .
docker run -p 3000:80 chess-royal
```

## Available Scripts

```bash
npm start
```

Runs the app in development mode.

```bash
npm run build
```

Builds the app for production.

## Gameplay

From the main menu, choose:

- `Solo Play` to play against the AI
- `Two Players` to play locally with another player

In solo mode, choose a difficulty before starting the game. White always starts first.

## Notes

- The AI uses a minimax search with alpha-beta pruning.
- The Docker image builds the React app and serves the final static files with Nginx.
- This project is frontend-only and does not require a backend server.

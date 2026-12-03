
# Zombie Survival

Zombie Survival is a 2D browser-based survival game developed for the CIS046-3 Software For Enterprise assignment. Play as one human survivor, fight off approaching zombies, and survive increasingly difficult waves.

After losing a life, solve a number puzzle for a chance to earn an extra life.

## Main Features

- Player registration with email verification and login
- Individual player profiles
- 2D top-down survival gameplay
- WASD and arrow-key movement
- Mouse aiming and shooting
- Zombies that chase the player
- Lives, score and increasing difficulty
- Number puzzle challenges for extra lives
- Personal best score
- Individual score tracking
- Leaderboard
- External Banana API integration for image-based puzzles

## Technologies

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Game | HTML Canvas |
| Backend | PHP |
| Database | SQLite |
| API Communication | REST API, Fetch API, JSON |
| Version Control | Git and GitHub |

## Requirements

- PHP 8.1 or later
- SQLite 3 through PHP's PDO SQLite extension
- A modern web browser
- Git
- VS Code (recommended)
- XAMPP, MAMP or PHP built-in development server

## Installation

1. Clone the repository:

   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   ```

2. Enter the project directory:

   ```bash
   cd zombie-survival
   ```

3. Copy `.env.example` to `.env` for local environment-specific settings. Keep secrets and local values in `.env`; `.env.example` should contain placeholders only and is the versioned template. PHP does not load `.env` files automatically, so configure your PHP server to provide those values as environment variables.

4. The SQLite database is created automatically on the first API request. To initialize it manually:

   ```bash
   sqlite3 database/zombie_survival.sqlite < database/schema.sql
   ```

5. Start the PHP development server from the project root:

   ```bash
   php -S 127.0.0.1:8000
   ```

6. Open the application:

   `http://127.0.0.1:8000/frontend/`

7. Configure EmailJS before registering players:

   - Create an EmailJS email service and a template.
   - In the template, set the recipient to `{{to_email}}`, address the player as `{{to_name}}`, and include `{{verification_link}}` as the verification link.
   - Copy the EmailJS public key, service ID and template ID into `frontend/assets/js/emailjs-config.js`.
   - Restrict the EmailJS allowed origins to the deployed site and your local development origin.

   The public key is intended for browser use. Do not put an EmailJS private key in frontend code. Verification links expire after 24 hours, and existing accounts are kept verified during the automatic SQLite schema migration. When an older database file is present and the newly named database does not yet exist, the application continues using the existing file so saved accounts and scores remain available.

## Tests

Run all PHP and JavaScript unit tests from the project root (PHP 8.1+ and Node.js required):

```bash
npm test
```

Run only the PHP or JavaScript suite with `npm run test:php` or `npm run test:js`. To see line, branch and function coverage for the JavaScript modules exercised by unit tests, run `npm run test:coverage`. Canvas gameplay and DOM event flows are browser-level behavior and are not included in this unit-test coverage report.

## Game Controls

| Control | Action |
|---|---|
| W / Arrow Up | Move up |
| A / Arrow Left | Move left |
| S / Arrow Down | Move down |
| D / Arrow Right | Move right |
| Mouse | Aim |
| Left Click | Shoot |
| Space | Shoot |
| P / Escape | Pause or resume |

## Software Engineering Concepts

### 1. Event-Driven Programming
The game responds to keyboard, mouse, button and form events through JavaScript event listeners.

### 2. Interoperability
The frontend communicates with the PHP backend through HTTP requests and JSON. The puzzle module also consumes the external Banana API at `https://marcconrad.com/uob/banana/api.php?out=json&base64=yes`. Banana returns a Base64-encoded PNG in `question` and the numeric answer in `solution`; `frontend/assets/js/puzzles.js` maps those fields to the game's internal puzzle format. The documentation is available at https://marcconrad.com/uob/banana/doc.php.

### 3. Virtual Identity
Players can register, log in and maintain an authenticated session.

### 4. Individual Scores
Each player's completed game scores are stored separately and used to calculate personal best scores and leaderboard rankings.

### 5. Version Control
Git is used to track development progress through meaningful commits and GitHub repository management.

## Project Structure

```text
zombie-survival/
├── frontend/
│   ├── index.html
│   └── assets/
│       ├── css/
│       │   └── styles.css
│       └── js/
│           ├── api.js
│           ├── app.js
│           ├── events.js
│           ├── game.js
│           └── puzzles.js
├── README.md
├── backend/
│   ├── config/
│   ├── api/
│   └── helpers.php
└── database/
    └── schema.sql
```

## Notes

The Banana API integration uses the documented JSON/Base64 endpoint and response format. Local fallback puzzles are used when the external service is unavailable.

## Code and External Sources

The game logic and integration code in this repository was written for this project. GitHub Copilot was used as an AI coding assistant to help implement and explain the Banana API response mapping; the code was reviewed, tested and integrated by the student. The Banana API is an external service provided by Marc Conrad and is consumed according to its documentation. The response mapping is documented in `frontend/assets/js/puzzles.js`. No third-party source code is copied into this repository.

This project is intended for educational purposes.

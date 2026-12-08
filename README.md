# Yatzy Game

[![GitHub Pages](https://img.shields.io/badge/Demo-Live-success)](https://joshdalemonlord.github.io/YatzyGame/)
[![HTML](https://img.shields.io/badge/HTML-12.2%25-orange)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS-23.2%25-blue)](https://developer.mozilla.org/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-64.6%25-yellow)](https://developer.mozilla.org/docs/Web/JavaScript)

A responsive, accessible browser-based Yatzy game built with vanilla HTML, CSS, and JavaScript. Roll and hold dice, complete a full scorecard, track your personal best, and continue a saved game at any time.

**Play now:** [JoshDaLemonLord.github.io/YatzyGame](https://joshdalemonlord.github.io/YatzyGame/)

## Features

- Complete upper and lower Yatzy scorecard
- Three rolls per turn with individual dice holding
- Automatic scoring and upper-section bonus calculation
- Highlights for the highest-value open category
- Undo support for the most recent category score
- Persistent active game and personal best via `localStorage`
- Optional Web Audio sound effects
- Restart confirmation to prevent accidental progress loss
- Mouse, touch, and keyboard controls
- Responsive layout and reduced-motion support
- Accessible controls and live status announcements

## How to Play

1. Roll the dice up to three times during a turn.
2. Select dice to hold them before rolling again.
3. Choose an open category on the scorecard to record the score.
4. Complete all 15 categories to finish the game.
5. Score at least 63 points in the upper section to earn the 50-point bonus.

## Keyboard Controls

| Key | Action |
| --- | --- |
| `Space` | Roll the dice or start a new game |
| `1`–`5` | Hold or release a die |
| `Z` / `Backspace` | Undo the last category score |
| `↑` / `↓` | Navigate scorecard categories |
| `Enter` | Select the focused category |

## Getting Started

The project has no dependencies or build step.

### Run by opening the file

Open `index.html` directly in a modern browser.

### Run with a local server

From the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Project Structure

```text
YatzyGame/
├── index.html    # Page structure and scorecard markup
├── style.css     # Responsive styles and animations
├── script.js     # Game logic, scoring, persistence, and controls
└── README.md     # Project documentation
```

## Built With

- HTML5 for the application structure
- CSS3 for responsive presentation and animation
- Vanilla JavaScript for game state and interaction
- Web Audio API for optional sound effects
- Browser `localStorage` for saved progress and records

## Testing

Run the score-engine tests with Node.js:

```bash
node --test
```

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a focused feature branch.
3. Commit your changes with a clear message.
4. Open a pull request describing the update and its motivation.

## License

No license is currently specified. Until a license is added, all rights remain with the repository owner.

## Author

Created by [Joshua Rollo](https://github.com/JoshDaLemonLord).

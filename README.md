# Yatzy Game

A polished, browser-based Yatzy game with responsive design, keyboard and touch controls, local progress saving, undo support, sound effects, and personal-best tracking.

**Live demo:** https://joshdalemonlord.github.io/YatzyGame/

## Screenshots

<!-- Add screenshots by replacing these placeholders: -->
<!-- ![Yatzy game interface](./docs/screenshot.png) -->

## Features

- Complete Yatzy scorecard with upper and lower sections
- +50 upper-section bonus after reaching 63 points
- Five dice with hold and reroll support
- Suggested best open category highlight
- Undo the most recent category score
- Personal best and active game saved in local storage
- Restart confirmation to help prevent accidental resets
- Optional sound effects
- Mouse, touch, and keyboard navigation
- Responsive layout with reduced-motion support
- Accessible controls and live game status updates

## How to Play

1. Roll the dice up to three times per turn.
2. Select dice to hold them between rolls.
3. Choose an open scorecard category after rolling.
4. Complete all categories to finish the game.
5. Your score is calculated automatically, including the upper-section bonus.

## Keyboard Controls

| Key | Action |
| --- | --- |
| `Space` | Roll the dice or start a new game |
| `1`–`5` | Hold or release a die |
| `Z` or `Backspace` | Undo the last score |
| `↑` / `↓` | Move between scorecard categories |
| `Enter` | Select a focused category |

## Run Locally

This project has no dependencies or build step.

### Option 1: Open directly

Open `index.html` in a modern browser.

### Option 2: Use a local server

From the repository root, run:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Project Structure

```text
.
├── index.html    # Application markup and scorecard
├── script.js     # Game state, scoring, controls, and persistence
├── style.css     # Responsive layout, visuals, and animations
└── README.md
```

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Web Audio API
- Browser `localStorage`

## Testing

The score engine is covered by Node.js tests. Run:

```bash
node --test
```

## Contributing

Contributions are welcome. Please open an issue before substantial changes, and submit focused pull requests with a clear description of the update.

## License

No license is currently specified. All rights remain with the repository owner until a license is added.

## Author

Created by [Joshua Rollo](https://github.com/JoshDaLemonLord).

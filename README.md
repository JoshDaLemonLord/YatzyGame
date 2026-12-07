# Yatzy Game

A browser-based Yatzy game with dice holding, score tracking, undo, saved progress, sound effects, keyboard controls, and a personal best score.

## Play

Open `index.html` in a browser, or visit the [GitHub Pages site](https://joshdalemonlord.github.io/YatzyGame/).

## Controls

- **Space:** Roll dice
- **1–5:** Hold or release a die
- **Z or Backspace:** Undo the last category score
- **Arrow Up/Down:** Move between scorecard categories
- **Enter:** Select a focused category

## Features

- Upper and lower Yatzy score categories
- Upper-section bonus tracking
- Hold-and-reroll turns
- Personal best and game progress saved locally
- Restart confirmation and undo support
- Mouse, touch, and keyboard navigation
- Responsive mobile layout, accessible score controls, and reduced-motion support
- Optional sound effects

## Development

The app has no build step or dependencies. Serve or open the repository root, then load `index.html`.
Run the score-engine tests with `node --test`.

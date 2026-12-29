# Find the Arkenstone

[![Greg the dwarf is thrown across a hall full of gold, and his friends follow](docs/greg.webp)](https://find-the-arkenstone.vercel.app)

A first-person digging game in the browser. Dig through more than a hundred million coins, sell them, buy better tools, hire dwarves, throw the dwarves, and find the one stone under it all.

**[Play it in your browser](https://find-the-arkenstone.vercel.app).** It is free and needs a computer with a keyboard and a mouse.

Made by [@ayanevenknow](https://www.instagram.com/ayanevenknow/). Support it on [Patreon](https://www.patreon.com/cw/Ayaonh).

## Run it

```
npm install
npm run dev
```

`npm start` makes a test build with the debug menu (the key under Escape). `npm run build` makes the public build, without it.

## Where things are

- `src/`: the game. `game.js` holds the rules, `gold.js` the hoard, `view.js` and `shaders.js` the picture.
- `blender/`: scripts that model everything.
- `test/`: bots that play whole rounds. `bash test/all.sh` runs them all.
- `tools/`: pictures, speed tests and the trailer.
- `DIRECTION.md`: why things are the way they are.

This is a fan project. It is not connected to the Tolkien Estate or Middle-earth Enterprises.

## Changes

See [CONTRIBUTING.md](CONTRIBUTING.md). Nothing reaches `main` without a yes from the owner.

## Licence

MIT, see `LICENSE`. The names Arkenstone and Erebor are not ours to license.

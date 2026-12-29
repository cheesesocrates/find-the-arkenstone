# Helping out

Found a bug? [Report it](https://github.com/cheesesocrates/find-the-arkenstone/issues/new?template=problem.yml).

Want to change something?

1. Fork the repository and make a branch.
2. `npm install`, then `npm start` for a test build with the debug menu.
3. Run `bash test/all.sh`. It plays the game by itself, so it takes a few minutes.
4. Open a pull request that says what changes for the player.

Three things matter most here:

- **It must stay fast.** The game has to run well on a laptop's built-in graphics chip. `DIRECTION.md` says how to measure it.
- **No hints about the stone.** No distance, no arrow, no map.
- **Short comments.** One line, 80 characters at most.

#!/bin/sh
# go.sh still open 1 2 3   takes pictures;   go.sh film open   films it
export FILM_WORK="${FILM_WORK:-./film}"
export FILM_OUT="${FILM_OUT:-$FILM_WORK/site}"
if [ "$1" = build ]; then
  npx vite build -c tools/trailer/vite.film.mjs 2>&1 | grep -iE "error|built"
else
  node tools/trailer/run.mjs "$@"
fi

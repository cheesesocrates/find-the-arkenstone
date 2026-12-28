# Runs every test at once; each one writes its own part of the answer.
cd "$(dirname "$0")/.."
out=$(mktemp -d)
for s in 1 2 3; do
  node test/secrets.mjs $s > "$out/a$s" 2>&1 &
  timeout 170 node test/clear.mjs $s > "$out/b$s" 2>&1 &
done
wait
timeout 170 node test/clear.mjs 1 crew > "$out/c1" 2>&1 &
for k in well mouth bell door gong fire; do
  node test/hits.mjs 1 $k > "$out/d$k" 2>&1 &
done
wait
for k in up powers secrets; do
  node test/skills.mjs $k > "$out/e$k" 2>&1 &
done
node test/walls.mjs 1 2 3 > "$out/f" 2>&1 &
node test/settle.mjs 1 > "$out/g" 2>&1 &
node test/walk.mjs 1 > "$out/h" 2>&1 &
node test/bag.mjs 1 > "$out/i" 2>&1 &
node test/roof.mjs > "$out/j" 2>&1 &
node test/stone.mjs 1 20 2 > "$out/k" 2>&1 &
wait
cat "$out"/*
rm -r "$out"

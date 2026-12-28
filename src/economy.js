// Every price and power in one place. No page, no graphics.
export const TOOLS = [
  { name: 'Shovel', coins: 120, r: 0.55, period: 0.42, force: 1 },
  { name: 'Mattock', coins: 300, r: 0.8, period: 0.44, force: 1.7 },
  { name: 'Great spade', coins: 750, r: 1.1, period: 0.46, force: 3 },
  { name: 'Stonebreaker', coins: 1900, r: 1.45, period: 0.5, force: 6 },
  { name: 'Ram drill', coins: 4700, r: 1.85, period: 0.42, force: 11 },
  { name: 'Thunder drill', coins: 11000, r: 2.35, period: 0.41, force: 21 },
  { name: 'Dragon drill', coins: 24000, r: 3, period: 0.4, force: 40 },
  { name: 'Megacook', coins: 48000, r: 3.8, period: 0.4, force: 78 },
  { name: 'Gigacook', coins: 90000, r: 4.8, period: 0.4, force: 150 },
];
// Fused gold by how much is left below: the tool it needs, how many
// shovel blows it takes, and how many swings of gold it pays.
export const GRADES = [
  { left: 1.5, tool: 7, tough: 900, pay: 18 },
  { left: 2.6, tool: 6, tough: 420, pay: 16 },
  { left: 4.4, tool: 4, tough: 115, pay: 14 },
  { left: 999, tool: 4, tough: 115, pay: 14 },
];
// The bulges that stick out of the coins break as one great lump.
export const BULGE = { tool: 3, tough: 150, pay: 34 };
// What treasure pays with each tool, so an early crown is no jackpot.
export const FIND_PAY = [0.08, 0.12, 0.2, 0.35, 0.55, 0.75, 0.9, 1, 1];
export const BAGS = [600, 2200, 7500, 24000, 70000, 200000, 550000, 1500000];
const BAG_NAMES = ['Sack', 'Oxhide bag', 'Iron chest', 'Mine cart', 'Wagon', 'Barge', 'Treasure ship', 'Bottomless vault'];
export const CREW = [0, 1, 3, 7, 14, 26, 45, 75, 120, 190, 300];
const CREW_NAMES = ['', 'Hire Greg', 'Greg and friends', 'A work gang', 'A war band', 'A clan', 'The swarm', 'The great swarm', 'The horde', 'The zerg', 'The endless zerg'];
export const GREGS = ['Greg', 'Gregor', 'Craig', 'Big Greg', 'Greg Junior', 'Grog', 'Also Greg', 'Definitely Greg'];
export const SPEED = [5.4, 6.6, 8, 9.6, 11.5];
export const JUMP = [5, 5.6, 6.3, 7.1, 8];
export const MAX_CREW = 384;
export const ZERG = 40;
export const RAVEN = [0, 0.7, 0.85, 1];
// The crew works at half pace while you are away.
export const AWAY = 0.5;
// Extra gold for all, once this much of the hoard has been dug, in percent.
export const MARKS = [0.5, 1, 2, 4, 7, 11, 16, 25, 40, 60, 100];
export const MARK_PAY = 0.1;
// Each secret also makes all gold worth this much more.
export const SECRET_PAY = 0.08;

const grow = (base, by, n) => Array.from({ length: n }, (_, i) => nice(base * by ** i));

// Rounds a price to two figures so it reads easily.
function nice(v) {
  const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

const n0 = (v) => v.toLocaleString('en');
const x1 = (v) => `×${v < 10 ? Number(v.toFixed(2)) : n0(Math.round(v))}`;

// Powers: the key, and the wait in seconds at each level.
export const POWERS = [
  { id: 'slam', key: 'R', wait: (n) => 11 - n },
  { id: 'keg', key: 'F', wait: (n) => 15 - n * 1.6 },
  { id: 'throw', key: 'G', wait: (n) => 14 - n },
  { id: 'rush', key: 'C', wait: () => 45 },
  { id: 'horn', key: 'H', wait: () => 55 },
  { id: 'dragon', key: 'V', wait: () => 60 },
  { id: 'arrow', key: 'X', wait: () => 20 },
  { id: 'rain', key: 'Z', wait: () => 60 },
  { id: 'party', key: 'T', wait: () => 75 },
];
export const POWER = Object.fromEntries(POWERS.map((p) => [p.id, p]));
// These powers are never for sale: each comes from one secret.
export const GIFTS = { dragon: 'dragon', arrow: 'arrow', rain: 'code', party: 'gongs' };
export const rushPay = (n) => 1.5 + n * 0.25;
export const rushTime = (n) => 7 + n;
export const hornPay = (n) => 2 + n;
export const HORN_TIME = 15;
export const slamHits = (n) => 3 + n * 1.5;
export const kegHits = (n) => 2.5 + n;
export const THROW_HITS = 4;
export const PARTY = { last: 12, pay: 2, crew: 3 };
// Seconds between two dwarves that drop from the ceiling.
export const DROP_WAIT = 25;
// Seconds of doing nothing at all that make the tool dig alone.
export const REST = 60;
// How often a duck lands and blows up.
export const HOPS = 3;
export const NOON = { every: 60, last: 10, pay: 3 };
export const bigSwing = (n) => 2 + n;
export const reach = (n) => (n === 0 ? 0 : 1.5 + n);
export const picksPay = (n) => 1.25 ** n;
export const alePace = (n) => 1 + n * 0.15;
export const hammerHits = (n) => 0.25 * n;
export const fusedSpeed = (n) => 1.2 ** n;
export const fusedPay = (n) => 1 + n * 0.3;
export const chainPart = (n) => (n === 0 ? 0 : 0.2 + n * 0.16);

// text: what it does. stat: the number it changes. v: its value at a level.
export const GROUPS = ['You', 'Powers', 'Greg and friends', 'Gold'];
export const UPGRADES = [
  // You
  { id: 'tool', group: 0, label: (n) => TOOLS[n].name, text: (n) => ['', 'Digs a bigger hole with every swing.', 'Digs a much bigger hole with every swing.', 'The first tool that can break fused gold. Go and smash the bulges.', 'Breaks the fused floor under the coins.', 'Digs faster and wider than any dwarf thought wise.', 'Bites into the second layer of the fused floor.', 'Breaks the last and hardest layer. The stone lies under it.', 'Nothing in this hall can stop it.'][n], stat: 'Coins a swing', v: (n) => n0(TOOLS[n].coins), cost: [1100, 15000, 190000, 2.4e6, 2.6e7, 3.4e8, 1.7e9, 1.2e10] },
  { id: 'bag', group: 0, label: (n) => BAG_NAMES[n], text: 'Carry more coins before you have to sell. A full bag sells for 10% more.', stat: 'Coins it holds', v: (n) => n0(BAGS[n]), cost: grow(700, 9, 7) },
  { id: 'grip', group: 0, label: () => 'Big swing', text: 'Every fifth swing is a giant one. It digs wider and hits fused gold harder too.', stat: 'The fifth swing', v: (n) => (n ? x1(bigSwing(n)) : 'normal'), cost: grow(4000, 8, 6) },
  { id: 'luck', group: 0, label: () => 'Lucky strike', text: 'Now and then a swing sets off a fountain of gold that pays ten times as much.', stat: 'Chance on each swing', v: (n) => `${n * 2}%`, cost: grow(7000, 8, 7) },
  { id: 'hunter', group: 0, label: () => 'Treasure magnet', text: 'Crowns, goblets and jewels jump to you as you walk past, and they are worth more.', stat: 'Treasure pays', v: (n) => x1(2 ** n), cost: grow(6000, 6.5, 9) },
  { id: 'boots', group: 0, label: (n) => ['Boots', 'Boots', 'Goat boots', 'Stag boots', 'Eagle boots'][n], text: 'Run faster and jump higher.', stat: 'Running speed', v: (n) => x1(SPEED[n] / SPEED[0]), cost: grow(1500, 14, 4) },
  { id: 'cloak', group: 0, label: () => 'Raven cloak', text: 'Hold Space in the air to glide over the dunes.', cost: [60000] },
  // Powers
  { id: 'slam', group: 1, key: 'R', label: () => 'Slam', text: 'Leap up and crash down. Blows a crater around you.', stat: 'Swings in one hit', v: (n) => (n ? `${slamHits(n)}` : ''), cost: grow(5000, 14, 6) },
  { id: 'keg', group: 1, key: 'F', label: () => 'Powder keg', text: 'Throw a barrel of powder where you look.', stat: 'Swings in one blast', v: (n) => (n ? `${kegHits(n)}` : ''), cost: grow(20000, 14, 6) },
  { id: 'split', group: 1, need: 'keg', label: () => 'Cluster keg', text: 'The keg bursts into small kegs. They hop away and blow up too.', stat: 'Small kegs', v: (n) => (n ? `${n + 1}` : 'none'), cost: grow(250000, 15, 5) },
  { id: 'throw', group: 1, key: 'G', need: 'crew', label: () => 'Throw Greg', text: 'Throw Greg where you look. He lands like a rock and keeps digging. Each level throws one more friend.', stat: 'Dwarves in one throw', v: (n) => (n ? `${n}` : ''), cost: grow(30000, 13, 6) },
  { id: 'bounce', group: 1, need: 'throw', label: () => 'Bouncy Greg', text: 'Thrown dwarves bounce on and hit the gold again each time they land.', stat: 'Bounces', v: (n) => (n ? `${n}` : 'none'), cost: grow(300000, 24, 4) },
  { id: 'rush', group: 1, key: 'C', label: () => 'Gold rush', text: 'For a few seconds you swing twice as fast and everything you dig pays more.', stat: 'Pay in a rush', v: (n) => (n ? x1(rushPay(n)) : ''), cost: grow(100000, 15, 5) },
  { id: 'horn', group: 1, key: 'H', need: 'crew', label: () => 'War horn', text: 'Everyone runs to you and digs like mad for 15 seconds.', stat: 'Crew pay while it sounds', v: (n) => (n ? x1(hornPay(n)) : ''), cost: grow(200000, 14, 5) },
  // Greg and friends
  { id: 'crew', group: 2, label: (n) => CREW_NAMES[n], text: 'Dwarves who dig on their own, all the time. When you get a better tool, they dig more too.', stat: 'Dwarves', v: (n) => n0(CREW[n]), cost: grow(2000, 6.1, 10) },
  { id: 'picks', group: 2, need: 'crew', label: () => 'Better picks', text: 'Every dwarf digs more with each blow.', stat: 'Each blow digs', v: (n) => x1(picksPay(n)), cost: grow(5500, 7.4, 9) },
  { id: 'ale', group: 2, need: 'crew', label: () => 'Strong ale', text: 'Every dwarf runs and digs faster. You will see it.', stat: 'Crew speed', v: (n) => x1(alePace(n)), cost: grow(8000, 9, 7) },
  { id: 'hammers', group: 2, need: 'crew', label: () => 'War hammers', text: 'The dwarves break fused gold for you, any kind your own tool can break.', stat: 'Hammer power', v: (n) => (n ? `${n * 25}%` : 'none'), cost: grow(400000, 12, 6) },
  // Gold
  { id: 'haggle', group: 3, label: () => 'Haggling', text: 'All gold is worth more: yours, the crew\'s, and every treasure.', stat: 'All gold pays', v: (n) => x1(1.2 ** n), cost: grow(2500, 5.4, 13) },
  { id: 'wedge', group: 3, label: () => 'Steel chisel', text: 'Fused gold breaks in fewer blows and pays more when it bursts.', stat: 'Fused gold pays', v: (n) => x1(fusedPay(n)), cost: grow(150000, 10, 7) },
  { id: 'chain', group: 3, label: () => 'Chain crack', text: 'When fused gold bursts, the cracks run on into everything around it.', stat: 'Damage passed on', v: (n) => `${Math.round(chainPart(n) * 100)}%`, cost: grow(400000, 18, 5) },
  { id: 'ravens', group: 3, label: (n) => ['Ravens', 'Ravens', 'Clever ravens', 'Honest ravens'][n], text: (n) => ['', 'Ravens sell your full bag for you, wherever you are. They keep some of it.', 'The ravens keep less of your gold.', 'The ravens stop stealing.'][n], stat: 'You get', v: (n) => (n ? `${RAVEN[n] * 100}%` : ''), cost: [180000, 1e7, 4e8] },
];
export const BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

// What players paid for things that are no longer sold, to hand it back.
export const GONE = {
  sweep: grow(15000, 30, 4),
  assay: grow(20000, 20, 6),
  smelt: grow(9000, 11, 8),
  night: grow(80000, 120, 3),
  eagle: [900000],
  gregs: grow(30000, 13, 7),
  greg: grow(6000, 7, 11),
  dragon: grow(2e7, 14, 4),
};

// Twenty things the game never mentions, only hints at in the ledger.
// Every gift is a toy that no money can buy.
export const SECRETS = [
  { id: 'dragon', name: 'The sleeper', riddle: 'Something else is buried here. It is breathing.', gift: 'Press V: the dragon burns a path for you.' },
  { id: 'thirteen', name: 'The thirteen', riddle: 'Thirteen little gold dwarves. They like corners.', gift: 'Thirteen golden dwarves join you. Each digs for ten.' },
  { id: 'door', name: 'The thrush door', riddle: 'One guard left his post. Knock where he stood.', gift: 'A second hoard pours into the hall.' },
  { id: 'king', name: 'The king wakes', riddle: 'Come close. Look him in the eye. Do not look away.', gift: 'Buried treasure leaps out of the gold when you walk over it.' },
  { id: 'bell', name: 'Noon', riddle: 'The bell has no rope. You have powder.', gift: 'The bell rings every minute. The crew then earns ×3 for 10 seconds.' },
  { id: 'arrow', name: 'The black arrow', riddle: 'An archer missed. Check the pillars.', gift: 'Press X: shoot it. It tears a trench through the gold.' },
  { id: 'lunch', name: "Greg's lunch", riddle: 'Greg hid it behind a pillar near the scale.', gift: 'It was beans. Thrown dwarves explode.' },
  { id: 'floor', name: 'Rock bottom', riddle: 'There is a floor.', gift: 'Jump again in the air, as often as you like.' },
  { id: 'weight', name: 'What you weigh', riddle: 'Jump, jump, jump by the scale.', gift: 'You land like a boulder. Every jump digs a hole.' },
  { id: 'code', name: 'What goes up', riddle: 'Throw powder straight up. Do not move.', gift: 'Press Z: it rains gold.' },
  { id: 'greg', name: 'GREG', riddle: 'Greg hates being hit. He can count to seven.', gift: 'Greg is a giant. He digs for 25.' },
  { id: 'swarm', name: 'Swarm', riddle: 'Blow the horn. Stay in the middle until it stops.', gift: 'Coins swarm to you. Walking fills your bag.' },
  { id: 'zerg', name: 'Zerg', riddle: 'Throw dwarves. The thirtieth one has friends.', gift: `${ZERG} tiny dwarves join you. They never walk, they run.` },
  { id: 'megacook', name: 'Megacook', riddle: 'A brazier is a stove. Throw something in.', gift: 'Your tool breathes fire. Each swing also burns the gold behind.' },
  { id: 'forge', name: 'The forge wakes', riddle: 'The furnace in the side hall is cold. It eats powder.', gift: 'Your tool is red hot. It breaks fused gold one tool early.' },
  { id: 'gongs', name: 'The dwarf jig', riddle: 'Three gongs. Small, middle, great.', gift: `Press T: everybody dances. All gold ×${PARTY.pay} and the crew ×${PARTY.crew} for ${PARTY.last} seconds.` },
  { id: 'mimic', name: 'Nibbles', riddle: 'One chest is breathing. Hit it.', gift: 'Nibbles follows you around and eats gold for you.' },
  { id: 'well', name: 'A long way down', riddle: 'How deep is the well? Throw a Greg in and listen.', gift: `Every ${DROP_WAIT} seconds a dwarf falls out of the ceiling and smashes the gold.` },
  { id: 'duck', name: 'The duck', riddle: 'Quack.', gift: `Your powder kegs are ducks now. They bounce and blow up ${HOPS} times.` },
  { id: 'idle', name: 'A good rest', riddle: 'Do nothing. For one whole minute.', gift: 'Stand still and your tool digs on its own.' },
];

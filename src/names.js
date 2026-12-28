// Every dwarf in the hall has a name of his own.
import { GREGS } from './economy.js';

const FIRST = 'Bruni Thork Gorm Dolf Magnus Odd Hilda Skarn Borin Ulf Brokk Dagna Rurik Stig Helga Knut Morag Grimble Tordek Axel Bertha Durgin Fargrim Gunnar Ragna Hodd Ivar Kettil Snorri Vigdis Barge Clunk Dorn Egil Freya Gudrun Harbek Ingrid Jorn Korgan Lodin Mungo Nori Orsik Petra Rolf Sigrid Travok Urist Vondal Wulf Yrsa Zigg Alaric Bram Cedric Dunstan Ebba Finn Gerda Hamish Inga Jarl Kolbein Lars Mabel Njord Olga Percy Runa Sven Thyra Uther'.split(' ');
const LAST = 'Ironpants Thunderbelly Goldnose Axebreath Stonechin Beardfire Coinbiter Boomfist Rockbottom Alehammer Two-Hats Grudgekeeper Mudboots Skullcracker Oathbreaker Cheesewright Deepdelver Bronzebum Lavafoot Trollslapper Gravelguts Hammertoe Moonshine Pickaxe Goatwrestler Emberbeard Dragonpoker No-Neck Barrelroll Steelbrow Wobblehelm Firebeard Crowncounter Doomwhistle Rubyteeth Shieldbiter Pebblekicker Stormbrow Cavefart Anvilhead Goblinpuncher Silvertongue Big-Spoon Blackpowder Kneebiter Gemsniffer Bearhugger Loudsnore Forgeheart Potbelly Rumblegut Copperknuckle Eaglepuncher Never-Sleeps Oldboots Quickshovel Tunnelrat Wartface Ghostbeard Honeymead Lost-Again'.split(' ');
const TINY = ['Half Pint', 'Smol Pete', 'Pebble', 'Knee High Ned', 'Crumb', 'Button', 'Tiny Tim Hammer', 'Little Doom', 'Nibs', 'Squeak', 'Thimble', 'Pocket Greg', 'Short Stack', 'Bean', 'Ankle Biter', 'Spud', 'Micro Magnus', 'Pip', 'Acorn', 'Zoomie', 'Snack Size', 'Mini Mungo', 'Gravel', 'Speck', 'Turbo', 'Peanut', 'Low Rider', 'Nugget', 'Dash', 'Sprocket', 'Wee Angus', 'Flea', 'Inch', 'Biscuit', 'Runt the Great', 'Shorty', 'Tater', 'Zip', 'Bolt', 'Smaller Craig'];
const GOLDEN = ['Aurum the First', 'Midas Goldfist', 'Sunbeard', 'Karat the Pure', 'Old King Gleam', 'Ingot the Wise', 'Bullion Bill', 'Lady Glitter', 'Sir Shinealot', 'Dorado the Lost', 'Gilda Everbright', 'Nugget Prime', 'Greg, but Gold'];

// sort: 0 plain, 1 tiny, 2 golden. no: his place among his own sort.
export function nameOf(sort, no) {
  if (sort === 1) {
    return TINY[no % TINY.length];
  }
  if (sort === 2) {
    return GOLDEN[no % GOLDEN.length];
  }
  if (no < GREGS.length) {
    return GREGS[no];
  }
  const n = no - GREGS.length;
  // Each round pairs the first names with other last names.
  const round = Math.floor(n / FIRST.length);
  return `${FIRST[n % FIRST.length]} ${LAST[(n + round * 7) % LAST.length]}`;
}

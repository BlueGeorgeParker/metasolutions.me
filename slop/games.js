/* The troughs, in the order you pass them walking in from the gate: left, right, left, right.
   title  what the board above the trough says
   local  the address when Slop Central runs on Parker's PC (play.js starts the game first, see STARTS there)
   web    the address when Slop Central runs on the website; leave it out while the game isn't online
   join   how friends who dunk into the same trough land in the same game (see together() in main.js)
   A game with neither address gets an empty trough. */
export const GAMES = [
  { id: 'desert', title: 'Cross the Desert 2', local: 'http://localhost:8796/first_version/' },
  { id: 'pillow', title: 'Pillow Fortress', local: 'http://localhost:8797/' },
  { id: 'rocket', title: 'Rocket Delivery Service', local: 'http://localhost:8791/?host=slop' },
  { id: 'wizard', title: 'Wizard Spell Game' },
  { id: 'santa', title: 'Santa Game', local: 'https://rogueacademia.net/santa/', web: '/santa/', join: 'santa' },
  { id: 'footy', title: 'Footy Simulator', local: 'https://bluegeorgeparker.github.io/footy/', web: 'https://bluegeorgeparker.github.io/footy/' },
];

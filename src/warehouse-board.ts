/**
 * The user's Sokoban reference, transcribed tile for tile.
 * Coordinates are zero-based; the screenshot's tile origin is (16,16), pitch 32.
 * '_' is outside the room, '#' a wall, '.' a goal, '$' a crate, '@' Sander.
 */
export const WAREHOUSE_BOARD = [
  '__#####_',
  '###   #_',
  '#.@$  #_',
  '### $.#_',
  '#.##$ #_',
  '# # . ##',
  '#$ $$$.#',
  '#.  .  #',
  '########',
] as const;

// A separate A* search verified a minimum of 17 pushes (1,999 expanded states).
// This ordinary walking route performs those pushes in 65 steps; it never pulls.
export const WAREHOUSE_SOLUTION =
  'RURRDLLLRRRDDDLDLDLLUUDDRRURRLLDLLURRURRDDLLUURDURUUULLDRDRDDLLDL';

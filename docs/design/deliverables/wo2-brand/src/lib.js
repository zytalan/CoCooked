const C = {
  paper:'#FBF6EC', card:'#FFFDF8', paperDeep:'#F3EADA', ink:'#2B211B', muted:'#6B5D52', line:'#E6DAC6', branch:'#BDAC98',
  accent:'#B4532A', link:'#8F3E1D', herb:'#4E6B3A', butter:'#F2C14E',
  night:'#14100C', nightRaised:'#1E1813', nightLine:'#3A2F27', branchNight:'#5C4B3E', nightInk:'#F4EDE2', nightMuted:'#B9AC9C', accentNight:'#E07A4F',
  core:'#FFF3D6', bulb:'#FFD27A', halo:'#F2B84B',
  tags:{ terracotta:'#C8643A', herb:'#6E8B57', butter:'#E9B949', sky:'#7C9BB5', rose:'#D49A93' },
};
let uid = 0;
// Light: halo (radial .55->0) + bulb disc + core.
function light(cx, cy, { halo = 60, bulb = 18, core = 9, haloOp = 0.55, id } = {}) {
  id = id || 'h' + (uid++);
  return `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${halo}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${C.halo}" stop-opacity="${haloOp}"/>` +
    `<stop offset=".35" stop-color="${C.halo}" stop-opacity="${(haloOp*0.42).toFixed(3)}"/>` +
    `<stop offset=".7" stop-color="${C.halo}" stop-opacity="${(haloOp*0.1).toFixed(3)}"/>` +
    `<stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient></defs>` +
    (halo ? `<circle cx="${cx}" cy="${cy}" r="${halo}" fill="url(#${id})"/>` : '') +
    `<circle cx="${cx}" cy="${cy}" r="${bulb}" fill="${C.bulb}"/>` +
    (core ? `<circle cx="${cx}" cy="${cy}" r="${core}" fill="${C.core}"/>` : '');
}
module.exports = { C, light };

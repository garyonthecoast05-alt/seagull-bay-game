// Seagull Bay – Phone Prototype (Phaser 3)
const CELL = 32;
const GRID_W = 30, GRID_H = 20;
const colors = { ground: 0x29434e, grid: 0x3e5c68, ghostOK: 0x66bb6a, ghostBad: 0xef5350 };

const state = {
  coins: 200,
  buildings: [], // {typeId, x, y}
  selected: 'caravan_small'
};

const buildingTypes = {
  caravan_small: { name:'Caravan', w:2, h:3, cost:50, color:0xb0bec5 },
  chip_stand:    { name:'Chips',   w:3, h:3, cost:150, color:0xffd54f },
  arcade:        { name:'Arcade',  w:4, h:3, cost:300, color:0x9575cd }
};

function canPlace(grid, x, y, w, h) {
  if (x < 0 || y < 0 || x + w > GRID_W || y + h > GRID_H) return false;
  for (let i=0;i<w;i++) for (let j=0;j<h;j++) if (grid[x+i][y+j]) return false;
  return true;
}

function setBlocked(grid, x, y, w, h, val) {
  for (let i=0;i<w;i++) for (let j=0;j<h;j++) grid[x+i][y+j] = val;
}

function buildGrid() {
  const g = [];
  for (let x=0;x<GRID_W;x++) { g[x] = []; for (let y=0;y<GRID_H;y++) g[x][y] = false; }
  return g;
}

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#20303a',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width: 800, height: 600 },
  scene: { preload, create, update }
};

let grid, graphics, ghost, lastCell = {x:-1,y:-1};

function preload(){}

function create(){
  graphics = this.add.graphics();
  this.input.addPointer(2); // multi-touch ready
  grid = buildGrid();

  // UI bindings
  document.getElementById('btn-caravan').onclick = () => state.selected = 'caravan_small';
  document.getElementById('btn-chips').onclick   = () => state.selected = 'chip_stand';
  document.getElementById('btn-arcade').onclick  = () => state.selected = 'arcade';
  document.getElementById('btn-save').onclick    = saveGame;
  document.getElementById('btn-load').onclick    = loadGame;

  updateCoins();

  // Place a couple of starters
  placeAt(2,2,'caravan_small');
  placeAt(8,2,'caravan_small');

  this.input.on('pointerdown', (p)=>{
    const cell = screenToCell(this, p.x, p.y);
    tryPlace(cell.x, cell.y);
  });
}

function update(){
  draw();
  const p = this.input.activePointer;
  const cell = screenToCell(this, p.x, p.y);
  if (cell.x !== lastCell.x || cell.y !== lastCell.y) {
    lastCell = cell;
  }
}

function draw(){
  graphics.clear();
  // ground
  graphics.fillStyle(colors.ground, 1);
  graphics.fillRect(0,0,GRID_W*CELL, GRID_H*CELL);

  // grid lines
  graphics.lineStyle(1, colors.grid, 0.6);
  for(let x=0;x<=GRID_W;x++){
    graphics.beginPath(); graphics.moveTo(x*CELL,0); graphics.lineTo(x*CELL, GRID_H*CELL); graphics.strokePath();
  }
  for(let y=0;y<=GRID_H;y++){
    graphics.beginPath(); graphics.moveTo(0,y*CELL); graphics.lineTo(GRID_W*CELL, y*CELL); graphics.strokePath();
  }

  // buildings
  for (const b of state.buildings) {
    const def = buildingTypes[b.typeId];
    graphics.fillStyle(def.color, 1);
    graphics.fillRect(b.x*CELL, b.y*CELL, def.w*CELL, def.h*CELL);
  }

  // ghost
  const p = this.scene ? this.scene.input.activePointer : null;
}

function screenToCell(scene, sx, sy){
  const cam = scene.cameras.main;
  const wx = (sx + cam.worldView.x) / 1;
  const wy = (sy + cam.worldView.y) / 1;
  return { x: Math.floor(wx/CELL), y: Math.floor(wy/CELL) };
}

function rebuildBlockMap(){
  const g = buildGrid();
  for (const b of state.buildings){
    const def = buildingTypes[b.typeId];
    setBlocked(g, b.x, b.y, def.w, def.h, true);
  }
  return g;
}

function tryPlace(x, y){
  const def = buildingTypes[state.selected];
  const g = rebuildBlockMap();
  if (state.coins < def.cost) { flashCoins(); return; }
  if (!canPlace(g, x, y, def.w, def.h)) return;
  state.coins -= def.cost;
  state.buildings.push({typeId: state.selected, x, y});
  updateCoins();
  saveAuto();
}

function placeAt(x,y,typeId){
  const def = buildingTypes[typeId];
  state.buildings.push({typeId, x, y});
}

function updateCoins(){
  document.getElementById('coins').textContent = state.coins;
}

function flashCoins(){
  const el = document.getElementById('coins');
  el.style.transition = 'color 0.2s'; el.style.color = '#ff5252';
  setTimeout(()=>{ el.style.color = '#fff'; }, 200);
}

function saveGame(){
  localStorage.setItem('seagull_bay_save', JSON.stringify(state));
}

function saveAuto(){
  localStorage.setItem('seagull_bay_save', JSON.stringify(state));
}

function loadGame(){
  const s = localStorage.getItem('seagull_bay_save');
  if (!s) return;
  const obj = JSON.parse(s);
  state.coins = obj.coins ?? 200;
  state.buildings = obj.buildings ?? [];
  state.selected = obj.selected ?? 'caravan_small';
  updateCoins();
}

// Auto-load on start if present
window.addEventListener('load', loadGame);
new Phaser.Game(config);

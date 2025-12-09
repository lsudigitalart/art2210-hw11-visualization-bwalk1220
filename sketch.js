let crashData;
let explosions = [];
let trains = [];
let dataIndex = 0;
let trainImg;
let fatalWrecks = 0;
let trainWrecks = 0;
let playOrder = []; 
let currentCrashDateText = '—';

function preload() {
  crashData = loadTable('https://data.brla.gov/resource/7wah-qncc.csv?$limit=50000', 'csv', 'header');
  trainImg = loadImage('train.png', 
    () => console.log('Train image loaded'),
    () => console.log('Train image not found - will draw rectangles instead')
  );
}

function setup() {
  createCanvas(800, 600);
  buildPlayOrder(); 
}

function draw() {
  background(0);
  drawTitle();
  
  if (dataIndex < playOrder.length) {
    processCrash(playOrder[dataIndex]);
    dataIndex++;
  }
  
  // Update and draw explosions
  for (let i = explosions.length - 1; i >= 0; i--) {
    explosions[i].update();
    explosions[i].display();
    if (explosions[i].isDone()) {
      explosions.splice(i, 1);
    }
  }
  
  // Update and draw trains
  for (let i = trains.length - 1; i >= 0; i--) {
    trains[i].update();
    trains[i].display();
    if (trains[i].isDone()) {
      trains.splice(i, 1);
    }
  }
  
  // Display info
  fill(255);
  textSize(14);
  textAlign(LEFT, TOP);
  text(`Processing crash ${dataIndex} of ${playOrder.length}`, 10, 40);
  text(`Fatal wrecks: ${fatalWrecks}`, 10, 60);
  text(`Train wrecks: ${trainWrecks}`, 10, 80);
  text(`Crash date: ${currentCrashDateText}`, 10, 100);
  
  // Draw legend
  drawLegend();
}

function drawTitle() {
  fill(255);
  noStroke();
  textAlign(CENTER, TOP);
  textSize(20);
  text("Baton Rouge Traffic Crashes (oldest → newest)", width / 2, 10);
}

function drawLegend() {
  let legendX = width - 250;
  let legendY = 50; // align legend top with the processing info block
  
  // Legend background
  fill(0, 0, 0, 100);
  stroke(255);
  strokeWeight(1);
  rect(legendX - 10, legendY - 10, 240, 140, 5);
  
  // Title
  fill(255);
  noStroke();
  textSize(16);
  textAlign(LEFT);
  text("Legend", legendX, legendY + 10);
  
  textSize(12);
  
  // Orange circle - regular crash
  fill(255, 165, 0);
  circle(legendX + 15, legendY + 40, 20);
  fill(255);
  text("= Traffic crash", legendX + 30, legendY + 45);
  
  // Larger reddish-orange circle - fatal crash
  fill(255, 69, 0);
  circle(legendX + 15, legendY + 70, 35);
  fill(255);
  text("= Fatal crash (scales with deaths)", legendX + 35, legendY + 75);
  
  // Train - use image if available
  if (trainImg && trainImg.width > 0) {
    image(trainImg, legendX + 5, legendY + 100, 40, 20);
  } else {
    fill(100, 100, 200);
    rect(legendX + 5, legendY + 90, 40, 20);
  }
  fill(255);
  text("= Train involved", legendX + 50, legendY + 105);
}

function processCrash(index) {
  let row = crashData.getRow(index);
  
  // Dataset columns: has_fatality (0/1), has_injury (0/1), is_train_involved (0/1)
  let fatalities = parseFloat(row.get('has_fatality')) || 0;
  let injuries = parseFloat(row.get('has_injury')) || 0;
  let trainInvolved = (parseFloat(row.get('is_train_involved')) || 0) > 0;
  
  // Track fatal wrecks
  if (fatalities > 0) {
    fatalWrecks++;
  }
  currentCrashDateText = formatCrashDate(row);
  
  // Create explosion for every crash
  let baseSize = 30;
  let size = baseSize + (fatalities * 40); // Scale up with fatalities
  let isFatal = fatalities > 0;
  explosions.push(new Explosion(random(width), random(height), size, isFatal));
  
  // Create train animation if train involved
  if (trainInvolved) {
    trainWrecks++;
    trains.push(new Train());
  }
}

// Order data from oldest to most recent by date/time column
function buildPlayOrder() {
  const indexed = [];
  for (let i = 0; i < crashData.getRowCount(); i++) {
    const row = crashData.getRow(i);
    const ts = getCrashDate(row);
    indexed.push({ i, ts });
  }
  indexed.sort((a, b) => a.ts - b.ts);
  playOrder = indexed.map(e => e.i);
}

// Attempt to parse a crash date/time from likely columns
function getCrashDate(row) {
  const candidates = [
    'crash_date',
    'crash_date_time',
    'date',
    'crashdatetime',
    'crash_dt'
  ];
  for (const key of candidates) {
    const v = row.get(key);
    if (v) {
      const t = Date.parse(v);
      if (!isNaN(t)) return t;
    }
  }
  return 0; // fallback if unparseable
}

function formatCrashDate(row) {
  const candidates = [
    'crash_date',
    'crash_date_time',
    'date',
    'crashdatetime',
    'crash_dt'
  ];
  for (const key of candidates) {
    const v = row.get(key);
    if (v) {
      const d = new Date(v);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString();
      }
    }
  }
  return 'unknown';
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = floor(random(i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

class Explosion {
  constructor(x, y, maxSize, isFatal) {
    this.x = x;
    this.y = y;
    this.size = 0;
    this.maxSize = maxSize;
    this.alpha = 255;
    this.growthRate = 3;
    this.isFatal = isFatal;
  }
  
  update() {
    this.size += this.growthRate;
    this.alpha -= 5;
  }
  
  display() {
    noStroke();
    if (this.isFatal) {
      fill(255, 69, 0, this.alpha); // Reddish-orange for fatal crashes
    } else {
      fill(255, 165, 0, this.alpha); // Orange for regular crashes
    }
    circle(this.x, this.y, this.size);
  }
  
  isDone() {
    return this.alpha <= 0 || this.size > this.maxSize * 2;
  }
}

class Train {
  constructor() {
    this.scale = 0.4; // Train sprite scale factor
    this.fallbackBaseWidth = 240;
    this.fallbackBaseHeight = 120;
    // compute initial width/height using fallback; updated on draw using actual image
    const baseW = (trainImg && trainImg.width > 0 ? trainImg.width : this.fallbackBaseWidth);
    const baseH = (trainImg && trainImg.height > 0 ? trainImg.height : this.fallbackBaseHeight);
    const w = baseW * this.scale;
    const h = baseH * this.scale;
    this.x = -w - 60; // start fully off-canvas to the left based on actual sprite width
    this.y = random(40, height - h - 40); // keep inside vertical bounds
    this.speed = random(5, 10); // Slower speed
  }
  
  update() {
    this.x += this.speed;
  }
  
  display() {
    const w = (trainImg && trainImg.width > 0 ? trainImg.width : this.fallbackBaseWidth) * this.scale;
    const h = (trainImg && trainImg.height > 0 ? trainImg.height : this.fallbackBaseHeight) * this.scale;
    if (trainImg && trainImg.width > 0) {
      image(trainImg, this.x, this.y, w, h);
    } else {
      // Fallback rectangle if image not loaded
      fill(100, 100, 200);
      rect(this.x, this.y, w, h);
      fill(255);
      textAlign(CENTER, CENTER);
      text('🚂', this.x + w / 2, this.y + h / 2);
    }
  }
  
  isDone() {
    const spriteWidth = (trainImg && trainImg.width > 0 ? trainImg.width : this.fallbackBaseWidth) * this.scale;
    return this.x > width + spriteWidth;
  }
}

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("#card-canvas");
const status = document.querySelector("#card-status");
const treeHint = document.querySelector("#tree-hint");
const resetViewButton = document.querySelector("#reset-view");
const backgroundMusic = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
const templateButtons = document.querySelectorAll(".template-button");
const fields = {
  recipient: document.querySelector("#recipient-input"),
  greeting: document.querySelector("#greeting-input"),
  message: document.querySelector("#message-input"),
  sender: document.querySelector("#sender-input"),
};
const colors = {
  start: document.querySelector("#background-start"),
  end: document.querySelector("#background-end"),
  text: document.querySelector("#text-color"),
};
const decorationToggles = {
  tree: document.querySelector("#tree-toggle"),
  star: document.querySelector("#star-toggle"),
  snowman: document.querySelector("#snowman-toggle"),
  gifts: document.querySelector("#gifts-toggle"),
  santa: document.querySelector("#santa-toggle"),
};
const photoInput = document.querySelector("#photo-input");
const removePhotoButton = document.querySelector("#remove-photo");

const themes = {
  "silent-night": { start: "#102b49", end: "#315777", text: "#fff8e9", paper: "#fff6e5", accent: "#e9c982" },
  "classic-red": { start: "#8a1d30", end: "#c44a43", text: "#fff4dc", paper: "#fff3df", accent: "#e8c47a" },
  "pine-forest": { start: "#123f35", end: "#39745c", text: "#f7f2df", paper: "#f4f0de", accent: "#e7c982" },
  "snow-day": { start: "#c7e4ef", end: "#f7f4eb", text: "#294654", paper: "#f4f5ed", accent: "#a9584c" },
};

const state = {
  theme: "silent-night",
  opened: false,
  openProgress: 0,
  sequenceTime: 0,
  previousFrame: 0,
  litBulbs: 0,
  lightLevel: 0,
  starGlow: 0,
  messageRevealTime: 2,
  lastMessageDrawTime: 2,
  sparkleBurstShown: false,
};
const musicTimeKey = "christmasCardMusicTime";
const musicMutedKey = "christmasCardMusicMuted";

const pointerStart = { x: 0, y: 0 };
let pointerDown = false;
let pointerDragged = false;
const sparkleBurst = document.querySelector("#sparkle-burst");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#08172b");
scene.fog = new THREE.Fog("#08172b", 11, 25);

const camera = new THREE.PerspectiveCamera(22.5, 600 / 800, 0.1, 80);
camera.position.set(0, 15, 7);
camera.lookAt(0, 0.35, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(1);
renderer.setSize(600, 800, false);

backgroundMusic.volume = 0.4;
backgroundMusic.muted = sessionStorage.getItem(musicMutedKey) === "true";
const savedMusicTime = Number(sessionStorage.getItem(musicTimeKey));
if (Number.isFinite(savedMusicTime) && savedMusicTime >= 0) {
  const restoreMusicTime = () => {
    if (backgroundMusic.readyState < HTMLMediaElement.HAVE_METADATA) return;
    if (Number.isFinite(backgroundMusic.duration) && backgroundMusic.duration > 0) {
      backgroundMusic.currentTime = savedMusicTime % backgroundMusic.duration;
    }
    sessionStorage.removeItem(musicTimeKey);
    backgroundMusic.removeEventListener("loadedmetadata", restoreMusicTime);
  };
  backgroundMusic.addEventListener("loadedmetadata", restoreMusicTime);
  restoreMusicTime();
}

function updateMusicToggle() {
  musicToggle.textContent = backgroundMusic.muted
    ? "Unmute music"
    : backgroundMusic.paused
      ? "Play music"
      : "Mute music";
  musicToggle.setAttribute("aria-label", musicToggle.textContent);
}

function startBackgroundMusic() {
  backgroundMusic.play().then(updateMusicToggle).catch(updateMusicToggle);
}

backgroundMusic.addEventListener("play", updateMusicToggle);
backgroundMusic.addEventListener("pause", updateMusicToggle);
backgroundMusic.addEventListener("volumechange", updateMusicToggle);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.35, 0);
controls.enableDamping = false;
controls.enablePan = false;
controls.minDistance = 15.8;
controls.maxDistance = 19;
controls.minPolarAngle = 0.15;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.enabled = false;
controls.update();
controls.saveState();

const hemisphereLight = new THREE.HemisphereLight("#d9e7ff", "#293224", 0.45);
scene.add(hemisphereLight);

const moonLight = new THREE.DirectionalLight("#fff1ce", 0.9);
moonLight.position.set(-4, 8, 6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);

const fillLight = new THREE.PointLight("#9ac4dd", 0.15, 18);
fillLight.position.set(4, 5, -4);
scene.add(fillLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: "#152536", roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.07;
ground.receiveShadow = true;
scene.add(ground);

const book = new THREE.Group();
scene.add(book);

const pageWidth = 2.55;
const pageDepth = 3.45;
const pageMeshes = [];
const paperMaterial = new THREE.MeshStandardMaterial({
  color: "#fff6e5",
  roughness: 0.88,
  side: THREE.DoubleSide,
});
const pageGeometry = new THREE.PlaneGeometry(pageWidth, pageDepth);

function addPage(x) {
  const page = new THREE.Mesh(pageGeometry, paperMaterial);
  page.rotation.x = -Math.PI / 2;
  page.position.set(x, 0.15, 0);
  page.receiveShadow = true;
  book.add(page);
  pageMeshes.push(page);
}

addPage(-pageWidth / 2);
addPage(pageWidth / 2);

const spine = new THREE.Mesh(
  new THREE.BoxGeometry(0.13, 0.15, pageDepth),
  new THREE.MeshStandardMaterial({ color: "#263744", roughness: 0.65 }),
);
spine.position.set(0, 0.14, 0);
spine.castShadow = true;
book.add(spine);

const coverPivot = new THREE.Group();
coverPivot.position.set(0, 0.23, 0);
book.add(coverPivot);

const coverEdge = new THREE.MeshStandardMaterial({ color: "#13283c", roughness: 0.54 });
const coverInner = new THREE.MeshBasicMaterial({ color: "#eee4ce" });
const coverFront = new THREE.MeshStandardMaterial({ color: "#102b49", roughness: 0.54 });
const coverShell = new THREE.Mesh(
  new THREE.BoxGeometry(pageWidth, 0.1, pageDepth),
  [coverEdge, coverEdge, coverFront, coverInner, coverEdge, coverEdge],
);
coverShell.position.x = pageWidth / 2;
coverShell.castShadow = true;
coverShell.receiveShadow = true;
coverPivot.add(coverShell);

const coverLabel = new THREE.Mesh(
  new THREE.PlaneGeometry(pageWidth - 0.28, pageDepth - 0.32),
  new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
);
coverLabel.rotation.x = -Math.PI / 2;
coverLabel.position.set(pageWidth / 2, 0.052, 0);
coverPivot.add(coverLabel);

function makeTextTexture(width, height, draw) {
  return drawTextTexture(width, height, draw, null);
}

function drawTextTexture(width, height, draw, existingTexture) {
  const textureCanvas = existingTexture?.image ?? document.createElement("canvas");
  textureCanvas.width = width;
  textureCanvas.height = height;
  const context = textureCanvas.getContext("2d");
  draw(context, width, height);
  if (existingTexture) {
    existingTexture.needsUpdate = true;
    return existingTexture;
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

function drawCoverTexture() {
  const theme = themes[state.theme];
  const texture = makeTextTexture(512, 700, (context, width, height) => {
    const gradient = context.createLinearGradient(0, 0, width * 0.5, height);
    gradient.addColorStop(0, colors.start.value);
    gradient.addColorStop(1, colors.end.value);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = theme.accent;
    context.lineWidth = 3;
    context.strokeRect(27, 27, width - 54, height - 54);
    context.strokeStyle = `${theme.accent}77`;
    context.lineWidth = 1;
    context.strokeRect(39, 39, width - 78, height - 78);
    context.textAlign = "center";
    context.fillStyle = colors.text.value;
    context.font = "28px Georgia, serif";
    context.fillText("A little Christmas magic", width / 2, 220);
    context.font = "bold 72px Georgia, serif";
    context.fillText("Merry", width / 2, 330);
    context.fillText("Christmas", width / 2, 410);
    context.fillStyle = theme.accent;
    context.font = "38px Georgia, serif";
    context.fillText("✦", width / 2, 485);
    context.font = "22px Georgia, serif";
    context.fillText("made just for you", width / 2, 550);
  });

  coverLabel.material.map?.dispose();
  coverLabel.material.map = texture;
  coverLabel.material.needsUpdate = true;
  coverFront.color.set(colors.start.value);
}

function wrapCanvasText(context, text, maxWidth) {
  const lines = [];
  text.split(/\r?\n/).forEach((paragraph) => {
    if (!paragraph.trim()) {
      lines.push("");
      return;
    }
    let line = "";
    paragraph.split(/\s+/).forEach((word) => {
      if (context.measureText(word).width > maxWidth) {
        if (line) lines.push(line);
        line = "";
        let chunk = "";
        for (const character of word) {
          const candidate = chunk + character;
          if (chunk && context.measureText(candidate).width > maxWidth) {
            lines.push(chunk);
            chunk = character;
          } else {
            chunk = candidate;
          }
        }
        line = chunk;
        return;
      }
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= maxWidth || !line) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    });
    if (line) lines.push(line);
  });
  return lines;
}

function drawHollyLeaf(context, x, y, rotation) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.fillStyle = "#316044";
  context.strokeStyle = "#23472f";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-27, 0);
  context.lineTo(-20, -10);
  context.lineTo(-13, -8);
  context.lineTo(-8, -19);
  context.lineTo(0, -12);
  context.lineTo(8, -22);
  context.lineTo(13, -10);
  context.lineTo(24, -8);
  context.lineTo(17, 1);
  context.lineTo(22, 11);
  context.lineTo(8, 10);
  context.lineTo(1, 20);
  context.lineTo(-8, 11);
  context.lineTo(-20, 13);
  context.lineTo(-17, 3);
  context.closePath();
  context.fill();
  context.stroke();
  context.beginPath();
  context.moveTo(-24, 2);
  context.lineTo(19, -2);
  context.strokeStyle = "#70946a";
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
}

function drawPhotoFrame(context, image) {
  const centerX = 256;
  const centerY = 182;
  const photoWidth = 116;
  const photoHeight = 138;

  context.fillStyle = "#fff9ed";
  context.beginPath();
  context.ellipse(centerX, centerY, 76, 88, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#d7b96f";
  context.lineWidth = 4;
  context.stroke();

  context.save();
  context.beginPath();
  context.ellipse(centerX, centerY, photoWidth / 2, photoHeight / 2, 0, 0, Math.PI * 2);
  context.clip();
  const scale = Math.max(photoWidth / image.naturalWidth, photoHeight / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  context.drawImage(
    image,
    centerX - drawWidth / 2,
    centerY - drawHeight / 2,
    drawWidth,
    drawHeight,
  );
  context.restore();

  context.beginPath();
  context.ellipse(centerX, centerY, photoWidth / 2, photoHeight / 2, 0, 0, Math.PI * 2);
  context.strokeStyle = "#b18e4e";
  context.lineWidth = 2;
  context.stroke();

  drawHollyLeaf(context, 190, 130, -0.55);
  drawHollyLeaf(context, 198, 153, 0.2);
  drawHollyLeaf(context, 322, 130, Math.PI + 0.55);
  drawHollyLeaf(context, 314, 153, Math.PI - 0.2);

  [[205, 119], [214, 127], [198, 128], [307, 119], [298, 127], [314, 128]].forEach(([x, y]) => {
    context.beginPath();
    context.arc(x, y, 4, 0, Math.PI * 2);
    context.fillStyle = "#bd353b";
    context.fill();
  });

  context.fillStyle = "#b72f37";
  context.beginPath();
  context.moveTo(centerX, 106);
  context.bezierCurveTo(230, 83, 218, 105, 240, 117);
  context.bezierCurveTo(248, 122, 253, 115, centerX, 110);
  context.bezierCurveTo(282, 83, 294, 105, 272, 117);
  context.bezierCurveTo(264, 122, 259, 115, centerX, 110);
  context.fill();
  context.beginPath();
  context.moveTo(251, 112);
  context.lineTo(244, 127);
  context.lineTo(255, 122);
  context.lineTo(264, 129);
  context.lineTo(261, 113);
  context.closePath();
  context.fill();
  context.beginPath();
  context.arc(centerX, 110, 6, 0, Math.PI * 2);
  context.fillStyle = "#d84b4c";
  context.fill();
}

let messageTexture = null;
let selectedPhoto = null;
let photoLoadVersion = 0;
let photoObjectUrl = null;

function drawMessageTexture(revealTime = 2) {
  const theme = themes[state.theme];
  const texture = drawTextTexture(1024, 1400, (context) => {
    context.scale(2, 2);
    const width = 512;
    const height = 700;
    context.fillStyle = "#f5efdf";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = `${theme.accent}aa`;
    context.lineWidth = 3;
    context.strokeRect(20, 20, width - 40, height - 40);
    context.textAlign = "center";
    context.fillStyle = "#293a31";

    const sections = [
      { label: "To", value: fields.recipient.value, fontSize: 25, lineHeight: 33, font: "Georgia, serif" },
      { value: fields.greeting.value, fontSize: 46, lineHeight: 55, weight: "bold", font: "Georgia, serif" },
      { value: fields.message.value, fontSize: 27, lineHeight: 35, font: "Arial, sans-serif" },
      { label: "From", value: fields.sender.value, fontSize: 25, lineHeight: 33, style: "italic", font: "Georgia, serif" },
    ];
    const availableWidth = width - 104;
    const textTop = selectedPhoto ? 286 : 112;
    const availableHeight = selectedPhoto ? height - textTop - 54 : height - 170;
    const sectionGap = 15;
    let scale = 1;
    let layout = [];

    while (scale >= 0.35) {
      layout = sections.map((section) => {
        const fontSize = section.fontSize * scale;
        const lineHeight = section.lineHeight * scale;
        context.font = `${section.weight ?? "400"} ${section.style ?? ""} ${fontSize}px ${section.font}`;
        return {
          ...section,
          fontSize,
          lineHeight,
          lines: wrapCanvasText(context, section.value.trim(), availableWidth),
        };
      });
      const totalHeight =
        layout.reduce(
          (total, section) =>
            total +
            (section.label ? 17 * scale : 0) +
            (section.label && section.lines.length ? 5 * scale : 0) +
            section.lines.length * section.lineHeight,
          0,
        ) +
        Math.max(0, layout.length - 1) * sectionGap * scale;
      if (totalHeight <= availableHeight) break;
      scale -= 0.05;
    }

    const totalHeight =
      layout.reduce(
        (total, section) =>
          total +
          (section.label ? 17 * scale : 0) +
          (section.label && section.lines.length ? 5 * scale : 0) +
          section.lines.length * section.lineHeight,
        0,
      ) +
      Math.max(0, layout.length - 1) * sectionGap * scale;
    let y = textTop + Math.max(0, (availableHeight - totalHeight) / 2);

    const lineCount =
      1 + layout.reduce((count, section) => count + (section.label ? 1 : 0) + section.lines.length, 0);
    const lineDelay = 1.8 / lineCount;
    const lineFadeDuration = Math.min(0.22, lineDelay * 1.1);
    let revealIndex = 0;
    const drawRevealedLine = (text, x, baseline, maxWidth) => {
      const progress = THREE.MathUtils.clamp(
        (revealTime - revealIndex * lineDelay) / lineFadeDuration,
        0,
        1,
      );
      context.globalAlpha = 1 - (1 - progress) ** 3;
      context.fillText(text, x, baseline, maxWidth);
      revealIndex += 1;
    };

    context.textAlign = "center";
    context.font = "bold 17px Arial, sans-serif";
    drawRevealedLine("A CHRISTMAS NOTE", width / 2, 71, width - 60);
    if (selectedPhoto) drawPhotoFrame(context, selectedPhoto);

    context.textAlign = "left";
    layout.forEach((section, index) => {
      if (section.label) {
        context.font = `bold ${15 * scale}px Arial, sans-serif`;
        drawRevealedLine(section.label, 52, y, availableWidth);
        y += 17 * scale;
        if (section.lines.length) y += 5 * scale;
      }
      if (section.lines.length) {
        context.font = `${section.weight ?? "400"} ${section.style ?? ""} ${section.fontSize}px ${section.font}`;
        section.lines.forEach((line) => {
          drawRevealedLine(line, 52, y, availableWidth);
          y += section.lineHeight;
        });
      }
      if (index < layout.length - 1) y += sectionGap * scale;
    });

    context.globalAlpha = 1;
    context.textAlign = "center";
    context.fillStyle = theme.accent;
    context.font = "28px Georgia, serif";
    context.fillText("✦", width / 2, height - 36);
  }, messageTexture);

  messageTexture = texture;
  messageTexture.center.set(0.5, 0.5);
  messageTexture.rotation = Math.PI;
  coverInner.color.set("#ffffff");
  coverInner.map = texture;
  coverInner.needsUpdate = true;
}

const popupItems = [];

function createPopupGroup(x, z, delay, duration, decoration) {
  const group = new THREE.Group();
  group.position.set(x, 0.17, z);
  group.scale.set(1, 0.001, 1);
  group.visible = false;
  book.add(group);
  popupItems.push({ group, delay, duration, decoration });
  return group;
}

const treeX = 1.35;
const treeZ = -0.05;
const tree = createPopupGroup(treeX, treeZ, 0.93, 0.65, "tree");

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.15, 0.45, 8),
  new THREE.MeshStandardMaterial({ color: "#765139", roughness: 0.92 }),
);
trunk.position.y = 0.24;
trunk.castShadow = true;
tree.add(trunk);

[
  { y: 0.68, radius: 0.74, height: 0.82 },
  { y: 1.17, radius: 0.59, height: 0.78 },
  { y: 1.61, radius: 0.43, height: 0.68 },
].forEach((tier) => {
  const branches = new THREE.Mesh(
    new THREE.ConeGeometry(tier.radius, tier.height, 9),
    new THREE.MeshStandardMaterial({ color: "#22634a", roughness: 0.84 }),
  );
  branches.position.y = tier.y;
  branches.castShadow = true;
  branches.receiveShadow = true;
  tree.add(branches);
});

const ornamentColors = ["#c64b42", "#e5bd5d", "#92c8c0", "#dc744c"];
for (let index = 0; index < 15; index += 1) {
  const angle = (index / 15) * Math.PI * 2;
  const tier = Math.floor(index / 5);
  const height = 0.62 + tier * 0.42 + (index % 5) * 0.025;
  const radius = 0.44 - tier * 0.09;
  const ornament = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({
      color: ornamentColors[index % ornamentColors.length],
      metalness: 0.28,
      roughness: 0.3,
      emissive: ornamentColors[index % ornamentColors.length],
      emissiveIntensity: 0.12,
    }),
  );
  ornament.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
  ornament.castShadow = true;
  tree.add(ornament);
}

const bulbs = [];
const bulbColors = ["#ffd76a", "#ed7665", "#8ce0d0", "#ffd76a"];
const bulbLayers = [
  { y: 0.59, radius: 0.56, count: 7 },
  { y: 1.03, radius: 0.43, count: 7 },
  { y: 1.48, radius: 0.3, count: 6 },
];

bulbLayers.forEach((layer, layerIndex) => {
  for (let index = 0; index < layer.count; index += 1) {
    const angle = (index / (layer.count - 1) - 0.5) * Math.PI;
    const color = bulbColors[(index + layerIndex) % bulbColors.length];
    const material = new THREE.MeshStandardMaterial({
      color: "#343a38",
      emissive: color,
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), material);
    bulb.position.set(Math.sin(angle) * layer.radius, layer.y, Math.cos(angle) * layer.radius);
    bulb.userData.litColor = color;
    bulb.castShadow = true;
    tree.add(bulb);
    bulbs.push(bulb);
  }
});

const starGroup = createPopupGroup(treeX, treeZ, 1.51, 0.42, "star");
const starShape = new THREE.Shape();
for (let point = 0; point < 10; point += 1) {
  const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
  const radius = point % 2 === 0 ? 0.31 : 0.14;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;
  if (point === 0) starShape.moveTo(x, y);
  else starShape.lineTo(x, y);
}
starShape.closePath();
const star = new THREE.Mesh(
  new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }),
  new THREE.MeshStandardMaterial({ color: "#f2d580", metalness: 0.55, roughness: 0.28, emissive: "#b98932", emissiveIntensity: 0 }),
);
star.rotation.x = 0;
star.position.y = 2.29;
star.castShadow = true;
starGroup.add(star);

const starLight = new THREE.PointLight("#ffe7a2", 0, 3.5);
starLight.position.y = 2.38;
starGroup.add(starLight);

const snowman = createPopupGroup(0.34, 0.23, 2.03, 0.55, "snowman");
const snowMaterial = new THREE.MeshStandardMaterial({ color: "#f5f6ef", roughness: 0.74 });

function addSnowball(radius, y) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), snowMaterial);
  ball.position.y = y;
  ball.castShadow = true;
  ball.receiveShadow = true;
  snowman.add(ball);
  return ball;
}

addSnowball(0.4, 0.4);
addSnowball(0.29, 0.98);
const snowmanHat = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.25, 0.13, 16),
  new THREE.MeshStandardMaterial({ color: "#7b3032", roughness: 0.6 }),
);
snowmanHat.position.y = 1.3;
snowman.add(snowmanHat);
const hatTop = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.18, 0.32, 16),
  new THREE.MeshStandardMaterial({ color: "#26394b", roughness: 0.65 }),
);
hatTop.position.y = 1.5;
snowman.add(hatTop);
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.085, 0.34, 8),
  new THREE.MeshStandardMaterial({ color: "#dc7745", roughness: 0.65 }),
);
nose.rotation.z = -Math.PI / 2;
nose.position.set(0.26, 1.02, 0.06);
snowman.add(nose);

const eyeMaterial = new THREE.MeshStandardMaterial({ color: "#203343", roughness: 0.5 });
[-0.1, 0.1].forEach((x) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), eyeMaterial);
  eye.position.set(x, 1.12, 0.252);
  snowman.add(eye);
});

const scarf = new THREE.Mesh(
  new THREE.TorusGeometry(0.25, 0.07, 8, 18),
  new THREE.MeshStandardMaterial({ color: "#ba4f43", roughness: 0.72 }),
);
scarf.rotation.x = Math.PI / 2;
scarf.position.y = 0.77;
snowman.add(scarf);

function addGift(x, z, color, size, delay) {
  const group = createPopupGroup(x, z, delay, 0.5, "gifts");
  const boxMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.56 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.75, size * 0.8), boxMaterial);
  box.position.y = size * 0.38;
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const ribbonMaterial = new THREE.MeshStandardMaterial({ color: "#edcf91", metalness: 0.2, roughness: 0.45 });
  const topRibbon = new THREE.Mesh(new THREE.BoxGeometry(size + 0.02, size * 0.07, size * 0.82), ribbonMaterial);
  topRibbon.position.y = size * 0.78;
  group.add(topRibbon);
  const frontRibbon = new THREE.Mesh(new THREE.BoxGeometry(size * 0.13, size * 0.78, size * 0.83), ribbonMaterial);
  frontRibbon.position.y = size * 0.38;
  group.add(frontRibbon);

  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(size * 0.16, size * 0.035, 7, 14, Math.PI), ribbonMaterial);
  bowLeft.rotation.z = Math.PI / 2;
  bowLeft.position.set(-size * 0.12, size * 0.91, 0);
  group.add(bowLeft);
  const bowRight = bowLeft.clone();
  bowRight.rotation.z = -Math.PI / 2;
  bowRight.position.x = size * 0.12;
  group.add(bowRight);
  return group;
}

addGift(0.68, 0.78, "#bd5548", 0.68, 2.57);
addGift(1.99, 0.85, "#416b55", 0.57, 3.05);

const santa = createPopupGroup(2.05, -1.12, 3.55, 0.52, "santa");
const santaSuitMaterial = new THREE.MeshStandardMaterial({ color: "#a9343b", roughness: 0.7 });
const santaTrimMaterial = new THREE.MeshStandardMaterial({ color: "#f5f0df", roughness: 0.76 });
const santaSkinMaterial = new THREE.MeshStandardMaterial({ color: "#efbd91", roughness: 0.72 });

const santaBody = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), santaSuitMaterial);
santaBody.scale.set(1, 1.2, 0.86);
santaBody.position.y = 0.62;
santaBody.castShadow = true;
santa.add(santaBody);

const santaBelt = new THREE.Mesh(
  new THREE.TorusGeometry(0.285, 0.045, 8, 18),
  new THREE.MeshStandardMaterial({ color: "#49392d", roughness: 0.78 }),
);
santaBelt.position.y = 0.55;
santaBelt.rotation.x = Math.PI / 2;
santa.add(santaBelt);

const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), santaSkinMaterial);
santaHead.position.set(0, 1.12, 0.02);
santaHead.castShadow = true;
santa.add(santaHead);

const santaBeard = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), santaTrimMaterial);
santaBeard.scale.set(1, 0.8, 0.8);
santaBeard.position.set(0, 1.01, 0.15);
santa.add(santaBeard);

const santaHatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.23, 0.23, 0.09, 16),
  santaTrimMaterial,
);
santaHatBrim.position.y = 1.29;
santa.add(santaHatBrim);
const santaHat = new THREE.Mesh(
  new THREE.ConeGeometry(0.18, 0.32, 12),
  santaSuitMaterial,
);
santaHat.position.y = 1.48;
santaHat.rotation.z = -0.12;
santa.add(santaHat);
const santaPom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), santaTrimMaterial);
santaPom.position.set(-0.04, 1.65, 0.01);
santa.add(santaPom);

[-1, 1].forEach((side) => {
  const arm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), santaSuitMaterial);
  arm.scale.set(1.1, 1.65, 0.9);
  arm.position.set(side * 0.31, 0.66, 0.015);
  arm.rotation.z = side * -0.36;
  santa.add(arm);

  const boot = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#342d2a", roughness: 0.82 }),
  );
  boot.scale.set(1.25, 0.7, 1);
  boot.position.set(side * 0.14, 0.16, 0.06);
  santa.add(boot);
});

const snowCount = 180;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);
for (let index = 0; index < snowCount; index += 1) {
  snowPositions[index * 3] = (Math.random() - 0.5) * 13;
  snowPositions[index * 3 + 1] = Math.random() * 9;
  snowPositions[index * 3 + 2] = (Math.random() - 0.5) * 13;
  snowSpeeds[index] = 0.6 + Math.random() * 1.5;
}

const snowGeometry = new THREE.BufferGeometry();
snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
const snowParticles = new THREE.Points(
  snowGeometry,
  new THREE.PointsMaterial({ color: "#f7fbff", size: 0.045, transparent: true, opacity: 0.84, sizeAttenuation: true }),
);
scene.add(snowParticles);

function smoothStep(value) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function resizeRenderer() {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  camera.aspect = bounds.width / bounds.height;
  camera.updateProjectionMatrix();
}

function render(timestamp = 0) {
  const elapsed = state.previousFrame ? Math.min((timestamp - state.previousFrame) / 1000, 0.05) : 0;
  state.previousFrame = timestamp;
  const direction = state.opened ? 1 : -1;
  state.openProgress = THREE.MathUtils.clamp(state.openProgress + direction * elapsed * 1.7, 0, 1);
  coverPivot.rotation.z = state.openProgress * Math.PI;
  book.position.x = -pageWidth / 2 * (1 - state.openProgress);
  pageMeshes.forEach((page) => {
    page.visible = state.openProgress > 0.3;
  });
  spine.visible = state.openProgress > 0.3;

  if (state.opened) state.sequenceTime = Math.min(4.1, state.sequenceTime + elapsed);
  else state.sequenceTime = Math.max(0, state.sequenceTime - elapsed * 7);

  const wantsBrightScene = state.litBulbs === bulbs.length ? 1 : 0;
  state.lightLevel += (wantsBrightScene - state.lightLevel) * Math.min(1, elapsed * 2.4);
  const wantsStarGlow = state.litBulbs === bulbs.length ? 1 : 0;
  state.starGlow += (wantsStarGlow - state.starGlow) * Math.min(1, elapsed * 2.8);
  hemisphereLight.intensity = THREE.MathUtils.lerp(0.45, 2.1, state.lightLevel);
  moonLight.intensity = THREE.MathUtils.lerp(0.9, 3.1, state.lightLevel);
  fillLight.intensity = THREE.MathUtils.lerp(0.15, 1.8, state.lightLevel);
  star.material.emissiveIntensity = state.starGlow * 3.8;
  starLight.intensity = state.starGlow * 1.4;

  popupItems.forEach(({ group, delay, duration, decoration }) => {
    const progress = smoothStep((state.sequenceTime - delay) / duration);
    group.visible = progress > 0 && decorationToggles[decoration].checked;
    group.scale.y = Math.max(0.001, progress);
    group.position.y = 0.17;
  });
  const canLightTree =
    state.opened &&
    state.openProgress > 0.97 &&
    state.sequenceTime >= 1.58 &&
    state.litBulbs < bulbs.length;
  treeHint.hidden = !canLightTree;
  if (state.opened && state.openProgress >= 1 && !state.sparkleBurstShown) {
    state.sparkleBurstShown = true;
    sparkleBurst.classList.remove("is-active");
    void sparkleBurst.offsetWidth;
    sparkleBurst.classList.add("is-active");
  }
  if (state.opened && state.openProgress >= 1 && state.messageRevealTime < 2) {
    state.messageRevealTime = Math.min(2, state.messageRevealTime + elapsed);
    if (state.messageRevealTime === 2 || state.messageRevealTime - state.lastMessageDrawTime >= 1 / 30) {
      drawMessageTexture(state.messageRevealTime);
      state.lastMessageDrawTime = state.messageRevealTime;
    }
  }
  const controlsReady = state.opened && state.openProgress >= 1 && state.sequenceTime >= 4.1;
  if (controls.enabled !== controlsReady) {
    controls.enabled = controlsReady;
    resetViewButton.hidden = !controlsReady;
    canvas.closest(".book-frame").classList.toggle("controls-enabled", controlsReady);
  }
  if (controls.enabled) controls.update();

  const positions = snowGeometry.attributes.position.array;
  for (let index = 0; index < snowCount; index += 1) {
    const offset = index * 3;
    positions[offset + 1] -= snowSpeeds[index] * elapsed;
    positions[offset] += Math.sin(timestamp * 0.0004 + index) * elapsed * 0.14;
    if (positions[offset + 1] < -0.15) {
      positions[offset + 1] = 8 + Math.random() * 2;
      positions[offset] = (Math.random() - 0.5) * 13;
    }
  }
  snowGeometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
  window.requestAnimationFrame(render);
}

function setOpen(open) {
  if (state.opened === open) return;
  state.opened = open;
  const frame = canvas.closest(".book-frame");
  controls.enabled = false;
  controls.reset();
  controls.update();
  resetViewButton.hidden = true;
  frame.classList.remove("controls-enabled");
  frame.classList.toggle("is-open-view", open);
  renderer.setSize(open ? 800 : 600, open ? 600 : 800, false);
  resizeRenderer();
  if (open) {
    if (backgroundMusic.paused && !backgroundMusic.muted) startBackgroundMusic();
  }
  state.sequenceTime = 0;
  state.litBulbs = 0;
  state.lightLevel = 0;
  state.starGlow = 0;
  state.messageRevealTime = open ? 0 : 2;
  state.lastMessageDrawTime = state.messageRevealTime;
  state.sparkleBurstShown = false;
  sparkleBurst.classList.remove("is-active");
  bulbs.forEach((bulb) => {
    bulb.material.color.set("#343a38");
    bulb.material.emissiveIntensity = 0;
  });
  star.material.emissiveIntensity = 0;
  starLight.intensity = 0;
  drawMessageTexture(state.messageRevealTime);
  treeHint.hidden = true;
  document.querySelector("#open-card").hidden = open;
  document.querySelector("#close-card").hidden = !open;
  document.querySelector(".canvas-hint").hidden = open;
  canvas.setAttribute(
    "aria-label",
    open ? "An open Christmas pop-up book. Close card to fold it shut." : "A closed Christmas pop-up book. Click to open it.",
  );
  status.textContent = open
    ? "Opening the card. Watch the tree, star, snowman, gifts, and Santa appear, then tap the tree to light it."
    : "Closing your Christmas card. The tree lights have been reset.";
}

function trackCanvasPointerDown(event) {
  pointerStart.x = event.clientX;
  pointerStart.y = event.clientY;
  pointerDown = true;
  pointerDragged = false;
}

function trackCanvasPointerMove(event) {
  if (pointerDown && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) {
    pointerDragged = true;
  }
}

function trackCanvasPointerUp(event) {
  trackCanvasPointerMove(event);
  pointerDown = false;
}

canvas.addEventListener("pointerdown", trackCanvasPointerDown);
canvas.addEventListener("pointermove", trackCanvasPointerMove);
canvas.addEventListener("pointerup", trackCanvasPointerUp);
canvas.addEventListener("pointercancel", () => {
  pointerDown = false;
  pointerDragged = false;
});

function lightTreeFromClick(event) {
  if (
    !decorationToggles.tree.checked ||
    !state.opened ||
    state.openProgress <= 0.97 ||
    state.sequenceTime < 1.58 ||
    state.litBulbs >= bulbs.length
  ) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObject(tree, true);
  if (intersections.length === 0) return;

  const firstUnlit = state.litBulbs;
  state.litBulbs = Math.min(state.litBulbs + 5, bulbs.length);
  bulbs.slice(firstUnlit, state.litBulbs).forEach((bulb) => {
    bulb.material.color.set(bulb.userData.litColor);
    bulb.material.emissiveIntensity = 2.5;
  });

  const isComplete = state.litBulbs === bulbs.length;
  treeHint.hidden = isComplete;
  canvas.setAttribute(
    "aria-label",
    isComplete
      ? "All 20 tree lights are on. The star is glowing and the message is appearing."
      : `An open Christmas pop-up book. ${state.litBulbs} of 20 tree lights are on.`,
  );
  status.textContent = isComplete
    ? "All 20 tree lights are on. The star is glowing and your message is appearing."
    : `${state.litBulbs} of 20 tree lights are on. Tap the tree to light five more.`;
}

function updatePageMaterials() {
  const theme = themes[state.theme];
  paperMaterial.color.set(theme.paper);
  drawCoverTexture();
  drawMessageTexture(state.messageRevealTime);
}

function setTheme(themeName) {
  if (!themes[themeName]) return;
  state.theme = themeName;
  const theme = themes[themeName];
  colors.start.value = theme.start;
  colors.end.value = theme.end;
  colors.text.value = theme.text;
  templateButtons.forEach((button) => {
    const selected = button.dataset.template === themeName;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  updatePageMaterials();
}

templateButtons.forEach((button) => {
  button.addEventListener("click", () => setTheme(button.dataset.template));
});

Object.values(fields).forEach((field) => {
  field.addEventListener("input", () => drawMessageTexture(state.messageRevealTime));
});

photoInput.addEventListener("change", () => {
  const file = photoInput.files?.[0];
  if (!file) return;

  const requestVersion = ++photoLoadVersion;
  if (photoObjectUrl) URL.revokeObjectURL(photoObjectUrl);
  const objectUrl = URL.createObjectURL(file);
  photoObjectUrl = objectUrl;
  const image = new Image();
  image.onload = () => {
    if (photoObjectUrl === objectUrl) {
      URL.revokeObjectURL(objectUrl);
      photoObjectUrl = null;
    }
    if (requestVersion !== photoLoadVersion) return;
    selectedPhoto = image;
    removePhotoButton.hidden = false;
    drawMessageTexture(state.messageRevealTime);
    status.textContent = "Photo added to the message page. It stays in this browser.";
  };
  image.onerror = () => {
    if (photoObjectUrl === objectUrl) {
      URL.revokeObjectURL(objectUrl);
      photoObjectUrl = null;
    }
    if (requestVersion !== photoLoadVersion) return;
    photoInput.value = "";
    status.textContent = "That photo could not be loaded. Please choose another image.";
  };
  image.src = objectUrl;
});

removePhotoButton.addEventListener("click", () => {
  photoLoadVersion += 1;
  if (photoObjectUrl) {
    URL.revokeObjectURL(photoObjectUrl);
    photoObjectUrl = null;
  }
  selectedPhoto = null;
  photoInput.value = "";
  removePhotoButton.hidden = true;
  drawMessageTexture(state.messageRevealTime);
  status.textContent = "Photo removed from the message page.";
});

Object.values(colors).forEach((input) => {
  input.addEventListener("input", updatePageMaterials);
});

document.querySelector("#open-card").addEventListener("click", () => setOpen(true));
document.querySelector("#close-card").addEventListener("click", () => setOpen(false));
resetViewButton.addEventListener("click", () => {
  controls.reset();
  controls.update();
  status.textContent = "The card view has been reset.";
});
canvas.addEventListener("click", (event) => {
  if (pointerDragged) {
    pointerDragged = false;
    return;
  }
  if (!state.opened) {
    setOpen(true);
    return;
  }
  lightTreeFromClick(event);
});

backgroundMusic.addEventListener("error", () => {
  status.textContent = "Background music could not be loaded. Your card is still ready.";
  musicToggle.disabled = true;
  musicToggle.textContent = "Music unavailable";
});

musicToggle.addEventListener("click", () => {
  if (backgroundMusic.paused) {
    backgroundMusic.muted = false;
    sessionStorage.setItem(musicMutedKey, "false");
    startBackgroundMusic();
    status.textContent = "Background music started.";
    return;
  }
  backgroundMusic.muted = !backgroundMusic.muted;
  sessionStorage.setItem(musicMutedKey, String(backgroundMusic.muted));
  updateMusicToggle();
  status.textContent = backgroundMusic.muted ? "Background music muted." : "Background music unmuted.";
});

startBackgroundMusic();

document.querySelector("#snow-toggle").addEventListener("change", (event) => {
  snowParticles.visible = event.currentTarget.checked;
  status.textContent = `Falling snow ${snowParticles.visible ? "on" : "off"}.`;
});

Object.entries(decorationToggles).forEach(([decoration, toggle]) => {
  toggle.addEventListener("change", () => {
    status.textContent = `${decoration[0].toUpperCase()}${decoration.slice(1)} decoration ${toggle.checked ? "shown" : "hidden"}.`;
  });
});

function waitForOpeningAnimation() {
  if (!state.opened) return Promise.resolve(false);
  if (state.openProgress >= 1 && state.sequenceTime >= 4.1) return Promise.resolve(true);

  return new Promise((resolve) => {
    function checkProgress() {
      if (!state.opened) {
        resolve(false);
      } else if (state.openProgress >= 1 && state.sequenceTime >= 4.1) {
        resolve(true);
      } else {
        window.requestAnimationFrame(checkProgress);
      }
    }
    window.requestAnimationFrame(checkProgress);
  });
}

document.querySelector("#download-button").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  let imageUrl;

  try {
    if (state.opened) {
      status.textContent = "Finishing the pop-up scene before downloading...";
      await waitForOpeningAnimation();
    }

    const exportOpenScene = state.opened;
    const width = canvas.width;
    const height = canvas.height;
    const original = {
      cameraPosition: camera.position.clone(),
      cameraQuaternion: camera.quaternion.clone(),
      cameraTarget: controls.target.clone(),
      cameraZoom: camera.zoom,
      cameraFov: camera.fov,
      cameraAspect: camera.aspect,
      controlsEnabled: controls.enabled,
      rendererWidth: width,
      rendererHeight: height,
      lightLevel: state.lightLevel,
      starGlow: state.starGlow,
      litBulbs: state.litBulbs,
      hemisphereIntensity: hemisphereLight.intensity,
      moonIntensity: moonLight.intensity,
      fillIntensity: fillLight.intensity,
      starEmissiveIntensity: star.material.emissiveIntensity,
      starLightIntensity: starLight.intensity,
      bulbs: bulbs.map((bulb) => ({
        color: bulb.material.color.clone(),
        emissiveIntensity: bulb.material.emissiveIntensity,
      })),
      popupItems: popupItems.map(({ group }) => ({
        visible: group.visible,
        position: group.position.clone(),
        scale: group.scale.clone(),
      })),
    };

    try {
      if (exportOpenScene) {
        state.litBulbs = bulbs.length;
        state.lightLevel = 1;
        state.starGlow = 1;
        hemisphereLight.intensity = 2.1;
        moonLight.intensity = 3.1;
        fillLight.intensity = 1.8;
        bulbs.forEach((bulb) => {
          bulb.material.color.set(bulb.userData.litColor);
          bulb.material.emissiveIntensity = 2.5;
        });
        star.material.emissiveIntensity = 3.8;
        starLight.intensity = 1.4;
        popupItems.forEach(({ group, decoration }) => {
          group.visible = decorationToggles[decoration].checked;
          group.position.y = 0.17;
          group.scale.set(1, 1, 1);
        });

        const target = new THREE.Vector3(0, 0.55, 0);
        const distance = 12.8;
        const angle = THREE.MathUtils.degToRad(55);
        camera.fov = 20;
        camera.aspect = width / height;
        camera.zoom = 1;
        controls.target.copy(target);
        camera.position.set(
          target.x,
          target.y + distance * Math.sin(angle),
          target.z + distance * Math.cos(angle),
        );
        camera.lookAt(target);
        camera.updateProjectionMatrix();
      }

      controls.enabled = false;
      renderer.setSize(width * 2, height * 2, false);
      renderer.render(scene, camera);
      imageUrl = renderer.domElement.toDataURL("image/png");
    } finally {
      state.lightLevel = original.lightLevel;
      state.starGlow = original.starGlow;
      state.litBulbs = original.litBulbs;
      hemisphereLight.intensity = original.hemisphereIntensity;
      moonLight.intensity = original.moonIntensity;
      fillLight.intensity = original.fillIntensity;
      star.material.emissiveIntensity = original.starEmissiveIntensity;
      starLight.intensity = original.starLightIntensity;
      bulbs.forEach((bulb, index) => {
        bulb.material.color.copy(original.bulbs[index].color);
        bulb.material.emissiveIntensity = original.bulbs[index].emissiveIntensity;
      });
      popupItems.forEach(({ group }, index) => {
        group.visible = original.popupItems[index].visible;
        group.position.copy(original.popupItems[index].position);
        group.scale.copy(original.popupItems[index].scale);
      });
      camera.position.copy(original.cameraPosition);
      camera.quaternion.copy(original.cameraQuaternion);
      camera.zoom = original.cameraZoom;
      camera.fov = original.cameraFov;
      camera.aspect = original.cameraAspect;
      camera.updateProjectionMatrix();
      controls.target.copy(original.cameraTarget);
      controls.enabled = original.controlsEnabled;
      renderer.setSize(original.rendererWidth, original.rendererHeight, false);
      renderer.render(scene, camera);
    }
  } catch (error) {
    console.error("Unable to download the Christmas card PNG.", error);
    status.textContent = "The card could not be downloaded. Please try again.";
  } finally {
    button.disabled = false;
  }

  if (!imageUrl) return;
  const link = document.createElement("a");
  link.download = "christmas-pop-up-card.png";
  link.href = imageUrl;
  link.click();
  status.textContent = "Your pop-up card preview has been downloaded as a PNG.";
});

window.addEventListener("resize", resizeRenderer);
if ("ResizeObserver" in window) {
  new ResizeObserver(resizeRenderer).observe(canvas);
}

updatePageMaterials();
resizeRenderer();
window.requestAnimationFrame(render);

if (document.fonts?.ready) {
  document.fonts.ready.then(() => {
    drawMessageTexture(state.messageRevealTime);
    drawCoverTexture();
  });
}

"use strict";

const canvas = document.querySelector("#card-canvas");
const context = canvas.getContext("2d");
const statusMessage = document.querySelector("#status-message");

const templates = {
  "silent-night": {
    name: "Silent Night",
    start: "#102b49",
    end: "#315777",
    text: "#fff8e9",
    accent: "#f6d89b",
    border: "rgba(255, 248, 233, 0.52)",
  },
  "classic-red": {
    name: "Classic Red",
    start: "#8a1d30",
    end: "#c44a43",
    text: "#fff4dc",
    accent: "#f4d18c",
    border: "rgba(255, 244, 220, 0.56)",
  },
  "pine-forest": {
    name: "Pine Forest",
    start: "#123f35",
    end: "#39745c",
    text: "#f7f2df",
    accent: "#e7c982",
    border: "rgba(247, 242, 223, 0.56)",
  },
  "snow-day": {
    name: "Snow Day",
    start: "#c7e4ef",
    end: "#f7f4eb",
    text: "#294654",
    accent: "#a9584c",
    border: "rgba(48, 82, 95, 0.42)",
  },
};

const stickerOptions = {
  tree: { emoji: "🎄", label: "Christmas tree" },
  star: { emoji: "⭐", label: "star" },
  snowflake: { emoji: "❄️", label: "snowflake" },
  santa: { emoji: "🎅", label: "Santa" },
  gift: { emoji: "🎁", label: "gift" },
  snowman: { emoji: "☃️", label: "snowman" },
  bell: { emoji: "🔔", label: "bell" },
};

const fields = {
  recipient: document.querySelector("#recipient-input"),
  greeting: document.querySelector("#greeting-input"),
  message: document.querySelector("#message-input"),
  sender: document.querySelector("#sender-input"),
};

const state = {
  template: "silent-night",
  colors: {
    start: templates["silent-night"].start,
    end: templates["silent-night"].end,
    text: templates["silent-night"].text,
  },
  decorations: [],
  selectedDecoration: null,
  snowEnabled: true,
  snowflakes: Array.from({ length: 54 }, () => createSnowflake(true)),
  pointerAction: null,
  animationFrame: null,
  lastFrameTime: 0,
};

function createSnowflake(randomY = false) {
  return {
    x: Math.random() * canvas.width,
    y: randomY ? Math.random() * canvas.height : -8,
    radius: 1 + Math.random() * 2.5,
    speed: 18 + Math.random() * 35,
    drift: -7 + Math.random() * 14,
    opacity: 0.3 + Math.random() * 0.55,
  };
}

function currentTemplate() {
  return templates[state.template];
}

function drawCard(time = 0) {
  const width = canvas.width;
  const height = canvas.height;
  const theme = currentTemplate();
  const background = context.createLinearGradient(0, 0, width * 0.35, height);
  background.addColorStop(0, state.colors.start);
  background.addColorStop(1, state.colors.end);

  context.clearRect(0, 0, width, height);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  drawTemplateDetails(theme);
  drawGreetingText(theme);
  drawDecorations();
  if (state.snowEnabled) drawSnow();
  if (state.selectedDecoration !== null) drawSelection(state.decorations[state.selectedDecoration]);
}

function drawTemplateDetails(theme) {
  const width = canvas.width;
  const height = canvas.height;
  const lightText = state.colors.text;

  context.strokeStyle = theme.border;
  context.lineWidth = 1.5;
  context.strokeRect(28, 28, width - 56, height - 56);
  context.strokeStyle = "rgba(255, 255, 255, 0.18)";
  context.lineWidth = 1;
  context.strokeRect(37, 37, width - 74, height - 74);

  if (state.template === "classic-red") {
    context.fillStyle = theme.accent;
    for (let index = 0; index < 5; index += 1) {
      const x = 95 + index * 103;
      context.beginPath();
      context.moveTo(x, 29);
      context.lineTo(x, 83 + (index % 2) * 18);
      context.strokeStyle = "rgba(255, 232, 187, 0.42)";
      context.stroke();
      context.beginPath();
      context.arc(x, 91 + (index % 2) * 18, 7, 0, Math.PI * 2);
      context.fill();
    }
    drawTopMotif("❄", theme.accent, 300, 132, 34);
  } else if (state.template === "pine-forest") {
    drawPineBranch(76, 88, 1);
    drawPineBranch(524, 88, -1);
    drawTopMotif("✳", theme.accent, 300, 139, 30);
  } else if (state.template === "snow-day") {
    drawTopMotif("❄", "#fffefa", 300, 130, 38);
    drawTopMotif("✦", "rgba(255,255,255,0.8)", 103, 133, 14);
    drawTopMotif("✦", "rgba(255,255,255,0.8)", 497, 133, 14);
  } else {
    drawTopMotif("✦", theme.accent, 300, 132, 34);
    drawTopMotif("✧", "rgba(255, 248, 233, 0.76)", 124, 145, 15);
    drawTopMotif("✧", "rgba(255, 248, 233, 0.76)", 476, 145, 15);
  }

  context.fillStyle = lightText;
  context.globalAlpha = 0.75;
  context.textAlign = "center";
  context.font = '600 13px "DM Sans", Arial, sans-serif';
  context.letterSpacing = "3px";
  context.fillText(theme.name.toUpperCase(), width / 2, 190, 440);
  context.letterSpacing = "0px";
  context.globalAlpha = 1;

  context.fillStyle = theme.accent;
  context.globalAlpha = 0.75;
  context.fillRect(244, height - 111, 112, 1);
  context.globalAlpha = 1;
}

function drawTopMotif(symbol, color, x, y, size) {
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = color;
  context.font = `${size}px Georgia, serif`;
  context.fillText(symbol, x, y);
  context.restore();
}

function drawPineBranch(x, y, direction) {
  context.save();
  context.translate(x, y);
  context.scale(direction, 1);
  context.strokeStyle = "rgba(226, 239, 213, 0.48)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(28, 19, 63, 6);
  context.stroke();

  for (let index = 0; index < 6; index += 1) {
    const branchX = 11 + index * 8;
    const branchY = 7 + Math.sin(index * 0.62) * 8;
    context.beginPath();
    context.moveTo(branchX, branchY);
    context.lineTo(branchX - 11, branchY - 15);
    context.moveTo(branchX + 2, branchY + 1);
    context.lineTo(branchX - 7, branchY + 15);
    context.stroke();
  }
  context.restore();
}

function wrapText(text, maxWidth, font) {
  context.save();
  context.font = font;
  const lines = [];
  const paragraphs = text.split(/\r?\n/);

  paragraphs.forEach((paragraph) => {
    if (paragraph.length === 0) {
      lines.push("");
      return;
    }

    const words = paragraph.split(/\s+/);
    let line = "";
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= maxWidth || line.length === 0) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    });

    if (line) {
      // Break exceptionally long unspaced words rather than drawing beyond the card.
      while (context.measureText(line).width > maxWidth && line.length > 1) {
        let splitAt = line.length - 1;
        while (splitAt > 1 && context.measureText(line.slice(0, splitAt)).width > maxWidth) {
          splitAt -= 1;
        }
        lines.push(line.slice(0, splitAt));
        line = line.slice(splitAt);
      }
      lines.push(line);
    }
  });

  context.restore();
  return lines;
}

function drawGreetingText(theme) {
  const content = [
    {
      text: fields.recipient.value.trim() ? `Dear ${fields.recipient.value.trim()},` : "",
      font: '500 20px "DM Sans", Arial, sans-serif',
      lineHeight: 29,
      color: state.colors.text,
    },
    {
      text: fields.greeting.value.trim(),
      font: '700 48px "Mountains of Christmas", Georgia, serif',
      lineHeight: 55,
      color: state.colors.text,
    },
    {
      text: fields.message.value.trim(),
      font: '400 20px "DM Sans", Arial, sans-serif',
      lineHeight: 29,
      color: state.colors.text,
    },
    {
      text: fields.sender.value.trim(),
      font: '500 17px "DM Sans", Arial, sans-serif',
      lineHeight: 25,
      color: state.colors.text,
    },
  ];
  const availableWidth = 450;
  const gap = 20;
  const minFontScale = 0.72;
  let scale = 1;
  let sections = [];

  while (scale >= minFontScale) {
    sections = content.map((section) => {
      const font = scaleFont(section.font, scale);
      return {
        ...section,
        font,
        lineHeight: section.lineHeight * scale,
        lines: section.text ? wrapText(section.text, availableWidth, font) : [],
      };
    });
    const totalHeight =
      sections.reduce((total, section) => total + section.lines.length * section.lineHeight, 0) +
      Math.max(0, sections.filter((section) => section.lines.length > 0).length - 1) * gap;
    if (totalHeight <= 480) break;
    scale -= 0.04;
  }

  const visibleSections = sections.filter((section) => section.lines.length > 0);
  const totalHeight =
    visibleSections.reduce((total, section) => total + section.lines.length * section.lineHeight, 0) +
    Math.max(0, visibleSections.length - 1) * gap;
  let y = 225 + (480 - totalHeight) / 2;

  context.textAlign = "center";
  context.textBaseline = "top";
  visibleSections.forEach((section, sectionIndex) => {
    context.font = section.font;
    context.fillStyle = section.color;
    section.lines.forEach((line) => {
      context.fillText(line, canvas.width / 2, y, availableWidth);
      y += section.lineHeight;
    });
    if (sectionIndex < visibleSections.length - 1) y += gap;
  });

  context.fillStyle = theme.accent;
  context.globalAlpha = 0.95;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = '20px "Mountains of Christmas", Georgia, serif';
  context.fillText("with joy & wonder", canvas.width / 2, 715);
  context.globalAlpha = 1;
}

function scaleFont(font, scale) {
  return font.replace(/(\d+(?:\.\d+)?)px/, (_, size) => `${Number(size) * scale}px`);
}

function drawDecorations() {
  state.decorations.forEach((decoration) => {
    const item = stickerOptions[decoration.type];
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `${decoration.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    context.fillText(item.emoji, decoration.x, decoration.y);
    context.restore();
  });
}

function drawSelection(decoration) {
  if (!decoration) return;
  context.save();
  context.strokeStyle = currentTemplate().accent;
  context.lineWidth = 2;
  context.setLineDash([5, 4]);
  context.beginPath();
  context.arc(decoration.x, decoration.y, decoration.size * 0.68, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.arc(decoration.x + decoration.size * 0.56, decoration.y + decoration.size * 0.56, 8, 0, Math.PI * 2);
  context.fillStyle = currentTemplate().accent;
  context.fill();
  context.strokeStyle = "#fff";
  context.lineWidth = 2;
  context.stroke();
  context.restore();
}

function drawSnow() {
  context.save();
  context.fillStyle = "#fff";
  state.snowflakes.forEach((flake) => {
    context.globalAlpha = flake.opacity;
    context.beginPath();
    context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function animate(timestamp) {
  if (!state.snowEnabled) {
    state.animationFrame = null;
    return;
  }

  const elapsed = state.lastFrameTime ? Math.min((timestamp - state.lastFrameTime) / 1000, 0.05) : 0;
  state.lastFrameTime = timestamp;
  state.snowflakes.forEach((flake) => {
    flake.y += flake.speed * elapsed;
    flake.x += flake.drift * elapsed;
    if (flake.y - flake.radius > canvas.height) Object.assign(flake, createSnowflake());
    if (flake.x < -5) flake.x = canvas.width + 5;
    if (flake.x > canvas.width + 5) flake.x = -5;
  });
  drawCard(timestamp);
  state.animationFrame = window.requestAnimationFrame(animate);
}

function startSnow() {
  if (!state.animationFrame) {
    state.lastFrameTime = 0;
    state.animationFrame = window.requestAnimationFrame(animate);
  }
}

function updateSelection(index) {
  state.selectedDecoration = index;
  document.querySelector("#delete-decoration").disabled = index === null;
  drawCard();
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
    y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
  };
}

function hitDecoration(point) {
  for (let index = state.decorations.length - 1; index >= 0; index -= 1) {
    const decoration = state.decorations[index];
    const distance = Math.hypot(point.x - decoration.x, point.y - decoration.y);
    if (distance <= decoration.size * 0.68) return index;
  }
  return null;
}

function isResizeHandle(point, decoration) {
  return Math.hypot(
    point.x - (decoration.x + decoration.size * 0.56),
    point.y - (decoration.y + decoration.size * 0.56),
  ) <= 13;
}

function onPointerDown(event) {
  const point = canvasPoint(event);
  const selected = state.selectedDecoration === null ? null : state.decorations[state.selectedDecoration];
  if (selected && isResizeHandle(point, selected)) {
    state.pointerAction = { type: "resize", index: state.selectedDecoration };
  } else {
    const index = hitDecoration(point);
    if (index === null) {
      updateSelection(null);
      return;
    }
    updateSelection(index);
    state.pointerAction = {
      type: "move",
      index,
      offsetX: point.x - state.decorations[index].x,
      offsetY: point.y - state.decorations[index].y,
    };
  }

  canvas.setPointerCapture(event.pointerId);
  event.preventDefault();
}

function onPointerMove(event) {
  if (!state.pointerAction) return;
  const point = canvasPoint(event);
  const action = state.pointerAction;
  const decoration = state.decorations[action.index];

  if (action.type === "move") {
    const margin = decoration.size * 0.65;
    decoration.x = clamp(point.x - action.offsetX, margin, canvas.width - margin);
    decoration.y = clamp(point.y - action.offsetY, margin, canvas.height - margin);
  } else {
    decoration.size = clamp(
      Math.hypot(point.x - decoration.x, point.y - decoration.y) / 0.79,
      22,
      100,
    );
  }
  drawCard();
}

function stopPointerAction(event) {
  if (state.pointerAction && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
  state.pointerAction = null;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function addDecoration(type) {
  const index = state.decorations.length;
  const positions = [
    { x: 86, y: 292 },
    { x: 514, y: 322 },
    { x: 93, y: 548 },
    { x: 507, y: 560 },
    { x: 300, y: 625 },
    { x: 164, y: 684 },
    { x: 437, y: 680 },
  ];
  const position = positions[index % positions.length];
  state.decorations.push({ type, x: position.x, y: position.y, size: 52 });
  updateSelection(state.decorations.length - 1);
  statusMessage.textContent = `Added ${stickerOptions[type].label}. Drag to move or resize it on the card.`;
}

function setTemplate(templateName) {
  const theme = templates[templateName];
  if (!theme) return;

  state.template = templateName;
  state.colors.start = theme.start;
  state.colors.end = theme.end;
  state.colors.text = theme.text;
  document.querySelector("#background-start").value = theme.start;
  document.querySelector("#background-end").value = theme.end;
  document.querySelector("#text-color").value = theme.text;

  document.querySelectorAll(".template-button").forEach((button) => {
    const isSelected = button.dataset.template === templateName;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  drawCard();
}

document.querySelectorAll(".template-button").forEach((button) => {
  button.addEventListener("click", () => setTemplate(button.dataset.template));
});

Object.entries(fields).forEach(([name, field]) => {
  field.addEventListener("input", () => {
    drawCard();
    statusMessage.textContent = `${name[0].toUpperCase()}${name.slice(1)} updated on the card.`;
  });
});

[
  ["#background-start", "start"],
  ["#background-end", "end"],
  ["#text-color", "text"],
].forEach(([selector, colorName]) => {
  document.querySelector(selector).addEventListener("input", (event) => {
    state.colors[colorName] = event.currentTarget.value;
    drawCard();
  });
});

document.querySelectorAll(".decoration-button").forEach((button) => {
  button.addEventListener("click", () => addDecoration(button.dataset.decoration));
});

document.querySelector("#delete-decoration").addEventListener("click", () => {
  if (state.selectedDecoration === null) return;
  const [removed] = state.decorations.splice(state.selectedDecoration, 1);
  updateSelection(null);
  statusMessage.textContent = `Removed ${stickerOptions[removed.type].label}.`;
});

document.querySelector("#snow-toggle").addEventListener("change", (event) => {
  state.snowEnabled = event.currentTarget.checked;
  if (state.snowEnabled) {
    startSnow();
  } else {
    window.cancelAnimationFrame(state.animationFrame);
    state.animationFrame = null;
    state.lastFrameTime = 0;
    drawCard();
  }
  statusMessage.textContent = `Falling snow ${state.snowEnabled ? "on" : "off"}.`;
});

document.querySelector("#download-button").addEventListener("click", () => {
  drawCard();
  const link = document.createElement("a");
  link.download = "christmas-greeting-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  statusMessage.textContent = "Your Christmas card has been downloaded as a PNG.";
});

canvas.addEventListener("pointerdown", onPointerDown);
canvas.addEventListener("pointermove", onPointerMove);
canvas.addEventListener("pointerup", stopPointerAction);
canvas.addEventListener("pointercancel", stopPointerAction);
canvas.addEventListener("keydown", (event) => {
  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    document.querySelector("#delete-decoration").click();
  }
  if (event.key === "Escape") updateSelection(null);
});

drawCard();
startSnow();
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(drawCard);
}

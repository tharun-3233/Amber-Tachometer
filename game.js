(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const WIDTH = 1280;
  const HEIGHT = 720;
  const TAU = Math.PI * 2;
  const COLORS = {
    ink: "#100d0b",
    panel: "#1b1511",
    panelLight: "#241b14",
    amber: "#f2ae4b",
    amberBright: "#ffd17b",
    cream: "#f5ead7",
    muted: "#a99a85",
    dim: "#695d50",
    red: "#ed6551",
    cyan: "#70c5c6",
    water: "#398995"
  };

  const TUTORIAL_PAGES = [
    {
      title: "WELCOME TO AMBER TACHOMETER",
      paragraphs: [
        "You are trapped inside ancient fossilized amber caverns filled with mysterious mechanical machinery.",
        "Your mission is to control the amber tachometer mechanisms and keep the connected flywheels running safely.",
        "Carefully control the shaft speeds, watch the RPM indicators, and prevent the flywheels from crossing their redline limits."
      ],
      scene: "welcome"
    },
    {
      title: "HOW FLYWHEELS WORK",
      paragraphs: [
        "Flywheels are rotating mechanical wheels connected by shafts.",
        "Each flywheel has a speed measured in RPM (Revolutions Per Minute).",
        "When you change the speed of a connected shaft, the other flywheel may also change its speed. You must control the connected flywheels together."
      ],
      scene: "flywheels"
    },
    {
      title: "CONTROL THE GOVERNORS",
      paragraphs: [
        "Governors help you control the speed of the mechanical shafts.",
        "Increase the speed when necessary. Decrease the speed when a flywheel is becoming too fast.",
        "Select the correct governor and carefully adjust the shaft speed. Your goal is to keep every flywheel below its redline limit."
      ],
      scene: "governors"
    },
    {
      title: "DANGER: REDLINE LIMIT",
      paragraphs: [
        "Every flywheel has a maximum safe speed. The redline indicator shows the dangerous speed limit.",
        "If a flywheel stays above its redline limit for too long, the mechanism will fail and the game will end.",
        "Always watch the RPM indicators. Slow down the flywheels before they become dangerous."
      ],
      scene: "redline"
    },
    {
      title: "THE CAVERN IS FLOODING",
      paragraphs: [
        "In Level 2, water gradually rises inside the amber cavern. Every ten seconds, the water level increases.",
        "Lower control levers may become submerged and temporarily unavailable.",
        "Plan ahead and use the remaining available controls to keep the flywheels stable."
      ],
      scene: "water"
    },
    {
      title: "WATCH OUT FOR RESIN DRIPS",
      paragraphs: [
        "Hardening amber resin drips from the cavern ceiling in Level 2.",
        "When resin covers a control, that control becomes temporarily unavailable.",
        "Move quickly and use another available governor when necessary. Keep watching the flywheel speeds while avoiding the resin hazards."
      ],
      scene: "resin"
    },
    {
      title: "LEARN THE CONTROLS",
      scene: "controls"
    },
    {
      title: "YOU ARE READY!",
      paragraphs: [
        "Control the governors. Keep the coupled flywheels below their redline limits. Watch the RPM indicators.",
        "Stay alert as the water rises. Avoid hardening resin drips.",
        "Complete both cavern levels and master the Amber Tachometer!"
      ],
      scene: "ready"
    }
  ];

  let state = "menu";
  let level = 1;
  let elapsed = 0;
  let totalTime = 0;
  let lastFrame = 0;
  let selectedGovernor = 0;
  let waterLevel = 0;
  let waterStep = 0;
  let warning = "";
  let warningTimer = 0;
  let highScore = 0;
  let hitAreas = [];
  let particles = [];
  let wheels = [];
  let governors = [];
  let shafts = [];
  let drips = [];
  let levelDuration = 0;
  let tutorialPage = 0;
  let tutorialTime = 0;
  let resizeObserver;

  const openTutorial = () => {
    tutorialPage = 0;
    tutorialTime = 0;
    hitAreas = [];
    state = "tutorial";
  };

  const makeLevel = (which) => {
    level = which;
    elapsed = 0;
    totalTime = 0;
    waterLevel = 0;
    waterStep = 0;
    warning = "";
    warningTimer = 0;
    selectedGovernor = 0;
    particles = [];

    if (which === 1) {
      levelDuration = 40;
      wheels = [
        { id: "A", x: 440, y: 390, radius: 78, rpm: 94, rotation: 0, redline: 170, drive: 8, load: 0, stress: 0, label: "INTAKE" },
        { id: "B", x: 840, y: 390, radius: 78, rpm: 108, rotation: 1.4, redline: 175, drive: 8.5, load: 0, stress: 0, label: "EXHAUST" }
      ];
      shafts = [{ from: 0, to: 1, ratio: 1, strength: 1.7 }];
      governors = [
        { id: "01", name: "INTAKE GOVERNOR", x: 440, y: 565, wheel: 0, setpoint: 116, active: true, strength: 1.25, lever: true, submerged: false, resin: 0 },
        { id: "02", name: "EXHAUST GOVERNOR", x: 840, y: 565, wheel: 1, setpoint: 126, active: true, strength: 1.25, lever: true, submerged: false, resin: 0 }
      ];
      drips = [];
    } else {
      levelDuration = 70;
      wheels = [
        { id: "A", x: 300, y: 385, radius: 61, rpm: 103, rotation: 0, redline: 171, drive: 6.4, load: 0, stress: 0, label: "INTAKE" },
        { id: "B", x: 535, y: 285, radius: 61, rpm: 119, rotation: .8, redline: 178, drive: 6.8, load: 0, stress: 0, label: "TRANSFER" },
        { id: "C", x: 775, y: 400, radius: 61, rpm: 111, rotation: 1.5, redline: 174, drive: 6.6, load: 0, stress: 0, label: "PRESSURE" },
        { id: "D", x: 1010, y: 290, radius: 61, rpm: 98, rotation: 2.2, redline: 180, drive: 7, load: 0, stress: 0, label: "OUTFLOW" }
      ];
      shafts = [
        { from: 0, to: 1, ratio: 1, strength: 1.45 },
        { from: 1, to: 2, ratio: 1, strength: 1.45 },
        { from: 2, to: 3, ratio: 1, strength: 1.45 }
      ];
      governors = [
        { id: "01", name: "LOWER INTAKE", x: 300, y: 570, wheel: 0, setpoint: 119, active: true, strength: 2.2, lever: true, submerged: false, resin: 0 },
        { id: "02", name: "TRANSFER", x: 600, y: 525, wheel: 1, setpoint: 128, active: true, strength: 2.2, lever: false, submerged: false, resin: 0 },
        { id: "03", name: "UPPER OUTFLOW", x: 1005, y: 520, wheel: 3, setpoint: 121, active: true, strength: 2.2, lever: false, submerged: false, resin: 0 }
      ];
      drips = [
        { x: 300, y: 91, startY: 91, target: 0, speed: 144, active: false, fired: false, delay: 9, radius: 9 },
        { x: 600, y: 91, startY: 91, target: 1, speed: 152, active: false, fired: false, delay: 21, radius: 9 },
        { x: 1005, y: 91, startY: 91, target: 2, speed: 148, active: false, fired: false, delay: 34, radius: 9 },
        { x: 300, y: 91, startY: 91, target: 0, speed: 150, active: false, fired: false, delay: 49, radius: 9 },
        { x: 600, y: 91, startY: 91, target: 1, speed: 146, active: false, fired: false, delay: 60, radius: 9 }
      ];
    }
    state = "playing";
  };

  const showWarning = (message) => {
    warning = message;
    warningTimer = 2.8;
  };

  const addHitArea = (x, y, w, h, action) => hitAreas.push({ x, y, w, h, action });

  const toggleGovernor = (index) => {
    const governor = governors[index];
    if (!governor) return;
    if (governor.submerged) {
      showWarning("LEVER SUBMERGED · SELECT ANOTHER GOVERNOR");
      return;
    }
    if (governor.resin > 0) {
      showWarning("RESIN SETTING · CONTROL TEMPORARILY LOCKED");
      return;
    }
    governor.active = !governor.active;
    selectedGovernor = index;
    showWarning(governor.active ? "GOVERNOR ENGAGED" : "GOVERNOR RELEASED");
  };

  const adjustGovernor = (amount) => {
    const governor = governors[selectedGovernor];
    if (!governor) return;
    if (governor.submerged || governor.resin > 0) {
      showWarning(governor.submerged ? "LEVER SUBMERGED · SELECT ANOTHER GOVERNOR" : "RESIN SETTING · SELECT ANOTHER GOVERNOR");
      return;
    }
    governor.setpoint = Math.max(75, Math.min(150, governor.setpoint + amount));
    if (!governor.active) governor.active = true;
    showWarning(`${governor.name} · ${Math.round(governor.setpoint)} RPM`);
  };

  const updatePhysics = (dt) => {
    elapsed += dt;
    totalTime += dt;
    if (warningTimer > 0) warningTimer -= dt;

    if (level === 2) {
      const newStep = Math.min(6, Math.floor(elapsed / 10));
      if (newStep > waterStep) {
        waterStep = newStep;
        waterLevel = Math.min(.63, waterStep * .105);
        showWarning(`WATER RISING · TIDE ${waterStep} OF 6`);
        governors.forEach((g) => {
          g.submerged = g.lever && waterLevel >= .30;
        });
      }
      drips.forEach((drip) => {
        if (!drip.fired && elapsed >= drip.delay) {
          drip.active = true;
          drip.fired = true;
          drip.y = drip.startY;
        }
        if (!drip.active) return;
        drip.y += drip.speed * dt;
        const target = governors[drip.target];
        if (target && drip.y >= target.y - 20) {
          drip.active = false;
          drip.y = drip.startY;
          if (!target.submerged) {
            target.resin = Math.max(target.resin, 3);
            showWarning(`RESIN HIT · ${target.name} LOCKED FOR 3 SECONDS`);
          } else {
            showWarning("RESIN SPLASHED INTO THE TIDE · LEVER STILL SAFE");
          }
        }
      });
    }

    governors.forEach((governor) => {
      if (governor.resin > 0) governor.resin = Math.max(0, governor.resin - dt);
    });

    const acceleration = wheels.map((wheel, index) => {
      const wave = level === 1
        ? 1.1 + Math.sin(elapsed * .72 + index * 1.8) * .75
        : 1.6 + Math.sin(elapsed * .56 + index * 1.4) * 1.25 + Math.max(0, Math.sin(elapsed * .2 + index)) * .9;
      let force = wheel.drive + wave - wheel.load;
      shafts.forEach((shaft) => {
        if (shaft.from === index || shaft.to === index) {
          const otherIndex = shaft.from === index ? shaft.to : shaft.from;
          const direction = shaft.from === index ? 1 : shaft.ratio;
          force += (wheels[otherIndex].rpm * direction - wheel.rpm) * shaft.strength;
        }
      });
      governors.forEach((governor) => {
        if (governor.wheel !== index || !governor.active || governor.resin > 0 || governor.submerged) return;
        force += (governor.setpoint - wheel.rpm) * governor.strength;
      });
      force -= (wheel.rpm - 80) * .045;
      return force;
    });

    wheels.forEach((wheel, index) => {
      wheel.rpm = Math.max(0, Math.min(260, wheel.rpm + acceleration[index] * dt));
      wheel.rotation = (wheel.rotation + (wheel.rpm / 60) * TAU * dt) % TAU;
      if (wheel.rpm >= wheel.redline) wheel.stress += dt;
      else wheel.stress = Math.max(0, wheel.stress - dt * 1.4);
      if (wheel.stress >= 2.5) {
        state = "gameover";
        showWarning(`FLYWHEEL ${wheel.id} HELD ABOVE REDLINE`);
      }
    });

    if (elapsed >= levelDuration && state === "playing") {
      highScore = Math.max(highScore, Math.round(totalTime));
      state = "complete";
    }
  };

  const updateParticles = (dt) => {
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    if (Math.random() < dt * 7) {
      particles.push({
        x: 110 + Math.random() * 1060,
        y: 170 + Math.random() * 400,
        vx: -3 + Math.random() * 6,
        vy: -7 - Math.random() * 7,
        life: 3 + Math.random() * 4,
        size: 1 + Math.random() * 2
      });
    }
  };

  const roundedRect = (x, y, w, h, r, fill, stroke) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  };

  const text = (value, x, y, size, color, weight = 500, align = "left", font = "Manrope, Segoe UI, sans-serif") => {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  };

  const drawBackground = (time) => {
    const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bg.addColorStop(0, "#1c140e");
    bg.addColorStop(.55, "#17110d");
    bg.addColorStop(1, "#100d0b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow = ctx.createRadialGradient(640, 350, 50, 640, 350, 620);
    glow.addColorStop(0, "rgba(169, 91, 24, .12)");
    glow.addColorStop(1, "rgba(20, 13, 9, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#1a130e";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 100);
    for (let x = 0; x <= WIDTH; x += 90) {
      ctx.lineTo(x, 75 + Math.sin(x * .037) * 17 + Math.cos(x * .013) * 24);
    }
    ctx.lineTo(WIDTH, 0); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "rgba(224, 159, 71, .12)";
    ctx.lineWidth = 2;
    for (let x = 30; x < WIDTH; x += 126) {
      const y = 95 + Math.sin(x * .037) * 17 + Math.cos(x * .013) * 24;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 24, y + 85); ctx.stroke();
    }
    ctx.fillStyle = "rgba(237, 177, 86, .35)";
    particles.forEach((p) => {
      ctx.globalAlpha = Math.min(1, p.life / 2);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#17110d";
    ctx.fillRect(0, 627, WIDTH, 93);
    ctx.strokeStyle = "rgba(227, 166, 78, .12)";
    ctx.beginPath(); ctx.moveTo(0, 627); ctx.lineTo(WIDTH, 627); ctx.stroke();
  };

  const drawWater = (time) => {
    if (waterLevel <= 0) return;
    const surface = HEIGHT - (waterLevel * 550);
    const gradient = ctx.createLinearGradient(0, surface, 0, HEIGHT);
    gradient.addColorStop(0, "rgba(65, 156, 164, .48)");
    gradient.addColorStop(1, "rgba(20, 77, 89, .78)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, surface);
    for (let x = 0; x <= WIDTH; x += 20) {
      ctx.lineTo(x, surface + Math.sin(x * .035 + time * 1.7) * 4 + Math.sin(x * .012 - time) * 3);
    }
    ctx.lineTo(WIDTH, HEIGHT); ctx.lineTo(0, HEIGHT); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(135, 223, 219, .7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 12) {
      const y = surface + Math.sin(x * .035 + time * 1.7) * 4 + Math.sin(x * .012 - time) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const drawShafts = () => {
    shafts.forEach((shaft) => {
      const a = wheels[shaft.from];
      const b = wheels[shaft.to];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      const nx = -dy / length;
      const ny = dx / length;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(6, 5, 4, .75)";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * 13, a.y + ny * 13);
      ctx.lineTo(b.x + nx * 13, b.y + ny * 13);
      ctx.stroke();
      ctx.strokeStyle = "#74502d";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * 13, a.y + ny * 13);
      ctx.lineTo(b.x + nx * 13, b.y + ny * 13);
      ctx.stroke();
      ctx.strokeStyle = "rgba(248, 183, 85, .55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * 13, a.y + ny * 13);
      ctx.lineTo(b.x + nx * 13, b.y + ny * 13);
      ctx.stroke();
      const midX = (a.x + b.x) / 2 + nx * 13;
      const midY = (a.y + b.y) / 2 + ny * 13;
      ctx.fillStyle = "#bb8345";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.arc(midX + nx * i * 7, midY + ny * i * 7, 5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    });
  };

  const drawWheel = (wheel) => {
    const danger = wheel.rpm / wheel.redline;
    const glowColor = danger >= .88 ? "rgba(237, 101, 81, .36)" : "rgba(227, 155, 61, .22)";
    ctx.save();
    ctx.translate(wheel.x, wheel.y);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#21170f";
    ctx.beginPath(); ctx.arc(0, 0, wheel.radius + 2, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#8c6034";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, wheel.radius - 3, 0, TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(250, 190, 103, .58)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, wheel.radius - 10, 0, TAU); ctx.stroke();
    const teeth = 12;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * TAU + wheel.rotation;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? "#9a6736" : "#c18a4a";
      ctx.fillRect(-5, -wheel.radius - 7, 10, 15);
      ctx.restore();
    }
    ctx.rotate(wheel.rotation);
    ctx.strokeStyle = "#d49a51";
    ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -wheel.radius + 14); ctx.stroke();
      ctx.fillStyle = "#c18a4a";
      ctx.beginPath(); ctx.arc(0, -wheel.radius + 16, 5, 0, TAU); ctx.fill();
    }
    const hub = ctx.createRadialGradient(-5, -5, 2, 0, 0, 24);
    hub.addColorStop(0, "#ffd287");
    hub.addColorStop(.42, "#c48237");
    hub.addColorStop(1, "#624120");
    ctx.fillStyle = hub;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#efbb69"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#281b11";
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
    ctx.restore();

    text(wheel.label, wheel.x, wheel.y - wheel.radius - 22, 10, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
    drawTachometer(wheel);
  };

  const drawTachometer = (wheel) => {
    const x = wheel.x;
    const y = wheel.y + wheel.radius + 31;
    const start = Math.PI * .76;
    const end = Math.PI * 2.24;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(244, 222, 187, .13)";
    ctx.beginPath(); ctx.arc(x, y, 35, start, end); ctx.stroke();
    const redStart = start + (end - start) * .79;
    ctx.strokeStyle = COLORS.red;
    ctx.globalAlpha = .68;
    ctx.beginPath(); ctx.arc(x, y, 35, redStart, end); ctx.stroke();
    ctx.globalAlpha = 1;
    const fraction = Math.max(0, Math.min(1, wheel.rpm / wheel.redline));
    const angle = start + (end - start) * fraction;
    ctx.strokeStyle = fraction >= .85 ? COLORS.red : COLORS.amberBright;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * 28, y + Math.sin(angle) * 28); ctx.stroke();
    text(`${Math.round(wheel.rpm)}`, x, y + 2, 17, fraction >= .85 ? COLORS.red : COLORS.cream, 800, "center");
    text("RPM", x, y + 18, 8, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
    text(`REDLINE ${wheel.redline}`, x, y + 49, 8, COLORS.dim, 500, "center", '"DM Mono", Consolas, monospace');
    if (fraction >= .85) {
      text("REDLINE", x, y - 51, 9, COLORS.red, 800, "center", '"DM Mono", Consolas, monospace');
    }
  };

  const drawGovernor = (governor, index) => {
    const selected = index === selectedGovernor;
    const locked = governor.resin > 0 || governor.submerged;
    const x = governor.x;
    const y = governor.y;
    ctx.save();
    ctx.shadowColor = selected ? "rgba(245, 174, 75, .27)" : "transparent";
    ctx.shadowBlur = selected ? 18 : 0;
    roundedRect(x - 100, y - 30, 200, 61, 8, selected ? "#302217" : "#211912", selected ? "#d99b47" : "#60492f");
    ctx.restore();
    const leverGradient = ctx.createLinearGradient(x - 90, y - 17, x - 65, y + 16);
    leverGradient.addColorStop(0, locked ? "#6d5843" : "#f7c879");
    leverGradient.addColorStop(1, locked ? "#48392d" : "#9b5b28");
    ctx.fillStyle = leverGradient;
    ctx.beginPath(); ctx.arc(x - 73, y, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = selected ? "#ffdb95" : "#b77839";
    ctx.lineWidth = 2; ctx.stroke();
    const leverAngle = governor.active ? -.52 : .7;
    ctx.strokeStyle = governor.active && !locked ? "#f5d090" : "#8a7560";
    ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 73, y); ctx.lineTo(x - 73 + Math.cos(leverAngle) * 19, y + Math.sin(leverAngle) * 19); ctx.stroke();
    ctx.textAlign = "left";
    text(governor.name, x - 50, y - 12, 9, selected ? COLORS.amberBright : COLORS.muted, 800, "left", '"DM Mono", Consolas, monospace');
    text(`${Math.round(governor.setpoint)} RPM`, x - 50, y + 8, 12, COLORS.cream, 700);
    const status = locked ? (governor.submerged ? "SUBMERGED" : "RESIN LOCK") : governor.active ? "GOVERNING" : "RELEASED";
    const statusColor = locked ? COLORS.cyan : governor.active ? "#9bc58e" : COLORS.dim;
    text(status, x + 89, y + 8, 8, statusColor, 700, "right", '"DM Mono", Consolas, monospace');
    if (governor.resin > 0) {
      ctx.fillStyle = "rgba(202, 141, 49, .85)";
      ctx.beginPath(); ctx.ellipse(x - 3, y - 19, 51, 10, 0, 0, TAU); ctx.fill();
      text(`${Math.ceil(governor.resin)}s`, x + 83, y - 11, 8, COLORS.amberBright, 700, "right", '"DM Mono", Consolas, monospace');
    }
    if (governor.submerged) {
      ctx.fillStyle = "rgba(49, 129, 146, .58)";
      ctx.fillRect(x - 99, y + 5, 198, 25);
    }
    addHitArea(x - 101, y - 31, 202, 63, () => { selectedGovernor = index; });
    addHitArea(x - 94, y - 19, 42, 38, () => toggleGovernor(index));
  };

  const drawDrips = () => {
    drips.forEach((drip) => {
      if (!drip.active) {
        if (elapsed > drip.delay - 2 && elapsed < drip.delay) {
          const countdown = Math.max(1, Math.ceil(drip.delay - elapsed));
          ctx.fillStyle = "rgba(244, 174, 75, .8)";
          ctx.beginPath(); ctx.arc(drip.x, 100, 4, 0, TAU); ctx.fill();
          text(`DRIP IN ${countdown}`, drip.x, 119, 8, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
        }
        return;
      }
      ctx.shadowColor = COLORS.amber; ctx.shadowBlur = 20;
      ctx.fillStyle = "#f4b24f";
      ctx.beginPath(); ctx.ellipse(drip.x, drip.y, drip.radius, drip.radius * 1.35, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(drip.x - 4, drip.y - 4); ctx.lineTo(drip.x, drip.y - 22); ctx.lineTo(drip.x + 4, drip.y - 4); ctx.fill();
      ctx.shadowBlur = 0;
    });
  };

  const drawHud = () => {
    text("AMBER TACHOMETER", 42, 38, 15, COLORS.cream, 800);
    text(`LEVEL 0${level}  /  ${level === 1 ? "THE FIRST ROTOR" : "THE FLOODED WORKS"}`, 42, 63, 9, COLORS.amber, 700, "left", '"DM Mono", Consolas, monospace');
    const progress = Math.max(0, Math.min(1, elapsed / levelDuration));
    roundedRect(453, 31, 374, 35, 7, "rgba(25, 19, 14, .9)", "rgba(216, 164, 91, .21)");
    text(level === 1 ? "STABILIZE THE COUPLED SHAFTS" : "HOLD THE LINE · WATCH THE TIDE", 640, 44, 9, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
    ctx.fillStyle = "rgba(230, 160, 62, .2)";
    roundedRect(468, 55, 344, 3, 1, "rgba(230, 160, 62, .14)");
    roundedRect(468, 55, 344 * progress, 3, 1, COLORS.amber);
    roundedRect(1056, 28, 184, 39, 7, "rgba(25, 19, 14, .9)", "rgba(216, 164, 91, .21)");
    text(`${Math.ceil(levelDuration - elapsed)}s`, 1080, 47, 17, COLORS.cream, 800);
    text(level === 2 ? `TIDE ${waterStep}/6` : "STABILITY RUN", 1225, 47, 8, level === 2 && waterLevel > .12 ? COLORS.cyan : COLORS.muted, 700, "right", '"DM Mono", Consolas, monospace');

    const pauseLabel = "Ⅱ";
    roundedRect(1216, 91, 34, 32, 6, "#201811", "#654a2d");
    text(pauseLabel, 1233, 107, 12, COLORS.cream, 800, "center");
    addHitArea(1216, 91, 34, 32, () => { state = state === "paused" ? "playing" : "paused"; });

    if (warningTimer > 0 && warning) {
      roundedRect(426, 91, 428, 30, 6, "rgba(74, 42, 20, .94)", "rgba(229, 164, 71, .45)");
      text(warning, 640, 106, 9, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
    }
  };

  const drawControls = () => {
    text("GOVERNORS", 42, 657, 9, COLORS.amber, 700, "left", '"DM Mono", Consolas, monospace');
    const help = level === 2 ? "A / D  SET RPM      W / S  SELECT      SPACE  ENGAGE      P  PAUSE"
      : "A / D  SET RPM      W / S  SELECT      SPACE  ENGAGE      P  PAUSE";
    text(help, 640, 657, 9, COLORS.muted, 500, "center", '"DM Mono", Consolas, monospace');
    text(`${Math.ceil(Math.max(0, levelDuration - elapsed))} SECONDS TO STABILITY`, 1238, 657, 8, COLORS.dim, 500, "right", '"DM Mono", Consolas, monospace');
  };

  const drawGame = (time) => {
    hitAreas = [];
    drawBackground(time);
    drawShafts();
    wheels.forEach(drawWheel);
    drawDrips();
    governors.forEach(drawGovernor);
    if (level === 2) drawWater(time);
    drawHud();
    drawControls();
  };

  const drawButton = (label, x, y, w, h, action, primary = false) => {
    const fill = primary ? "#d18b36" : "#231a13";
    const stroke = primary ? "#f1b85d" : "#715332";
    roundedRect(x, y, w, h, 7, fill, stroke);
    text(label, x + w / 2, y + h / 2, 11, primary ? "#1b1209" : COLORS.cream, 800, "center", '"DM Mono", Consolas, monospace');
    addHitArea(x, y, w, h, action);
  };

  const drawTutorialParagraphs = (paragraphs, x, y, maxWidth) => {
    ctx.font = "500 14px Manrope, Segoe UI, sans-serif";
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    let lineY = y;
    paragraphs.forEach((paragraph) => {
      let line = "";
      paragraph.split(/\s+/).forEach((word) => {
        const candidate = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          ctx.fillText(line, x, lineY);
          lineY += 23;
          line = word;
        } else {
          line = candidate;
        }
      });
      if (line) {
        ctx.fillText(line, x, lineY);
        lineY += 23;
      }
      lineY += 13;
    });
  };

  const drawTutorialWheel = (x, y, radius, rotation, rpm, redline, label) => {
    drawWheel({
      x,
      y,
      radius,
      rotation,
      rpm,
      redline,
      label
    });
  };

  const drawTutorialShaft = (x1, y1, x2, y2) => {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#74502d";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = "rgba(248, 183, 85, .72)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  };

  const drawTutorialMachine = (time, showRpmHighlight = false) => {
    drawTutorialShaft(855, 341, 1005, 341);
    drawTutorialWheel(830, 341, 46, time * 1.4, 112 + Math.sin(time) * 5, 175, "FLYWHEEL A");
    drawTutorialWheel(1030, 341, 46, -time * 1.2, 119 + Math.sin(time + 1) * 5, 180, "FLYWHEEL B");
    text("CONNECTED SHAFT", 930, 341, 8, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
    roundedRect(800, 458, 260, 39, 7, "#261b12", "rgba(225, 164, 77, .35)");
    text("RPM = REVOLUTIONS PER MINUTE", 930, 478, 9, COLORS.cream, 700, "center", '"DM Mono", Consolas, monospace');
    if (showRpmHighlight) {
      ctx.strokeStyle = COLORS.amberBright;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.ellipse(830, 437, 46, 34, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(1030, 437, 46, 34, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      text("RPM INDICATORS", 930, 520, 9, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
    }
  };

  const drawTutorialGovernor = (time) => {
    drawTutorialWheel(930, 306, 47, time * 1.35, 122 + Math.sin(time * 1.5) * 18, 175, "GOVERNED FLYWHEEL");
    roundedRect(823, 432, 215, 83, 9, "#261b12", "#a87539");
    ctx.fillStyle = "#d99b47";
    ctx.beginPath(); ctx.arc(857, 474, 16, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#ffe0a2";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const angle = Math.sin(time * 1.5) * .68 - .5;
    ctx.beginPath();
    ctx.moveTo(857, 474);
    ctx.lineTo(857 + Math.cos(angle) * 23, 474 + Math.sin(angle) * 23);
    ctx.stroke();
    text("GOVERNOR", 889, 461, 9, COLORS.amberBright, 800, "left", '"DM Mono", Consolas, monospace');
    text(`${Math.round(122 + Math.sin(time * 1.5) * 18)} RPM SETPOINT`, 889, 484, 9, COLORS.cream, 600, "left", '"DM Mono", Consolas, monospace');
    text("A / D  − / +", 930, 540, 10, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
  };

  const drawTutorialRedline = (time) => {
    const rpm = 112 + ((Math.sin(time * 1.6) + 1) / 2) * 77;
    const examples = [
      { x: 810, rpm: 112, label: "SAFE RPM", color: "#9bc58e" },
      { x: 1020, rpm, label: rpm > 155 ? "DANGER RPM" : "APPROACHING", color: rpm > 155 ? COLORS.red : COLORS.amber }
    ];
    examples.forEach((example) => {
      roundedRect(example.x - 75, 265, 150, 203, 9, "#211810", "rgba(220, 163, 83, .25)");
      const sample = { x: example.x, y: 337, radius: 48, rotation: time, rpm: example.rpm, redline: 175, label: "" };
      drawWheel(sample);
      text(example.label, example.x, 473, 10, example.color, 800, "center", '"DM Mono", Consolas, monospace');
      text(`${Math.round(example.rpm)} / 175 RPM`, example.x, 494, 9, COLORS.muted, 600, "center", '"DM Mono", Consolas, monospace');
    });
    const pulse = .65 + Math.sin(time * 5) * .25;
    ctx.fillStyle = `rgba(237, 101, 81, ${pulse})`;
    ctx.beginPath(); ctx.arc(1020, 248, 8, 0, TAU); ctx.fill();
    text("REDLINE", 1020, 230, 9, COLORS.red, 800, "center", '"DM Mono", Consolas, monospace');
  };

  const drawTutorialWater = (time) => {
    roundedRect(776, 247, 315, 270, 10, "#201810", "rgba(220, 163, 83, .3)");
    for (let x = 792; x < 1080; x += 38) {
      ctx.strokeStyle = "rgba(219, 167, 92, .18)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 270); ctx.lineTo(x + 13, 332 + Math.sin(x) * 8); ctx.stroke();
    }
    roundedRect(835, 334, 198, 83, 8, "#2a1c12", "#805529");
    text("LOWER CONTROL", 934, 354, 9, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
    ctx.fillStyle = "#d99b47";
    ctx.beginPath(); ctx.arc(866, 387, 12, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#ffda99"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(866, 387); ctx.lineTo(881, 369); ctx.stroke();
    const surface = 483 - (Math.sin(time * .65) + 1) * 54;
    const water = ctx.createLinearGradient(0, surface, 0, 516);
    water.addColorStop(0, "rgba(92, 192, 193, .72)");
    water.addColorStop(1, "rgba(38, 104, 119, .9)");
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.moveTo(778, surface);
    for (let x = 778; x <= 1090; x += 12) ctx.lineTo(x, surface + Math.sin(x * .05 + time * 2) * 3);
    ctx.lineTo(1090, 516); ctx.lineTo(778, 516); ctx.closePath(); ctx.fill();
    text("TIDE RISES EVERY 10 SECONDS", 934, 278, 9, COLORS.cyan, 700, "center", '"DM Mono", Consolas, monospace');
    if (surface < 420) text("LEVER SUBMERGED", 934, 438, 9, COLORS.cyan, 800, "center", '"DM Mono", Consolas, monospace');
  };

  const drawTutorialResin = (time) => {
    roundedRect(776, 247, 315, 270, 10, "#201810", "rgba(220, 163, 83, .3)");
    ctx.fillStyle = "#2a1d13";
    ctx.beginPath(); ctx.moveTo(777, 248); ctx.lineTo(1090, 248); ctx.lineTo(1090, 276); ctx.quadraticCurveTo(935, 305, 777, 276); ctx.closePath(); ctx.fill();
    const dripY = 280 + ((time * 95) % 147);
    ctx.shadowColor = COLORS.amber;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.amberBright;
    ctx.beginPath(); ctx.ellipse(934, dripY, 8, 13, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(930, dripY - 5); ctx.lineTo(934, dripY - 25); ctx.lineTo(938, dripY - 5); ctx.fill();
    ctx.shadowBlur = 0;
    roundedRect(834, 425, 200, 61, 8, "#362519", "#bb7931");
    ctx.fillStyle = "#9c652c";
    ctx.beginPath(); ctx.ellipse(933, 417, 55, 13, 0, 0, TAU); ctx.fill();
    text("GOVERNOR", 934, 448, 9, COLORS.cream, 700, "center", '"DM Mono", Consolas, monospace');
    text("RESIN LOCK · 3s", 934, 469, 9, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
    text("ONE CONTROL LOCKED · OTHERS AVAILABLE", 934, 510, 8, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
  };

  const drawTutorialControls = () => {
    const leftX = 155;
    const top = 255;
    const keys = [
      ["A / LEFT ARROW", "Decrease selected shaft speed"],
      ["D / RIGHT ARROW", "Increase selected shaft speed"],
      ["W / UP ARROW", "Select next governor"],
      ["S / DOWN ARROW", "Select previous governor"],
      ["SPACE", "Activate selected governor"],
      ["P", "Pause or resume the game"],
      ["R", "Restart the current level"]
    ];
    roundedRect(leftX, 230, 575, 310, 10, "#201810", "rgba(220, 163, 83, .3)");
    roundedRect(765, 230, 360, 310, 10, "#201810", "rgba(220, 163, 83, .3)");
    text("KEYBOARD", leftX + 22, 252, 9, COLORS.amber, 800, "left", '"DM Mono", Consolas, monospace');
    text("MOUSE", 789, 252, 9, COLORS.amber, 800, "left", '"DM Mono", Consolas, monospace');
    keys.forEach((item, index) => {
      const col = index < 4 ? 0 : 1;
      const row = col === 0 ? index : index - 4;
      const x = leftX + 18 + col * 280;
      const y = top + row * 64;
      roundedRect(x, y, 258, 52, 6, "#2b2017", "rgba(225, 164, 77, .18)");
      text(item[0], x + 12, y + 16, 8, COLORS.amberBright, 700, "left", '"DM Mono", Consolas, monospace');
      text(item[1], x + 12, y + 36, 9, COLORS.cream, 500, "left");
    });
    const mouse = [
      ["CLICK A GOVERNOR", "Select that governor."],
      ["CLICK ITS LEVER", "Engage or release the control."],
      ["CLICK PAUSE", "Pause or resume the game."]
    ];
    mouse.forEach((item, index) => {
      const y = 273 + index * 75;
      roundedRect(787, y, 316, 62, 6, "#2b2017", "rgba(225, 164, 77, .18)");
      text(item[0], 801, y + 18, 8, COLORS.amberBright, 700, "left", '"DM Mono", Consolas, monospace');
      drawTutorialParagraphs([item[1]], 801, y + 34, 285);
    });
  };

  const drawTutorialReady = (time) => {
    drawTutorialParagraphs(TUTORIAL_PAGES[7].paragraphs, 160, 247, 480);
    roundedRect(752, 231, 357, 91, 8, "#261b12", "rgba(225, 164, 77, .35)");
    text("LEVEL 1 — AMBER INTRODUCTION", 774, 259, 11, COLORS.amberBright, 800, "left", '"DM Mono", Consolas, monospace');
    text("Learn the basic mechanics.", 774, 291, 11, COLORS.muted, 500);
    roundedRect(752, 337, 357, 91, 8, "#261b12", "rgba(225, 164, 77, .35)");
    text("LEVEL 2 — FLOODED AMBER CAVERN", 774, 365, 10, COLORS.cyan, 800, "left", '"DM Mono", Consolas, monospace');
    text("Master the advanced multi-node machinery.", 774, 397, 10, COLORS.muted, 500);
    drawTutorialWheel(1068, 495, 24, time * 1.3, 118, 175, "");
  };

  const drawTutorial = (time) => {
    hitAreas = [];
    drawBackground(time);
    roundedRect(105, 66, 1070, 588, 14, "rgba(25, 19, 14, .97)", "rgba(229, 169, 85, .46)");
    text("FIELD GUIDE  /  AMBER CAVERN", 155, 99, 9, COLORS.amber, 800, "left", '"DM Mono", Consolas, monospace');
    text(`${tutorialPage + 1} / ${TUTORIAL_PAGES.length}`, 1125, 99, 10, COLORS.cream, 700, "right", '"DM Mono", Consolas, monospace');
    roundedRect(155, 119, 970, 3, 1, "rgba(230, 160, 62, .15)");
    roundedRect(155, 119, 970 * ((tutorialPage + 1) / TUTORIAL_PAGES.length), 3, 1, COLORS.amber);

    const page = TUTORIAL_PAGES[tutorialPage];
    text(page.title, 155, 166, tutorialPage === 0 ? 25 : 24, COLORS.cream, 800);

    if (page.scene === "controls") {
      drawTutorialControls();
    } else if (page.scene === "ready") {
      drawTutorialReady(time);
    } else {
      drawTutorialParagraphs(page.paragraphs, 160, 224, 525);
      roundedRect(748, 209, 370, 353, 10, "rgba(29, 21, 14, .78)", "rgba(222, 164, 85, .28)");
      if (page.scene === "welcome") {
        drawTutorialMachine(time);
        text("TWO ROTORS · ONE CONNECTED SYSTEM", 933, 536, 8, COLORS.muted, 700, "center", '"DM Mono", Consolas, monospace');
      } else if (page.scene === "flywheels") {
        drawTutorialMachine(time, true);
        text("A SHAFT LINKS THEIR SPEEDS", 930, 536, 9, COLORS.amberBright, 700, "center", '"DM Mono", Consolas, monospace');
      } else if (page.scene === "governors") {
        drawTutorialGovernor(time);
      } else if (page.scene === "redline") {
        drawTutorialRedline(time);
      } else if (page.scene === "water") {
        drawTutorialWater(time);
      } else if (page.scene === "resin") {
        drawTutorialResin(time);
      }
    }

    roundedRect(155, 583, 970, 1, 0, "rgba(225, 164, 77, .22)");
    drawButton("MAIN MENU", 155, 599, 150, 38, () => { state = "menu"; }, false);
    if (tutorialPage > 0) {
      drawButton("PREVIOUS", 790, 599, 128, 38, () => { tutorialPage--; }, false);
    }
    if (tutorialPage === TUTORIAL_PAGES.length - 1) {
      drawButton("START LEVEL 1", 932, 596, 193, 44, () => makeLevel(1), true);
    } else {
      drawButton("NEXT", 952, 599, 173, 38, () => { tutorialPage++; }, true);
    }
  };

  const overlay = (title, subtitle, drawActions) => {
    ctx.fillStyle = "rgba(11, 9, 7, .78)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    roundedRect(350, 156, 580, 408, 15, "rgba(27, 21, 16, .97)", "rgba(229, 169, 85, .38)");
    ctx.textAlign = "center";
    text(title, 640, 220, 32, COLORS.cream, 800, "center");
    text(subtitle, 640, 259, 11, COLORS.amber, 700, "center", '"DM Mono", Consolas, monospace');
    drawActions();
  };

  const drawMenu = () => {
    hitAreas = [];
    drawBackground(0);
    const ambientWheels = [
      { x: 426, y: 443, radius: 103, rpm: 97, redline: 170, rotation: totalTime * 1.3, label: "" },
      { x: 850, y: 443, radius: 103, rpm: 119, redline: 175, rotation: -totalTime * 1.1, label: "" }
    ];
    ambientWheels.forEach((wheel) => {
      ctx.save(); ctx.globalAlpha = .57; drawWheel(wheel); ctx.restore();
    });
    ctx.fillStyle = "rgba(14, 11, 8, .70)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text("AMBER TACHOMETER", 640, 204, 38, COLORS.cream, 800, "center");
    text("GOVERN THE SHAFT. OUTLAST THE TIDE.", 640, 250, 11, COLORS.amber, 700, "center", '"DM Mono", Consolas, monospace');
    text("A two-stage cavern engineering puzzle", 640, 286, 13, COLORS.muted, 500, "center");
    text("Keep coupled flywheels below their redlines through two amber-cavern levels.", 640, 310, 10, COLORS.muted, 500, "center");
    drawButton("PLAY GAME", 495, 344, 290, 48, openTutorial, true);
    drawButton("HOW TO PLAY", 495, 406, 290, 42, openTutorial, false);
    text("A / D  SET RPM     W / S  SELECT     SPACE  ENGAGE     P  PAUSE", 640, 483, 9, COLORS.cream, 500, "center", '"DM Mono", Consolas, monospace');
    text("LEVEL 02 ADDS RISING WATER, SUBMERGED LEVERS & RESIN DRIPS", 640, 532, 8, "#b18b5d", 700, "center", '"DM Mono", Consolas, monospace');
    text("CLICK A GOVERNOR TO SELECT · CLICK ITS LEVER TO ENGAGE / RELEASE", 640, 560, 8, COLORS.dim, 500, "center", '"DM Mono", Consolas, monospace');
  };

  const drawPaused = () => {
    overlay("PAUSED", "THE SHAFTS ARE HOLDING", () => {
      drawButton("RESUME", 495, 327, 290, 46, () => { state = "playing"; }, true);
      drawButton("RESTART LEVEL", 495, 389, 290, 42, () => makeLevel(level));
      drawButton("MAIN MENU", 495, 446, 290, 42, () => { state = "menu"; });
    });
  };

  const drawComplete = () => {
    overlay(level === 1 ? "SHAFTS STABILIZED" : "THE WORKS HOLD", level === 1 ? "LEVEL 01 COMPLETE · THE RESIN REMEMBERS" : "LEVEL 02 COMPLETE · THE CAVERN IS SAFE", () => {
      text("Every flywheel stayed below its redline.", 640, 315, 12, COLORS.muted, 500, "center");
      if (level === 1) {
        drawButton("CONTINUE TO LEVEL 02", 475, 361, 330, 47, () => makeLevel(2), true);
        drawButton("REPLAY LEVEL 01", 495, 426, 290, 40, () => makeLevel(1));
      } else {
        text("Two levels · one very well-governed machine.", 640, 345, 10, COLORS.muted, 500, "center");
        drawButton("PLAY AGAIN", 495, 387, 290, 44, () => makeLevel(1), true);
        drawButton("MAIN MENU", 495, 449, 290, 40, () => { state = "menu"; });
      }
    });
  };

  const drawGameOver = () => {
    const failed = wheels.find((wheel) => wheel.stress >= 2.5);
    overlay("REDLINE BREACH", failed ? `FLYWHEEL ${failed.id} OVERHEATED · ${Math.round(failed.rpm)} RPM` : "A FLYWHEEL EXCEEDED ITS SAFE LIMIT", () => {
      text("Engage its governor or lower the setpoint sooner.", 640, 318, 11, COLORS.muted, 500, "center");
      drawButton("RESTART LEVEL", 495, 366, 290, 46, () => makeLevel(level), true);
      drawButton("MAIN MENU", 495, 431, 290, 42, () => { state = "menu"; });
    });
  };

  const render = (time) => {
    if (state === "menu") drawMenu();
    else if (state === "tutorial") drawTutorial(tutorialTime);
    else {
      drawGame(time);
      if (state === "paused") drawPaused();
      if (state === "complete") drawComplete();
      if (state === "gameover") drawGameOver();
    }
  };

  const frame = (timestamp) => {
    const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
    lastFrame = timestamp;
    if (state === "playing") {
      updatePhysics(dt);
      updateParticles(dt);
    } else if (state === "tutorial") {
      tutorialTime += dt;
    } else if (state === "menu") {
      totalTime += dt;
      updateParticles(dt);
    }
    render(timestamp / 1000);
    requestAnimationFrame(frame);
  };

  const canvasPoint = (event) => {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * WIDTH / bounds.width,
      y: (event.clientY - bounds.top) * HEIGHT / bounds.height
    };
  };

  canvas.addEventListener("click", (event) => {
    const point = canvasPoint(event);
    for (let i = hitAreas.length - 1; i >= 0; i--) {
      const area = hitAreas[i];
      if (point.x >= area.x && point.x <= area.x + area.w && point.y >= area.y && point.y <= area.y + area.h) {
        area.action();
        return;
      }
    }
    if (state === "playing") {
      governors.forEach((governor, index) => {
        if (Math.abs(point.x - governor.x) < 103 && Math.abs(point.y - governor.y) < 34) selectedGovernor = index;
      });
    }
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (state === "tutorial") {
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
      if (key === "escape") state = "menu";
      return;
    }
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
    if (key === "p" && (state === "playing" || state === "paused")) {
      state = state === "paused" ? "playing" : "paused";
      return;
    }
    if (key === "r" && state !== "menu") {
      makeLevel(level);
      return;
    }
    if (state !== "playing") return;
    if (key === "a" || key === "arrowleft") adjustGovernor(-5);
    if (key === "d" || key === "arrowright") adjustGovernor(5);
    if (key === "w" || key === "arrowup") selectedGovernor = (selectedGovernor + 1) % governors.length;
    if (key === "s" || key === "arrowdown") selectedGovernor = (selectedGovernor + governors.length - 1) % governors.length;
    if (key === " ") toggleGovernor(selectedGovernor);
  });

  const fitCanvas = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(bounds.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(bounds.width * (HEIGHT / WIDTH) * pixelRatio));
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  };

  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(fitCanvas);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", fitCanvas);
  }
  fitCanvas();
  requestAnimationFrame(frame);
})();

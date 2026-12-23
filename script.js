"use strict";

// Geometry and renderer for the copper sculpture in the hero.
function createSculpture() {
  const stepCount = 288;
  const fiberCount = 23;
  const vertexCount = stepCount * fiberCount;
  const coordinates = new Float32Array(vertexCount * 3);
  const screenX = new Float32Array(vertexCount);
  const screenY = new Float32Array(vertexCount);
  const depth = new Uint8Array(vertexCount);
  const sparkles = [];
  const fullTurn = Math.PI * 2;
  const tones = ["#b35a3a44", "#e67d5475", "#ffc196a5", "#ffcfabe6"];
  const pointTones = ["#a44f385b", "#e98a67a0", "#ffc59bd8", "#ffe5c7"];

  for (let fiber = 0; fiber < fiberCount; fiber++) {
    for (let step = 0; step < stepCount; step++) {
      const angle = step / stepCount * fullTurn;
      const a = 2 * angle;
      const b = 3 * angle;
      const tube = fiber / fiberCount * fullTurn + angle * 2;
      const taper = .115 + .052 * Math.cos(b - .5) + .025 * Math.sin(6 * angle);
      const radius = 1.05 + .43 * Math.cos(b) + taper * Math.cos(tube);
      const offset = (fiber * stepCount + step) * 3;
      coordinates[offset] = radius * Math.cos(a);
      coordinates[offset + 1] = radius * Math.sin(a);
      coordinates[offset + 2] = .54 * Math.sin(b) + taper * Math.sin(tube);
    }
  }

  let seed = 794;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 165; i++) {
    const angle = random() * fullTurn;
    const distance = .78 + random() * 1.2;
    sparkles.push([Math.cos(angle) * distance, Math.sin(angle) * distance, random(), random()]);
  }

  function draw(context, width, height, time, pointerX = 0, pointerY = 0, scroll = 0) {
    const centerX = width * .505;
    const centerY = height * .51;
    const scale = Math.min(width * .285, height * .295);
    const yaw = -.39 + .27 * Math.sin(time * .42) + pointerX * .40 + scroll * .44;
    const pitch = .53 + .19 * Math.sin(time * .32 + .6) + pointerY * .31 - scroll * .17;
    const roll = -.18 + time * .075 + scroll * .36;
    const cosineYaw = Math.cos(yaw);
    const sineYaw = Math.sin(yaw);
    const cosinePitch = Math.cos(pitch);
    const sinePitch = Math.sin(pitch);
    const cosineRoll = Math.cos(roll);
    const sineRoll = Math.sin(roll);

    context.clearRect(0, 0, width, height);
    const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, scale * 1.65);
    glow.addColorStop(0, "#d5784650");
    glow.addColorStop(.38, "#bf603720");
    glow.addColorStop(1, "#a6503000");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#f2a27963";
    context.beginPath();
    for (const [x, y, size, phase] of sparkles) {
      const twinkle = .25 + Math.pow(.5 + .5 * Math.sin(time * 1.15 + phase * 14), 2);
      const dotSize = (.45 + size * 1.15) * twinkle;
      context.rect(centerX + (x + pointerX * phase * .11) * scale, centerY + (y + pointerY * phase * .11) * scale, dotSize, dotSize);
    }
    context.fill();

    for (let vertex = 0; vertex < vertexCount; vertex++) {
      const offset = vertex * 3;
      const x = coordinates[offset], y = coordinates[offset + 1], z = coordinates[offset + 2];
      const firstX = x * cosineYaw + z * sineYaw;
      const firstZ = -x * sineYaw + z * cosineYaw;
      const nextY = y * cosinePitch - firstZ * sinePitch;
      const nextZ = y * sinePitch + firstZ * cosinePitch;
      const perspective = 4.15 / (4.15 - nextZ);
      screenX[vertex] = centerX + (firstX * cosineRoll - nextY * sineRoll) * scale * perspective;
      screenY[vertex] = centerY + (firstX * sineRoll + nextY * cosineRoll) * scale * perspective;
      depth[vertex] = Math.max(0, Math.min(3, Math.floor(1.78 + nextZ * 1.37)));
    }

    for (let layer = 0; layer < tones.length; layer++) {
      context.beginPath();
      for (let fiber = 0; fiber < fiberCount; fiber++) {
        const start = fiber * stepCount;
        let previousWasDrawn = false;
        for (let step = 0; step < stepCount; step++) {
          const current = start + step;
          if (depth[current] === layer) {
            const next = start + (step + 1) % stepCount;
            if (!previousWasDrawn) context.moveTo(screenX[current], screenY[current]);
            context.lineTo(screenX[next], screenY[next]);
            previousWasDrawn = true;
          } else {
            previousWasDrawn = false;
          }
        }
      }
      if (layer >= 2) {
        context.strokeStyle = layer === 3 ? "#ff945841" : "#dd6e4224";
        context.lineWidth = 2.6;
        context.stroke();
      }
      context.strokeStyle = tones[layer];
      context.lineWidth = (layer === 3 ? .86 : .64) * Math.max(.76, Math.min(width / 780, 1.35));
      context.stroke();

      context.beginPath();
      for (let vertex = layer; vertex < vertexCount; vertex += 13) {
        if (depth[vertex] === layer) {
          const size = .62 + layer * .25;
          context.rect(screenX[vertex], screenY[vertex], size, size);
        }
      }
      context.fillStyle = pointTones[layer];
      context.fill();
    }

    for (let pulse = 0; pulse < 16; pulse++) {
      const fiber = (pulse * 7) % fiberCount;
      const step = Math.floor(time * 27 + pulse * 19.3) % stepCount;
      const vertex = fiber * stepCount + step;
      const x = screenX[vertex], y = screenY[vertex];
      if (depth[vertex] < 2) continue;
      context.beginPath();
      context.arc(x, y, 3.1, 0, fullTurn);
      context.fillStyle = "#ffa76c46";
      context.fill();
      context.beginPath();
      context.arc(x, y, 1.15, 0, fullTurn);
      context.fillStyle = "#ffe7c7";
      context.fill();
    }
  }

  return { draw };
}

function mountPortfolio() {
  const page = document.documentElement;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const masthead = document.querySelector(".masthead");
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  const navItems = [...nav.querySelectorAll("a")];
  const navigation = navItems.map(link => ({ link, section: document.querySelector(link.hash) }));

  function setMenu(open) {
    masthead.toggleAttribute("data-menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
  }

  masthead.setAttribute("data-menu-ready", "");
  menu.hidden = false;
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
  });
  masthead.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });

  const copy = document.querySelector("#copy-email");
  const email = document.querySelector("#email");
  const copyStatus = document.querySelector("#copy-status");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copyStatus.textContent = "Email copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "Email selected. Use your device’s copy command.";
    }
  });

  const motionButton = document.querySelector(".motion-toggle");
  const motionLabel = document.querySelector(".motion-label");
  const motionIcon = document.querySelector(".motion-icon");
  const hero = document.querySelector(".hero");
  const figure = document.querySelector(".hero-figure");
  const stage = figure.querySelector(".scene");
  const context = stage.getContext("2d", { alpha: true });
  const sculpture = context ? createSculpture() : null;
  let paused = false;
  let heroInView = true;
  let animationFrame = 0;
  let lastFrame = 0;
  let time = 0;
  let width = 0;
  let height = 0;
  let heroScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;

  function canAnimate() {
    return sculpture && heroInView && !motionPreference.matches && !paused && !document.hidden;
  }

  function animate(now) {
    animationFrame = 0;
    if (!canAnimate()) {
      lastFrame = 0;
      return;
    }
    const elapsed = now - lastFrame;
    if (elapsed >= 1000 / 43) {
      time += lastFrame ? Math.min(elapsed, 50) / 1000 : 0;
      lastFrame = now;
      pointerX += (targetX - pointerX) * .13;
      pointerY += (targetY - pointerY) * .13;
      sculpture.draw(context, width, height, time, pointerX, pointerY, heroScroll);
    }
    animationFrame = window.requestAnimationFrame(animate);
  }

  function updateAnimationState() {
    motionButton.hidden = !sculpture || motionPreference.matches;
    page.toggleAttribute("data-paused", paused || motionPreference.matches);
    motionLabel.textContent = paused ? "Resume motion" : "Pause motion";
    motionIcon.textContent = paused ? "▶" : "Ⅱ";
    motionButton.setAttribute("aria-pressed", String(paused));

    if (sculpture && motionPreference.matches) {
      figure.classList.remove("scene-ready");
    } else if (sculpture && width && height) {
      figure.classList.add("scene-ready");
    }
    if (canAnimate() && width && height && !animationFrame) {
      animationFrame = window.requestAnimationFrame(animate);
    } else if (!canAnimate() && animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrame = 0;
    }
  }

  function resizeSculpture() {
    if (!sculpture) return;
    const bounds = figure.getBoundingClientRect();
    const nextWidth = Math.round(bounds.width);
    const nextHeight = Math.round(bounds.height);
    if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;
    width = nextWidth;
    height = nextHeight;
    const pixelRatio = Math.min(1.65, window.devicePixelRatio || 1);
    stage.width = Math.round(width * pixelRatio);
    stage.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    sculpture.draw(context, width, height, time, pointerX, pointerY, heroScroll);
    updateAnimationState();
  }

  if (sculpture) {
    resizeSculpture();
    if (window.matchMedia("(hover: hover)").matches) {
      hero.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;
        targetX = event.clientX / window.innerWidth * 2 - 1;
        targetY = event.clientY / window.innerHeight * 2 - 1;
      }, { passive: true });
      hero.addEventListener("pointerleave", () => { targetX = 0; targetY = 0; });
    }
    motionButton.addEventListener("click", () => {
      paused = !paused;
      updateAnimationState();
    });
  }

  if ("IntersectionObserver" in window) {
    if (sculpture) {
      const visibility = new IntersectionObserver(entries => {
        heroInView = entries[0].isIntersecting;
        updateAnimationState();
      });
      visibility.observe(hero);
    }
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!motionPreference.matches && !paused) entry.target.classList.add("entered");
        reveal.unobserve(entry.target);
      }
    }, { threshold: .14 });
    for (const element of document.querySelectorAll("[data-reveal]")) reveal.observe(element);
  }

  const work = document.querySelector(".work");
  const projects = [...work.querySelectorAll(".project")];
  const galleryMedia = work.querySelector(".work-stage-media");
  const galleryTitle = work.querySelector(".work-stage-title");
  const galleryCount = work.querySelector(".work-stage-count");
  const galleryQuery = window.matchMedia("(min-width: 900px) and (min-height: 600px)");
  let galleryImages = [];
  let activeProject = -1;

  // The artwork remains inside each article in the mobile and no-script layouts.
  function showProject(index) {
    if (index === activeProject) return;
    if (activeProject >= 0) {
      galleryImages[activeProject].removeAttribute("data-active");
      projects[activeProject].removeAttribute("data-active");
    }
    activeProject = index;
    galleryImages[index].setAttribute("data-active", "");
    projects[index].setAttribute("data-active", "");
    galleryTitle.textContent = projects[index].querySelector("h3").textContent;
    galleryCount.textContent = (index + 1) + " / " + projects.length;
  }

  function prepareGallery() {
    if (!galleryQuery.matches || !projects.length) return;
    if (!galleryImages.length) {
      galleryImages = projects.map(project => {
        const image = project.querySelector(".project-image").cloneNode(false);
        image.className = "work-stage-image";
        image.removeAttribute("loading");
        galleryMedia.append(image);
        return image;
      });
      showProject(0);
    }
    work.setAttribute("data-gallery", "");
  }

  const progress = document.querySelector(".reading-progress");
  let scrollFrame = 0;
  let activeNav = null;

  function updateScroll() {
    scrollFrame = 0;
    const maximum = page.scrollHeight - window.innerHeight;
    const fraction = maximum > 0 ? Math.min(1, Math.max(0, window.scrollY / maximum)) : 0;
    progress.style.transform = "scaleX(" + fraction + ")";
    const heroBounds = hero.getBoundingClientRect();
    heroScroll = Math.min(1, Math.max(0, -heroBounds.top / heroBounds.height));

    const navigationLine = Math.min(210, window.innerHeight * .3);
    let sectionLink = null;
    for (const { link, section } of navigation) {
      if (section.getBoundingClientRect().top <= navigationLine) sectionLink = link;
    }
    if (sectionLink !== activeNav) {
      if (activeNav) activeNav.removeAttribute("aria-current");
      if (sectionLink) sectionLink.setAttribute("aria-current", "location");
      activeNav = sectionLink;
    }

    if (galleryQuery.matches && galleryImages.length) {
      const readingLine = window.innerHeight * .55;
      let index = 0;
      projects.forEach((project, position) => {
        if (project.getBoundingClientRect().top <= readingLine) index = position;
      });
      showProject(index);
    }
  }

  function scheduleScroll() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScroll);
  }

  function updateLayout() {
    if (window.innerWidth > 720) setMenu(false);
    resizeSculpture();
    prepareGallery();
    scheduleScroll();
  }

  prepareGallery();
  updateAnimationState();
  updateScroll();
  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", updateLayout);
  document.addEventListener("visibilitychange", updateAnimationState);
  motionPreference.addEventListener("change", updateAnimationState);
  for (const details of work.querySelectorAll("details")) details.addEventListener("toggle", scheduleScroll);
}

if (typeof document !== "undefined") mountPortfolio();

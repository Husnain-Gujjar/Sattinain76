(() => {
  "use strict";

  // Change this value only if you choose a new private code.
  const SECRET_CODE = "Sattinain76";

  const $ = (id) => document.getElementById(id);
  const scenes = ["lockScreen", "portalSceneScreen", "mehruScreen", "hiddenScreen", "finalScreen"].map($);
  const form = $("unlockForm");
  const passwordInput = $("passwordInput");
  const feedback = $("feedback");
  const togglePassword = $("togglePassword");
  let activeScene = scenes[0];
  let transitioning = false;

  function showScene(nextScene) {
    if (!nextScene || nextScene === activeScene || transitioning) return;
    transitioning = true;
    nextScene.hidden = false;
    requestAnimationFrame(() => {
      activeScene.classList.remove("active");
      nextScene.classList.add("active");
      const previous = activeScene;
      activeScene = nextScene;
      window.setTimeout(() => {
        previous.hidden = true;
        transitioning = false;
      }, 680);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const entered = passwordInput.value.trim();
    if (entered === SECRET_CODE) {
      feedback.textContent = "";
      showScene($("portalSceneScreen"));
    } else {
      feedback.textContent = "That isn't the secret code. Try again, gently. ♡";
      passwordInput.select();
    }
  });

  togglePassword.addEventListener("click", () => {
    const showing = passwordInput.type === "text";
    passwordInput.type = showing ? "password" : "text";
    togglePassword.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    togglePassword.textContent = showing ? "◉" : "◎";
  });

  $("continueButton").addEventListener("click", () => showScene($("mehruScreen")));
  $("mehruContinueButton").addEventListener("click", () => showScene($("hiddenScreen")));
  $("hiddenContinueButton").addEventListener("click", () => showScene($("finalScreen")));
  $("restartButton").addEventListener("click", () => {
    passwordInput.value = "";
    feedback.textContent = "";
    showScene($("lockScreen"));
  });

  // Lightweight animated starfield; gracefully skips if canvas is unavailable.
  const canvas = $("starfield");
  const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  if (ctx) {
    let width = 0, height = 0, stars = [], frame = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(115, Math.floor(width * height / 8500));
      stars = Array.from({length: count}, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + .25,
        a: Math.random() * .65 + .2,
        speed: Math.random() * .012 + .003,
        phase: Math.random() * Math.PI * 2
      }));
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const pulse = reducedMotion ? 0 : Math.sin(frame * star.speed + star.phase) * .22;
        ctx.globalAlpha = Math.max(.12, Math.min(1, star.a + pulse));
        ctx.fillStyle = "#ffd9ff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        frame++;
        requestAnimationFrame(draw);
      }
    }
    window.addEventListener("resize", resize, {passive:true});
    resize();
  }
})();

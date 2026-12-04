(() => {
  "use strict";

  const shell = document.getElementById("brand-shell");
  const canvas = document.getElementById("unity-canvas");
  const cover = document.getElementById("loading-cover");
  const label = document.getElementById("loading-label");
  const progress = document.getElementById("unity-progress-bar-empty");
  const progressFill = document.getElementById("unity-progress-bar-full");
  const fullscreenButton = document.getElementById("page-fullscreen");
  const retryButton = document.getElementById("retry-load");
  const buildUrl = "Build";
  const config = {
    dataUrl: buildUrl + "/download_ram_2.data.unityweb?v=39e6614337fe5170",
    frameworkUrl: buildUrl + "/download_ram_2.framework.js.unityweb?v=7c253fcfe203b7c9",
    codeUrl: buildUrl + "/download_ram_2.wasm.unityweb?v=85b88378410d7f54",
    streamingAssetsUrl: "StreamingAssets",
    companyName: "Luis0413",
    productName: "Download RAM Idle 2",
    productVersion: "1.0",
    // Content hashes change with every payload update, so cached versions can
    // be reused directly without downloading the same game again.
    cacheControl: (url) => /\?v=[a-f0-9]{16}$/.test(url) ? "immutable" : "no-store",
  };

  // Keep Unity's original identity so existing browser saves stay in scope.
  if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
    config.devicePixelRatio = 1;
  }

  function showLoadError(error) {
    cover.hidden = false;
    label.textContent = "游戏加载失败，请刷新页面重试。";
    retryButton.hidden = false;
    progress.hidden = true;
    console.error("Unity 加载失败：", error);
  }

  retryButton.addEventListener("click", () => window.location.reload());

  // Fullscreen the whole page shell to retain attribution around the game.
  const requestFullscreen = shell.requestFullscreen || shell.webkitRequestFullscreen;
  const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
  if (requestFullscreen && exitFullscreen) {
    fullscreenButton.hidden = false;
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          await exitFullscreen.call(document);
        } else {
          await requestFullscreen.call(shell);
        }
      } catch (error) {
        fullscreenButton.textContent = "全屏不可用";
        console.warn("浏览器未进入全屏：", error);
      }
    });
    const syncFullscreenButton = () => {
      const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fullscreenButton.textContent = isFullscreen ? "退出全屏" : "全屏";
      fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
    };
    document.addEventListener("fullscreenchange", syncFullscreenButton);
    document.addEventListener("webkitfullscreenchange", syncFullscreenButton);
    syncFullscreenButton();
  }

  const loader = document.createElement("script");
  loader.src = buildUrl + "/download_ram_2.loader.js";
  loader.onerror = showLoadError;
  loader.onload = () => {
    createUnityInstance(canvas, config, (value) => {
      const percent = Math.round(value * 100);
      progressFill.style.width = percent + "%";
      progress.setAttribute("aria-valuenow", String(percent));
    }).then(() => {
      cover.hidden = true;
      canvas.focus({ preventScroll: true });
    }).catch(showLoadError);
  };
  document.body.appendChild(loader);
})();

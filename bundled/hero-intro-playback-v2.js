// Keep a decoded still behind the moving picture, including on autoplay-restricted devices.
export function playHeroIntro(canvas, source, poster, onTextReady, onComplete) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onTextReady();
    onComplete(false);
    return;
  }
  const context = canvas.getContext('2d');
  if (!context) {
    onTextReady();
    onComplete(false);
    return;
  }
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  video.preload = 'auto';
  canvas.introMedia = video;
  let disposed = false;
  let settled = false;
  let frame = null;
  let lastPaint = -1;
  let lastProgress = performance.now();
  let textShown = false;
  const reveal = () => {
    if (textShown) return;
    textShown = true;
    onTextReady();
  };
  function finish(played) {
    if (disposed || settled) return;
    settled = true;
    video.pause();
    reveal();
    onComplete(played);
    if (played) {
      const still = new Image();
      still.src = poster;
      still.decode().then(() => {
        if (disposed) return;
        canvas.width = still.naturalWidth;
        canvas.height = still.naturalHeight;
        context.drawImage(still, 0, 0);
      }).catch(() => {});
    }
  }
  function paint() {
    frame = null;
    if (disposed || settled) return;
    if (video.readyState >= 2 && video.videoWidth && video.currentTime !== lastPaint) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      context.drawImage(video, 0, 0);
      lastPaint = video.currentTime;
      lastProgress = performance.now();
    }
    if (video.currentTime > 1) reveal();
    if (!video.paused && !video.ended) frame = video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
  }
  function playing() { if (frame === null) paint(); }
  const ended = () => finish(true);
  const failed = () => finish(false);
  const progress = () => { lastProgress = performance.now(); };
  video.addEventListener('playing', playing);
  video.addEventListener('progress', progress);
  video.addEventListener('ended', ended);
  video.addEventListener('error', failed);
  const copyTimer = setTimeout(reveal, 1800);
  const watchdog = setInterval(() => {
    if (document.hidden) progress();
    else if (!settled && performance.now() - lastProgress > 12000) failed();
  }, 1000);
  video.src = source;
  video.play().catch(failed);
  return () => {
    disposed = true;
    clearTimeout(copyTimer);
    clearInterval(watchdog);
    if (frame !== null) {
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
      else cancelAnimationFrame(frame);
    }
    video.removeEventListener('playing', playing);
    video.removeEventListener('progress', progress);
    video.removeEventListener('ended', ended);
    video.removeEventListener('error', failed);
    video.pause();
    video.removeAttribute('src');
    video.load();
    delete canvas.introMedia;
  };
}


/*
 * Page behaviour: press feedback and media playback.
 * Motion rules: acknowledge on pointer-down, nothing runs at idle, and
 * prefers-reduced-motion means no video starts by itself.
 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Press feedback ---------- */
  // A class set at pointer-down (same frame) drives the CSS; the face moves,
  // the hit area does not.
  function clearPress() {
    document.querySelectorAll(".k-press.is-pressed").forEach(function (el) { el.classList.remove("is-pressed"); });
  }
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest(".k-press");
    if (el) el.classList.add("is-pressed");
  });
  ["pointerup", "pointercancel", "dragstart"].forEach(function (t) { document.addEventListener(t, clearPress); });
  window.addEventListener("blur", clearPress);

  /* ---------- The grid ---------- */
  // Prose blocks whose height the text does not set (code, display math,
  // images) are padded to whole rows, so the blocks after them stay on the
  // desk's 24px rows.
  var ROW = 24;

  function snapToGrid() {
    var blocks = document.querySelectorAll(".k-prose > *");
    blocks.forEach(function (el) { el.style.minHeight = ""; });
    // Read everything, then write, so the page lays out once.
    var heights = Array.prototype.map.call(blocks, function (el) { return el.getBoundingClientRect().height; });
    blocks.forEach(function (el, i) {
      var h = Math.ceil(heights[i] / ROW - 0.02) * ROW;
      if (h !== heights[i]) el.style.minHeight = h + "px";
    });
  }

  var snapQueued = false;
  function queueSnap() {
    if (snapQueued) return;
    snapQueued = true;
    requestAnimationFrame(function () { snapQueued = false; snapToGrid(); });
  }
  snapToGrid();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapToGrid);
  window.addEventListener("load", snapToGrid);
  window.addEventListener("resize", queueSnap);
  window.addEventListener("k:typeset", snapToGrid);

  /* ---------- Media placeholders ---------- */
  // Mark each media frame once its image or video has a frame to show, so
  // the dithered placeholder behind it can be dropped.
  document.querySelectorAll(".k-media > img, .k-media > video").forEach(function (el) {
    var media = el.parentElement, video = el.tagName === "VIDEO";
    function done() { media.classList.add("is-loaded"); }
    if (video ? el.readyState >= 2 : el.complete && el.naturalWidth > 0) done();
    else el.addEventListener(video ? "loadeddata" : "load", done, { once: true });
  });

  /* ---------- Highlight videos: play only while on screen ---------- */
  var autoVideos = Array.prototype.slice.call(document.querySelectorAll("video[data-autoplay]"));

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduce.matches) {
          v.play().catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25 });
    autoVideos.forEach(function (v) { io.observe(v); });
  }

  function onMotionPref() {
    if (reduce.matches) autoVideos.forEach(function (v) { v.pause(); });
  }
  if (reduce.addEventListener) reduce.addEventListener("change", onMotionPref);

  /* ---------- Publication thumbnails: hover or focus plays the result ---------- */
  document.querySelectorAll(".k-hover-video").forEach(function (cell) {
    var video = cell.querySelector("video");
    if (!video) return;
    var row = cell.closest(".k-pub") || cell;

    function start() {
      if (!video.src) video.src = video.getAttribute("data-src");
      cell.classList.add("is-playing");
      video.play().catch(function () {});
    }
    function stop() {
      cell.classList.remove("is-playing");
      video.pause();
    }
    row.addEventListener("mouseenter", start);
    row.addEventListener("mouseleave", stop);
    row.addEventListener("focusin", start);
    row.addEventListener("focusout", function (e) { if (!row.contains(e.relatedTarget)) stop(); });
  });
})();

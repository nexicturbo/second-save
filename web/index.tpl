<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:">
<title>Second Save · Midnight Mail</title>
<style>/*STYLE*/</style>
<main>
<header><div class="brand"><svg viewBox="0 0 36 32" width="34" height="30" aria-hidden="true"><path fill="#ec6136" d="M0 4h28v19H0z"/><path d="M1 6l13 10L27 6" stroke="#fff4cf" fill="none" stroke-width="2.5"/><circle cx="8" cy="26" r="4"/><circle cx="22" cy="26" r="4"/></svg> Second Save</div>
<div class="small">OFFLINE LAB <span> / </span> 01</div></header>
<div class="heading"><div><h1>Midnight Mail</h1><p>Can both trains still deliver after a reload?</p></div>
<label for="build">Game version<select id="build"></select></label></div>
<section class="panel" aria-label="Save and reload comparison">
<div class="bars"><div id="verdict"></div><p id="summary"></p><div id="count"></div></div>
<div class="journey" id="tracks"></div>
<div class="timeline">
<div id="tape" aria-label="Select an input to inspect"></div>
<div class="toolbar">
<button id="play">Replay</button><button id="back" aria-label="Previous input">←</button><button id="next" aria-label="Next input">→</button>
<output id="step"></output>
<button id="repair">Try repair ↗</button>
</div>
</div></section>
<p id="change" role="status"></p>
<div class="lower">
<article>
<div class="small">FIELD NOTE <span>/</span> <span id="tag"></span></div>
<h2 id="title"></h2>
<p id="diagnosis"></p><p id="advice"></p>
</article>
<aside>
<div class="small">KNOLO <span>/</span> RECORDED QUERY</div>
<h3 id="topic"></h3>
<p>Each receipt covers a lookup. The local checker computes the verdict.</p>
<details><summary>Inspect receipt and test</summary>
<pre id="receipt"></pre>
</details>
</aside></div>
<footer>Apache-2.0 · Runs on this device <span>Second Save / 1.0</span></footer>
</main>
<script>/*ENGINE*/</script>
</html>

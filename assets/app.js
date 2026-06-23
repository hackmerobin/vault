(async () => {
  const $ = (id) => document.getElementById(id);
  const btn = $("btn"), status = $("status"), lock = $("lock"), hint = $("hint");

  // Hints unlock as the player fails: after 3, 6 and 9 wrong tries.
  const HINTS = [
    [3, "Robin's diary: \"The password isn't in the JavaScript. The page downloads something else too. Good luck finding it 😏\" (DevTools → Network)"],
    [6, "Robin's diary: \"core.bin is WebAssembly. Compiled = unreadable. Unless someone uses a decompiler like wasm2wat / wasm-decompile...\""],
    [9, "Robin's diary: \"I XOR'd my password with a single secret byte. Look for == 66 in the code. 66 = 0x42. XOR is its own undo button.\""],
  ];
  let fails = 0;

  console.log(
    "%c[vault] core.bin loaded. Password check runs in WebAssembly (one-byte key mode).",
    "color:#d29922"
  );

  const bytes = await (await fetch("assets/core.bin")).arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const core = instance.exports;

  btn.disabled = false;
  btn.textContent = "Unlock";

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const pw = new TextEncoder().encode($("pw").value).slice(0, 64);
    const mem = new Uint8Array(core.memory.buffer);
    mem.set(pw, core.buf());

    const n = core.unlock(pw.length);
    lock.classList.remove("open", "shake");
    void lock.offsetWidth;                       // restart animation

    if (n > 0) {
      const flag = new TextDecoder().decode(mem.slice(core.out(), core.out() + n));
      lock.classList.add("open");
      status.className = "status ok";
      status.textContent = "Vault open: " + flag;
      hint.hidden = true;
    } else {
      lock.classList.add("shake");
      status.className = "status bad";
      status.textContent = "ACCESS DENIED";
      fails++;
      const unlocked = HINTS.filter(([after]) => fails >= after);
      if (unlocked.length) {
        hint.textContent = "💡 " + unlocked[unlocked.length - 1][1];
        hint.hidden = false;
      }
    }
  });
})();

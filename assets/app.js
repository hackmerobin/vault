(async () => {
  const $ = (id) => document.getElementById(id);
  const btn = $("btn"), status = $("status"), lock = $("lock");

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
    } else {
      lock.classList.add("shake");
      status.className = "status bad";
      status.textContent = "ACCESS DENIED";
    }
  });
})();

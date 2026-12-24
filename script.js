// Unga details inga maathunga (oru thadava mattum)
const CONFIG = { whatsapp: "917449139953", instagram: "your_instagram_id" };

const $ = s => document.querySelector(s);

// Background: bokeh lights + floating photo frames
for (let n = 0; n < 18; n++) {
  const el = document.createElement(n < 14 ? "i" : "b");
  const size = 30 + Math.random() * 130;
  if (n < 14) el.style.width = el.style.height = size + "px";
  el.style.left = Math.random() * 95 + "%";
  el.style.top = "100%";
  el.style.animationDuration = 16 + Math.random() * 20 + "s";
  el.style.animationDelay = -Math.random() * 30 + "s";
  $(".bg").append(el);
}

document.querySelectorAll("[data-wa]").forEach(a => {
  a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hi, I want to enquire about wedding photography")}`;
  a.target = "_blank";
});
document.querySelectorAll("[data-ig]").forEach(a => {
  a.href = `https://instagram.com/${CONFIG.instagram}`;
  a.target = "_blank";
});

// Browser storage (IndexedDB) for photos
const db = new Promise((ok, no) => {
  const r = indexedDB.open("dmblock", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("data");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const load = async () => {
  const d = await db;
  return new Promise((ok, no) => {
    const r = d.transaction("data").objectStore("data").get("photos");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
};
const save = async list => {
  const d = await db;
  return new Promise((ok, no) => {
    const t = d.transaction("data", "readwrite");
    t.objectStore("data").put(list, "photos");
    t.oncomplete = ok;
    t.onabort = () => no(t.error);
  });
};

let photos = window.PHOTOS || [];
const admin = !!$("#files");

function render() {
  const grid = $("#grid");
  grid.replaceChildren();
  if (!photos.length) grid.textContent = admin ? "No photos yet. Choose photos to add." : "Photos coming soon.";
  photos.forEach((p, i) => {
    const f = document.createElement("figure");
    f.className = "glass";
    const img = new Image();
    img.src = p.src;
    img.alt = p.caption || "Wedding photo";
    f.append(img);
    if (p.caption) f.append(p.caption);
    if (admin) {
      const del = document.createElement("button");
      del.className = "btn";
      del.textContent = "Remove";
      del.onclick = async () => { photos.splice(i, 1); await save(photos); render(); };
      f.append(del);
    } else {
      img.onclick = () => { $("#viewer img").src = p.src; $("#viewer").showModal(); };
    }
    grid.append(f);
  });
}

// Resize so the site stays fast
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = bmp.width * k;
  c.height = bmp.height * k;
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

if (admin) {
  $("#files").onchange = async e => {
    const status = $("#status");
    status.textContent = "Adding photos...";
    try {
      for (const file of e.target.files)
        photos.unshift({ src: await shrink(file), caption: $("#caption").value.trim() });
      await save(photos);
      status.textContent = "Photos added.";
    } catch {
      status.textContent = "Could not add a photo. Use JPG or PNG, and check free storage.";
    }
    e.target.value = "";
    render();
  };
  $("#publish").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`window.PHOTOS = ${JSON.stringify(photos)};`], { type: "text/javascript" }));
    a.download = "photos.js";
    a.click();
  };
} else {
  $("#viewer").onclick = () => $("#viewer").close();
}

load().then(saved => { if (saved) photos = saved; }).catch(() => {}).finally(render);

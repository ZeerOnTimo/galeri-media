// ---------- Elemen halaman ----------
const pilihFolder = document.getElementById("pilihFolder");
const grid = document.getElementById("grid");
const lightbox = document.getElementById("lightbox");
const lightboxGambar = document.getElementById("lightboxGambar");
const daftarLagu = document.getElementById("daftarLagu");
const pemutar = document.getElementById("pemutar");
const gridVideo = document.getElementById("gridVideo");
const videoLayer = document.getElementById("videoLayer");
const pemutarVideo = document.getElementById("pemutarVideo");

// ---------- Tampilkan gambar di grid ----------
function tampilkanGambar(files, tambah = false) {
  // Kosongkan grid hanya jika bukan mode "tambah"
  if (!tambah) {
    grid.innerHTML = "";
  }

  const gambar = files.filter((file) => file.type.startsWith("image/"));
  console.log("Ditemukan " + gambar.length + " gambar");

  gambar.forEach((file) => {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;
    grid.appendChild(img);
  });
}

// Pilih folder lewat tombol
pilihFolder.addEventListener("change", () => {
  tampilkanGambar(Array.from(pilihFolder.files));
  tampilkanLagu(Array.from(pilihFolder.files));
  tampilkanVideo(Array.from(pilihFolder.files));
});

// ---------- Drag and drop ----------
function ambilFile(entri) {
  return new Promise((resolve) => entri.file(resolve));
}

function bacaSatuBatch(pembaca) {
  return new Promise((resolve) => pembaca.readEntries(resolve));
}

// Kumpulkan semua file dari sebuah file atau folder (termasuk subfolder)
async function kumpulkanFile(entri) {
  if (entri.isFile) {
    return [await ambilFile(entri)];
  }

  const hasil = [];
  const pembaca = entri.createReader();

  // readEntries hanya memberi sebagian isi, jadi ulangi sampai habis
  let batch = await bacaSatuBatch(pembaca);
  while (batch.length > 0) {
    for (const anak of batch) {
      hasil.push(...(await kumpulkanFile(anak)));
    }
    batch = await bacaSatuBatch(pembaca);
  }
  return hasil;
}

// Wajib: cegah browser membuka file yang di-drop
document.addEventListener("dragover", (e) => {
  e.preventDefault();
  document.body.classList.add("sedang-drag");
});

document.addEventListener("dragleave", (e) => {
  if (e.relatedTarget === null) {
    document.body.classList.remove("sedang-drag");
  }
});

document.addEventListener("drop", async (e) => {
  e.preventDefault();
  document.body.classList.remove("sedang-drag");

  // Ambil entri dulu sebelum ada "await" (kalau tidak, datanya hilang)
  const entries = Array.from(e.dataTransfer.items)
    .map((item) => item.webkitGetAsEntry())
    .filter(Boolean);

  const semuaFile = [];
  for (const entri of entries) {
    semuaFile.push(...(await kumpulkanFile(entri)));
  }
  tampilkanGambar(semuaFile, true);
  tampilkanLagu(semuaFile, true);
  tampilkanVideo(semuaFile, true);
});

// ---------- Lightbox ----------
grid.addEventListener("click", (e) => {
  if (e.target.tagName === "IMG") {
    lightboxGambar.src = e.target.src;
    lightboxGambar.alt = e.target.alt;
    lightbox.classList.remove("tersembunyi");
  }
});

lightbox.addEventListener("click", () => {
  lightbox.classList.add("tersembunyi");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    lightbox.classList.add("tersembunyi");
  }
});

// ---------- Audio ----------
let lagu = [];        // daftar file audio
let laguAktif = -1;   // nomor lagu yang sedang diputar

function tampilkanLagu(files, tambah = false) {
  const baru = files.filter((file) => file.type.startsWith("audio/"));
  console.log("Ditemukan " + baru.length + " lagu");

  lagu = tambah ? lagu.concat(baru) : baru;
  laguAktif = -1;

  daftarLagu.innerHTML = "";
  lagu.forEach((file, i) => {
    const li = document.createElement("li");
    li.textContent = file.name;
    li.addEventListener("click", () => putarLagu(i));
    daftarLagu.appendChild(li);
  });
}

function putarLagu(i) {
  laguAktif = i;
  pemutar.src = URL.createObjectURL(lagu[i]);
  pemutar.play();

  // Tandai lagu yang sedang diputar
  Array.from(daftarLagu.children).forEach((li, n) => {
    li.classList.toggle("aktif", n === i);
  });
}

// Lagu berikutnya otomatis setelah lagu selesai
pemutar.addEventListener("ended", () => {
  if (laguAktif + 1 < lagu.length) {
    putarLagu(laguAktif + 1);
  }
});

// Tombol sebelumnya dan berikutnya
document.getElementById("tombolBerikutnya").addEventListener("click", () => {
  if (laguAktif + 1 < lagu.length) {
    putarLagu(laguAktif + 1);
  }
});

document.getElementById("tombolSebelumnya").addEventListener("click", () => {
  if (laguAktif > 0) {
    putarLagu(laguAktif - 1);
  }
});

// ---------- Video ----------
function tampilkanVideo(files, tambah = false) {
  const daftar = files.filter((file) => file.type.startsWith("video/"));
  console.log("Ditemukan " + daftar.length + " video");

  if (!tambah) {
    gridVideo.innerHTML = "";
  }

  daftar.forEach((file) => {
    const kartu = document.createElement("div");
    kartu.className = "kartuVideo";
    kartu.textContent = "▶ " + file.name;
    kartu.addEventListener("click", () => bukaVideo(file));
    gridVideo.appendChild(kartu);
  });
}

function bukaVideo(file) {
  pemutarVideo.src = URL.createObjectURL(file);
  videoLayer.classList.remove("tersembunyi");
  pemutarVideo.play();
}

function tutupVideo() {
  pemutarVideo.pause();
  videoLayer.classList.add("tersembunyi");
}

// Klik area gelap (bukan videonya) untuk menutup
videoLayer.addEventListener("click", (e) => {
  if (e.target === videoLayer) {
    tutupVideo();
  }
});

// Tombol Esc juga menutup video
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    tutupVideo();
  }
});

// ---------- Tab filter ----------
const tombolTab = document.querySelectorAll("#tab button");
const semuaBagian = document.querySelectorAll(".bagian");

tombolTab.forEach((tombol) => {
  tombol.addEventListener("click", () => {
    const jenis = tombol.dataset.jenis;

    // Tandai tab yang aktif
    tombolTab.forEach((t) => t.classList.toggle("aktif", t === tombol));

    // Tampilkan hanya bagian yang cocok (atau semuanya)
    semuaBagian.forEach((bagian) => {
      const cocok = jenis === "semua" || bagian.dataset.jenis === jenis;
      bagian.classList.toggle("tersembunyi", !cocok);
    });
  });
});

// ---------- Pencarian ----------
const kolomCari = document.getElementById("cari");

function terapkanPencarian() {
  const kata = kolomCari.value.trim().toLowerCase();

  // Kumpulkan semua item: gambar, lagu, dan kartu video
  const gambar = Array.from(grid.children).map((el) => [el, el.alt]);
  const lagu = Array.from(daftarLagu.children).map((el) => [el, el.textContent]);
  const video = Array.from(gridVideo.children).map((el) => [el, el.textContent]);

  [...gambar, ...lagu, ...video].forEach(([el, nama]) => {
    const cocok = nama.toLowerCase().includes(kata);
    el.classList.toggle("sembunyi", !cocok);
  });
}

kolomCari.addEventListener("input", terapkanPencarian);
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
const kolomCari = document.getElementById("cari");
const hanyaFavorit = document.getElementById("hanyaFavorit");
const pilihUrutan = document.getElementById("urutkan");

// ---------- Favorit (disimpan di IndexedDB) ----------
let db = null;
const favorit = new Set();  // kumpulan id file favorit

function bukaDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("galeriMedia", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("favorit", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function jalankan(mode, aksi) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("favorit", mode);
    const req = aksi(tx.objectStore("favorit"));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function muatFavorit() {
  db = await bukaDB();
  const semua = await jalankan("readonly", (s) => s.getAll());
  semua.forEach((f) => favorit.add(f.id));
}

muatFavorit().catch((err) => console.error("IndexedDB gagal:", err));

// Identitas file: nama + ukuran
function idFile(file) {
  return file.name + "|" + file.size;
}

async function ubahFavorit(id) {
  if (favorit.has(id)) {
    favorit.delete(id);
    if (db) await jalankan("readwrite", (s) => s.delete(id));
  } else {
    favorit.add(id);
    if (db) await jalankan("readwrite", (s) => s.put({ id }));
  }
}

// Buat tombol bintang untuk sebuah item
function buatTombolFavorit(id, item) {
  const tombol = document.createElement("button");
  tombol.className = "tombolFavorit";

  const perbarui = () => {
    const ya = favorit.has(id);
    tombol.textContent = ya ? "★" : "☆";
    item.classList.toggle("favorit", ya);
  };

  tombol.addEventListener("click", async (e) => {
    e.stopPropagation();  // supaya tidak ikut memutar lagu atau membuka video
    await ubahFavorit(id);
    perbarui();
    terapkanPencarian();
  });

  perbarui();
  return tombol;
}

// ---------- Pencarian dan filter favorit ----------
function terapkanPencarian() {
  urutkan();
  const kata = kolomCari.value.trim().toLowerCase();
  const saringFavorit = hanyaFavorit.checked;

  document.querySelectorAll("[data-nama]").forEach((el) => {
    const cocokNama = el.dataset.nama.toLowerCase().includes(kata);
    const cocokFavorit = !saringFavorit || favorit.has(el.dataset.id);
    el.classList.toggle("sembunyi", !(cocokNama && cocokFavorit));
  });
}

// ---------- Pengurutan ----------
const pembanding = {
  "nama-naik": (a, b) =>
    a.dataset.nama.localeCompare(b.dataset.nama, "id", { numeric: true }),
  "nama-turun": (a, b) =>
    b.dataset.nama.localeCompare(a.dataset.nama, "id", { numeric: true }),
  "ukuran-turun": (a, b) => b.dataset.ukuran - a.dataset.ukuran,
  "ukuran-naik": (a, b) => a.dataset.ukuran - b.dataset.ukuran,
  "baru": (a, b) => b.dataset.tanggal - a.dataset.tanggal,
  "lama": (a, b) => a.dataset.tanggal - b.dataset.tanggal,
};

function urutkan() {
  const banding = pembanding[pilihUrutan.value];

  [grid, daftarLagu, gridVideo].forEach((wadah) => {
    Array.from(wadah.children)
      .sort(banding)
      .forEach((el) => wadah.appendChild(el));
  });

  // Selaraskan daftar lagu dengan urutan yang baru
  const semuaLi = Array.from(daftarLagu.children);
  lagu = semuaLi.map((el) => el.berkas);
  laguAktif = semuaLi.findIndex((el) => el.classList.contains("aktif"));
}

pilihUrutan.addEventListener("change", urutkan);

kolomCari.addEventListener("input", terapkanPencarian);
hanyaFavorit.addEventListener("change", terapkanPencarian);

// ---------- Gambar ----------
function tampilkanGambar(files, tambah = false) {
  if (!tambah) {
    grid.innerHTML = "";
  }

  const gambar = files.filter((file) => file.type.startsWith("image/"));
  console.log("Ditemukan " + gambar.length + " gambar");

  gambar.forEach((file) => {
    const id = idFile(file);
    const kartu = document.createElement("div");
    kartu.className = "kartuGambar";
    kartu.dataset.id = id;
    kartu.dataset.nama = file.name;
    kartu.dataset.ukuran = file.size;
    kartu.dataset.tanggal = file.lastModified;

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;

    kartu.append(img, buatTombolFavorit(id, kartu));
    grid.appendChild(kartu);
  });

  terapkanPencarian();
}

// ---------- Audio ----------
let lagu = [];
let laguAktif = -1;

function tampilkanLagu(files, tambah = false) {
  const baru = files.filter((file) => file.type.startsWith("audio/"));
  console.log("Ditemukan " + baru.length + " lagu");

  lagu = tambah ? lagu.concat(baru) : baru;
  laguAktif = -1;

  daftarLagu.innerHTML = "";
  lagu.forEach((file, i) => {
    const id = idFile(file);
    const li = document.createElement("li");
    li.dataset.id = id;
    li.dataset.nama = file.name;
    li.berkas = file;  // simpan file di elemennya
    li.dataset.ukuran = file.size;
    li.dataset.tanggal = file.lastModified;
    

        const cover = document.createElement("img");
    cover.className = "coverLagu";
    cover.alt = "";

    const teks = document.createElement("span");
    teks.className = "teksLagu";
    teks.textContent = file.name;  // sementara pakai nama file

    li.append(cover, teks, buatTombolFavorit(id, li));
    muatMetadata(file, cover, teks);
    li.addEventListener("click", () =>
      putarLagu(Array.from(daftarLagu.children).indexOf(li))
    );
    daftarLagu.appendChild(li);
  });

  terapkanPencarian();
}

// Baca judul, artis, dan cover dari tag file audio
function muatMetadata(file, cover, teks) {
  if (!window.jsmediatags) return;  // library gagal dimuat, pakai nama file saja

  window.jsmediatags.read(file, {
    onSuccess: (hasil) => {
      const { title, artist, picture } = hasil.tags;

      if (title) {
        teks.textContent = artist ? artist + " - " + title : title;
      }

      if (picture) {
        const blob = new Blob([new Uint8Array(picture.data)], {
          type: picture.format,
        });
        cover.src = URL.createObjectURL(blob);
      }
    },
    onError: () => {},  // tidak ada tag: biarkan nama file
  });
}

function putarLagu(i) {
  laguAktif = i;
  pemutar.src = URL.createObjectURL(lagu[i]);
  pemutar.play();

  Array.from(daftarLagu.children).forEach((li, n) => {
    li.classList.toggle("aktif", n === i);
  });
}

pemutar.addEventListener("ended", () => {
  if (laguAktif + 1 < lagu.length) {
    putarLagu(laguAktif + 1);
  }
});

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
    const id = idFile(file);
    const kartu = document.createElement("div");
    kartu.className = "kartuVideo";
    kartu.dataset.id = id;
    kartu.dataset.nama = file.name;
    kartu.dataset.ukuran = file.size;
    kartu.dataset.tanggal = file.lastModified;

    const nama = document.createElement("span");
    nama.textContent = "▶ " + file.name;

    kartu.append(nama, buatTombolFavorit(id, kartu));
    kartu.addEventListener("click", () => bukaVideo(file));
    gridVideo.appendChild(kartu);
  });

  terapkanPencarian();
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

videoLayer.addEventListener("click", (e) => {
  if (e.target === videoLayer) {
    tutupVideo();
  }
});

// ---------- Pilih folder ----------
pilihFolder.addEventListener("change", () => {
  const files = Array.from(pilihFolder.files);
  tampilkanGambar(files);
  tampilkanLagu(files);
  tampilkanVideo(files);
});

// ---------- Drag and drop ----------
function ambilFile(entri) {
  return new Promise((resolve) => entri.file(resolve));
}

function bacaSatuBatch(pembaca) {
  return new Promise((resolve) => pembaca.readEntries(resolve));
}

async function kumpulkanFile(entri) {
  if (entri.isFile) {
    return [await ambilFile(entri)];
  }

  const hasil = [];
  const pembaca = entri.createReader();

  let batch = await bacaSatuBatch(pembaca);
  while (batch.length > 0) {
    for (const anak of batch) {
      hasil.push(...(await kumpulkanFile(anak)));
    }
    batch = await bacaSatuBatch(pembaca);
  }
  return hasil;
}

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

// ---------- Lightbox gambar ----------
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
    tutupVideo();
  }
});

// ---------- Tab filter ----------
const tombolTab = document.querySelectorAll("#tab button");
const semuaBagian = document.querySelectorAll(".bagian");

tombolTab.forEach((tombol) => {
  tombol.addEventListener("click", () => {
    const jenis = tombol.dataset.jenis;
    tombolTab.forEach((t) => t.classList.toggle("aktif", t === tombol));

    semuaBagian.forEach((bagian) => {
      const cocok = jenis === "semua" || bagian.dataset.jenis === jenis;
      bagian.classList.toggle("tersembunyi", !cocok);
    });
  });
});
// Ambil elemen dari halaman
const pilihFolder = document.getElementById("pilihFolder");
const grid = document.getElementById("grid");

// Jalankan kode ini setiap kali pengguna memilih folder
pilihFolder.addEventListener("change", () => {
  grid.innerHTML = "";  // kosongkan grid dulu

  // Ubah daftar file menjadi array, lalu sisakan yang berupa gambar
  const files = Array.from(pilihFolder.files);
  const gambar = files.filter((file) => file.type.startsWith("image/"));

  console.log("Ditemukan " + gambar.length + " gambar");

  // Untuk setiap gambar, buat elemen <img> dan masukkan ke grid
  gambar.forEach((file) => {
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);  // alamat sementara untuk file lokal
    img.alt = file.name;
    grid.appendChild(img);
  });
});

// Lightbox: tampilkan gambar besar saat gambar di grid diklik
const lightbox = document.getElementById("lightbox");
const lightboxGambar = document.getElementById("lightboxGambar");

grid.addEventListener("click", (e) => {
  if (e.target.tagName === "IMG") {
    lightboxGambar.src = e.target.src;
    lightboxGambar.alt = e.target.alt;
    lightbox.classList.remove("tersembunyi");
  }
});

// Klik di mana saja pada lapisan gelap untuk menutup
lightbox.addEventListener("click", () => {
  lightbox.classList.add("tersembunyi");
});

// Tombol Esc juga menutup
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    lightbox.classList.add("tersembunyi");
  }
});
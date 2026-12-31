
const KEY = "dprdSuratMasukData";

if (sessionStorage.getItem("dprdLogin") !== "yes") {
    window.location.href = "index.html";
}

const role = sessionStorage.getItem("dprdRole") || "user";
const isAdmin = () => role === "admin";

let data = [];

try {
    data = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(data)) data = [];
} catch {
    data = [];
}

function saveData() {
    localStorage.setItem(KEY, JSON.stringify(data));
}

function logout() {
    sessionStorage.removeItem("dprdLogin");
    sessionStorage.removeItem("dprdRole");
    window.location.href = "index.html";
}

function esc(value = "") {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function formatTanggal(t) {
    if (!t) return "-";
    return new Date(t + "T00:00:00").toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

function badge(status) {
    const s = status || "Menunggu";
    return `<span class="badge ${esc(s)}">${esc(s)}</span>`;
}

function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2500);
}

function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : "";
}

function byId(id) {
    return data.find(x => x.id === id);
}


// ===============================
// BERANDA
// ===============================

function renderDashboard() {
    const total = document.getElementById("homeTotal");
    if (!total) return;

    const set = (id, n) => {
        const e = document.getElementById(id);
        if (e) e.textContent = n;
    };

    set("homeTotal", data.length);
    set("homeWaiting", data.filter(x => (x.status || "Menunggu") === "Menunggu").length);
    set("homeProcessing", data.filter(x => x.status === "Diproses").length);
    set("homeDone", data.filter(x => x.status === "Selesai").length);

    const date = document.getElementById("homeDate");

    if (date) {
        date.textContent = new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    const rows = [...data].reverse().slice(0, 5);
    const body = document.getElementById("homeRecentRows");

    if (body) {
        body.innerHTML = rows.map((x, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${esc(x.number)}</td>
                <td>${esc(x.sender)}</td>
                <td>${esc(x.subject)}</td>
                <td>${formatTanggal(x.date)}</td>
                <td>${badge(x.status)}</td>
            </tr>
        `).join("");
    }

    const empty = document.getElementById("homeEmpty");
    if (empty) empty.style.display = rows.length ? "none" : "block";
}


// ===============================
// DATA SURAT MASUK
// ===============================

const form = document.getElementById("letterForm");

function setRoleForm() {
    const status = document.getElementById("status");
    const info = document.getElementById("roleInfo");

    if (status) status.disabled = !isAdmin();

    if (info) {
        info.textContent = isAdmin()
            ? "Mode Admin: dapat mengelola data surat dan mengubah status tindak lanjut."
            : "Mode User: dapat menambah dan mengubah rincian surat. Status tindak lanjut hanya dapat diubah oleh admin.";
    }
}

if (form) {
    setRoleForm();

    const date = document.getElementById("date");

    if (date && !date.value) {
        date.value = new Date().toISOString().slice(0, 10);
    }

    form.addEventListener("submit", e => {
        e.preventDefault();

        const id = val("editId");
        const old = id ? byId(id) : null;

        const surat = {
            id: id || Date.now().toString(),
            number: val("number"),
            date: val("date"),
            sender: val("sender"),
            subject: val("subject"),
            recipient: val("recipient"),
            responsible: val("responsible"),
            instruction: val("instruction"),

            arahanKetua: val("arahanKetua"),
            terimaKetua: val("terimaKetua") || "Belum",

            arahanSekwan: val("arahanSekwan"),
            terimaSekwan: val("terimaSekwan") || "Belum",

            status: isAdmin()
                ? val("status")
                : (old ? (old.status || "Menunggu") : "Menunggu")
        };

        if (old) {
            data = data.map(x => x.id === id ? surat : x);
        } else {
            data.push(surat);
        }

        saveData();

        form.reset();
        document.getElementById("editId").value = "";

        if (date) {
            date.value = new Date().toISOString().slice(0, 10);
        }

        setRoleForm();
        renderSurat();
        renderDashboard();
        renderCetak();

        toast("Data surat berhasil disimpan.");
    });

    form.addEventListener("reset", () => {
        setTimeout(() => {
            const d = document.getElementById("date");
            if (d) d.value = new Date().toISOString().slice(0, 10);

            document.getElementById("editId").value = "";
            setRoleForm();
        }, 0);
    });
}

function renderSurat() {
    const table = document.getElementById("letterRows");
    if (!table) return;

    const search = val("searchLetters").toLowerCase();

    const hasil = data.filter(x =>
        [x.number, x.sender, x.subject].some(v =>
            (v || "").toLowerCase().includes(search)
        )
    );

    table.innerHTML = hasil.map((x, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${esc(x.number)}</td>
            <td>${formatTanggal(x.date)}</td>
            <td>${esc(x.sender)}</td>
            <td>${esc(x.subject)}</td>
            <td>${badge(x.status)}</td>
            <td>
                <div class="actions">
                    <button class="small-btn" onclick="editSurat('${x.id}')">
                        Edit
                    </button>
                    ${isAdmin() ? `
                        <button class="small-btn danger" onclick="hapusSurat('${x.id}')">
                            Hapus
                        </button>
                    ` : ""}
                </div>
            </td>
        </tr>
    `).join("");

    const empty = document.getElementById("emptyLetters");
    if (empty) empty.style.display = hasil.length ? "none" : "block";
}

function editSurat(id) {
    const x = byId(id);
    if (!x) return;

    [
        "number",
        "date",
        "sender",
        "subject",
        "recipient",
        "responsible",
        "instruction",
        "arahanKetua",
        "terimaKetua",
        "arahanSekwan",
        "terimaSekwan"
    ].forEach(k => {
        const e = document.getElementById(k);

        if (e) {
            e.value = x[k] || (
                k === "terimaKetua" || k === "terimaSekwan"
                    ? "Belum"
                    : ""
            );
        }
    });

    document.getElementById("editId").value = x.id;

    const st = document.getElementById("status");
    if (st) st.value = x.status || "Menunggu";

    setRoleForm();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function hapusSurat(id) {
    if (!isAdmin()) {
        toast("Hanya admin yang dapat menghapus surat.");
        return;
    }

    if (!confirm("Apakah kamu yakin ingin menghapus surat ini?")) return;

    data = data.filter(x => x.id !== id);

    saveData();
    renderSurat();
    renderDashboard();
    renderCetak();

    toast("Data surat berhasil dihapus.");
}

const searchLetters = document.getElementById("searchLetters");

if (searchLetters) {
    searchLetters.addEventListener("input", renderSurat);
}


// ===============================
// DISPOSISI SURAT
// ===============================

function renderDisposisi() {
    const table = document.getElementById("dispositionRows");
    if (!table) return;

    const q = val("searchDispositions").toLowerCase();

    const hasil = data
        .filter(x => x.recipient || x.instruction || x.arahanKetua || x.arahanSekwan)
        .filter(x =>
            [
                x.number,
                x.sender,
                x.recipient,
                x.instruction,
                x.arahanKetua,
                x.arahanSekwan
            ].some(v => (v || "").toLowerCase().includes(q))
        );

    table.innerHTML = hasil.map((x, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${esc(x.number)}</td>
            <td>${esc(x.sender)}</td>
            <td>${esc(x.recipient || "-")}</td>
            <td>${esc(x.instruction || "-")}</td>
            <td>${esc(x.arahanKetua || "-")}</td>
            <td>${esc(x.arahanSekwan || "-")}</td>
            <td>${badge(x.status)}</td>
            <td>
                <a class="small-btn" href="surat.html"
                    onclick="sessionStorage.setItem('editSuratId','${x.id}')">
                    Buka Data
                </a>
            </td>
        </tr>
    `).join("");

    const empty = document.getElementById("emptyDispositions");

    if (empty) {
        empty.style.display = hasil.length ? "none" : "block";
    }
}

const sd = document.getElementById("searchDispositions");

if (sd) {
    sd.addEventListener("input", renderDisposisi);
}

if (form && sessionStorage.getItem("editSuratId")) {
    const id = sessionStorage.getItem("editSuratId");
    sessionStorage.removeItem("editSuratId");
    setTimeout(() => editSurat(id), 0);
}


// ===============================
// STATUS TINDAK LANJUT
// ===============================

function renderStatus() {
    const table = document.getElementById("statusRows");
    if (!table) return;

    const q = val("searchStatus").toLowerCase();
    const filter = val("filterStatus");

    const hasil = data.filter(x =>
        (!filter || (x.status || "Menunggu") === filter) &&
        [x.number, x.subject, x.responsible].some(v =>
            (v || "").toLowerCase().includes(q)
        )
    );

    table.innerHTML = hasil.map((x, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${esc(x.number)}</td>
            <td>${esc(x.subject)}</td>
            <td>${esc(x.responsible || "-")}</td>
            <td>${badge(x.status)}</td>
            <td>
                ${isAdmin() ? `
                    <select onchange="ubahStatus('${x.id}',this.value)">
                        <option ${x.status === "Menunggu" ? "selected" : ""}>Menunggu</option>
                        <option ${x.status === "Diproses" ? "selected" : ""}>Diproses</option>
                        <option ${x.status === "Selesai" ? "selected" : ""}>Selesai</option>
                    </select>
                ` : "Hanya admin yang dapat mengubah status"}
            </td>
        </tr>
    `).join("");

    const empty = document.getElementById("emptyStatus");
    if (empty) empty.style.display = hasil.length ? "none" : "block";

    const info = document.getElementById("statusRoleInfo");

    if (info) {
        info.textContent = isAdmin()
            ? "Mode Admin: pilih status baru pada kolom Ubah Status."
            : "Mode User: status hanya dapat dilihat dan tidak dapat diubah.";
    }
}

function ubahStatus(id, status) {
    if (!isAdmin()) {
        toast("Hanya admin yang dapat mengubah status.");
        renderStatus();
        return;
    }

    const x = byId(id);
    if (!x) return;

    x.status = status;

    saveData();

    renderStatus();
    renderDashboard();
    renderDisposisi();
    renderLaporan();
    renderCetak();

    toast("Status berhasil diperbarui.");
}

const ss = document.getElementById("searchStatus");
const fs = document.getElementById("filterStatus");

if (ss) ss.addEventListener("input", renderStatus);
if (fs) fs.addEventListener("change", renderStatus);


// ===============================
// LAPORAN DAN ARSIP
// ===============================

function renderLaporan() {
    const table = document.getElementById("archiveRows");
    if (!table) return;

    const done = data.filter(x => x.status === "Selesai").length;

    const totalEl = document.getElementById("reportTotal");
    const doneEl = document.getElementById("reportDone");
    const pendingEl = document.getElementById("reportPending");

    if (totalEl) totalEl.textContent = data.length;
    if (doneEl) doneEl.textContent = done;
    if (pendingEl) pendingEl.textContent = data.length - done;

    table.innerHTML = data.map((x, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${esc(x.number)}</td>
            <td>${formatTanggal(x.date)}</td>
            <td>${esc(x.sender)}</td>
            <td>${esc(x.subject)}</td>
            <td>${badge(x.status)}</td>
        </tr>
    `).join("");

    const empty = document.getElementById("emptyArchive");

    if (empty) {
        empty.style.display = data.length ? "none" : "block";
    }
}


// ===============================
// CETAK LEMBAR DISPOSISI
// ===============================

function renderCetak() {
    const table = document.getElementById("cetakRows");
    if (!table) return;

    // Syarat: Ketua sudah menerima,
    // Sekwan sudah menerima, dan status selesai.

    const siap = data.filter(x =>
        x.terimaKetua === "Sudah" &&
        x.terimaSekwan === "Sudah" &&
        x.status === "Selesai"
    );

    table.innerHTML = siap.map((x, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${esc(x.number)}</td>
            <td>${formatTanggal(x.date)}</td>
            <td>${esc(x.sender)}</td>
            <td>${esc(x.subject)}</td>
            <td>${badge(x.status)}</td>
            <td>
                <button class="small-btn" onclick="cetakSurat('${x.id}')">
                    Cetak Lembar Disposisi
                </button>
            </td>
        </tr>
    `).join("");

    const empty = document.getElementById("emptyCetak");

    if (empty) {
        empty.style.display = siap.length ? "none" : "block";
    }
}


function cetakSurat(id) {
    const x = byId(id);
    if (!x) return;

    // Periksa ulang sebelum mencetak.

    if (
        x.terimaKetua !== "Sudah" ||
        x.terimaSekwan !== "Sudah" ||
        x.status !== "Selesai"
    ) {
        toast("Surat belum memenuhi syarat cetak.");
        return;
    }

    const isi = value => esc(value || "-");

    const html = `
    <!DOCTYPE html>
    <html lang="id">
    <head>
        <meta charset="UTF-8">
        <title>Lembar Disposisi Surat</title>

        <style>
            @page {
                size: A4 portrait;
                margin: 15mm;
            }

            * {
                box-sizing: border-box;
            }

            body {
                font-family: "Times New Roman", serif;
                color: #000;
                font-size: 12px;
                margin: 0;
            }

            .kop {
                text-align: center;
                line-height: 1.4;
                padding-bottom: 10px;
                border-bottom: 3px double #000;
            }

            .kop h2 {
                font-size: 17px;
                margin: 0;
                font-weight: bold;
            }

            .kop h3 {
                font-size: 15px;
                margin: 2px 0;
            }

            .kop p {
                margin: 2px 0;
                font-size: 11px;
            }

            .judul {
                text-align: center;
                margin: 18px 0;
                font-size: 16px;
                font-weight: bold;
                text-decoration: underline;
            }

            table {
                width: 100%;
                border-collapse: collapse;
            }

            td, th {
                border: 1px solid #000;
                padding: 8px;
                vertical-align: top;
            }

            .label {
                width: 27%;
                font-weight: bold;
            }

            .bagian {
                background: #eaeaea;
                text-align: center;
                font-weight: bold;
            }

            .ruang-arahan {
                min-height: 100px;
                white-space: pre-wrap;
            }

            .tanda-tangan {
                margin-top: 35px;
                width: 100%;
                border: none;
            }

            .tanda-tangan td {
                border: none;
                text-align: center;
                width: 50%;
            }

            .kosong {
                height: 75px;
            }

            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        </style>
    </head>

    <body>

        <div class="kop">
            <h2>PEMERINTAH KABUPATEN BANYUWANGI</h2>
            <h3>SEKRETARIAT DPRD KABUPATEN BANYUWANGI</h3>
            <p>LEMBAR DISPOSISI SURAT MASUK</p>
        </div>

        <div class="judul">LEMBAR DISPOSISI</div>

        <table>
            <tr>
                <td class="label">Nomor Surat</td>
                <td>${isi(x.number)}</td>
            </tr>

            <tr>
                <td class="label">Tanggal Terima</td>
                <td>${isi(formatTanggal(x.date))}</td>
            </tr>

            <tr>
                <td class="label">Surat Dari</td>
                <td>${isi(x.sender)}</td>
            </tr>

            <tr>
                <td class="label">Perihal</td>
                <td>${isi(x.subject)}</td>
            </tr>

            <tr>
                <td class="label">Tujuan Disposisi</td>
                <td>${isi(x.recipient)}</td>
            </tr>

            <tr>
                <td class="label">Penanggung Jawab</td>
                <td>${isi(x.responsible)}</td>
            </tr>

            <tr>
                <td class="label">Arahan Disposisi</td>
                <td class="ruang-arahan">${isi(x.instruction)}</td>
            </tr>
        </table>

        <br>

        <table>
            <tr>
                <td colspan="2" class="bagian">
                    DISPOSISI PIMPINAN
                </td>
            </tr>

            <tr>
                <td class="label">Ketua DPRD</td>
                <td class="ruang-arahan">${isi(x.arahanKetua)}</td>
            </tr>

            <tr>
                <td class="label">Penerimaan Ketua</td>
                <td>${isi(x.terimaKetua)}</td>
            </tr>

            <tr>
                <td class="label">Sekretaris DPRD (Sekwan)</td>
                <td class="ruang-arahan">${isi(x.arahanSekwan)}</td>
            </tr>

            <tr>
                <td class="label">Penerimaan Sekwan</td>
                <td>${isi(x.terimaSekwan)}</td>
            </tr>
        </table>

        <table class="tanda-tangan">
            <tr>
                <td>
                    Ketua DPRD Kabupaten Banyuwangi
                    <div class="kosong"></div>
                    (...................................)
                </td>

                <td>
                    Sekretaris DPRD Kabupaten Banyuwangi
                    <div class="kosong"></div>
                    (...................................)
                </td>
            </tr>
        </table>

        <script>
            window.onload = function() {
                window.print();
            };
        <\/script>

    </body>
    </html>
    `;

    const w = window.open("", "_blank");

    if (!w) {
        toast("Izinkan pop-up untuk mencetak surat.");
        return;
    }

    w.document.write(html);
    w.document.close();
}


// ===============================
// JALANKAN FUNGSI HALAMAN
// ===============================

renderDashboard();
renderSurat();
renderDisposisi();
renderStatus();
renderLaporan();
renderCetak();

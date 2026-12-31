document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const error = document.getElementById("error");

    if (username === "admin" && password === "admin123") {
        sessionStorage.setItem("dprdLogin", "yes");
        sessionStorage.setItem("dprdRole", "admin");
        window.location.href = "beranda.html";
    } else if (username === "user" && password === "user123") {
        sessionStorage.setItem("dprdLogin", "yes");
        sessionStorage.setItem("dprdRole", "user");
        window.location.href = "beranda.html";
    } else {
        error.textContent = "Nama pengguna atau kata sandi salah.";
    }
});
const sidebar = document.querySelector(".sidebar");
const menuButton = document.querySelector(".menu-toggle");
const menuLinks = document.querySelectorAll(".primary-nav a");
const drawerBackdrop = document.querySelector(".drawer-backdrop");

function fecharMenu() {
  sidebar.classList.remove("menu-open");
  document.body.classList.remove("drawer-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Abrir menu");
  menuButton.focus();
}

menuButton.addEventListener("click", function () {
  const menuEstaAberto = menuButton.getAttribute("aria-expanded") === "true";

  if (menuEstaAberto) {
    fecharMenu();
  } else {
    sidebar.classList.add("menu-open");
    document.body.classList.add("drawer-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Fechar menu");
  }
});

menuLinks.forEach(function (link) {
  link.addEventListener("click", fecharMenu);
});

drawerBackdrop.addEventListener("click", fecharMenu);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    fecharMenu();
  }
});

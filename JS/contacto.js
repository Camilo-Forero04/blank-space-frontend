const formulario = document.getElementById("formulario");

function enviar(evento) {
  evento.preventDefault();

  const esValido = validar(
    validarNombre(),
    validarCorreo(),
    validarTelefono(),
    validarMensaje(),
  );

  if (esValido) {
    formulario.submit();
  } else {
    formulario.querySelector('[aria-invalid="true"]')?.focus();
  }
}

function validar(nombre, correo, telefono, mensaje) {
  return Boolean(nombre && correo && telefono && mensaje);
}

function marcarInvalido(input) {
  input.classList.remove("is-valid");
  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  return false;
}

function marcarValido(input) {
  input.classList.remove("is-invalid");
  input.classList.add("is-valid");
  input.removeAttribute("aria-invalid");
  return true;
}

function validarTelefono() {
  const input = document.getElementById("telefono");
  const valor = input.value.trim();

  // El teléfono es opcional; si el usuario escribe uno, toleramos espacios y guiones
  if (valor === "") {
    input.classList.remove("is-invalid", "is-valid");
    input.removeAttribute("aria-invalid");
    return true;
  }

  const soloDigitos = valor.replace(/[\s\-()+]/g, "");
  if (!/^[0-9]{9,11}$/.test(soloDigitos)) {
    return marcarInvalido(input);
  }
  return marcarValido(input);
}

function validarMensaje() {
  const input = document.getElementById("mensaje");
  const valor = input.value.trim();

  if (valor.length < 15) {
    return marcarInvalido(input);
  }
  return marcarValido(input);
}

function validarCorreo() {
  const input = document.getElementById("email");
  const valor = input.value.trim();
  const regex = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

  if (valor === "" || !regex.test(valor)) {
    return marcarInvalido(input);
  }
  return marcarValido(input);
}

function validarNombre() {
  const input = document.getElementById("nombre");
  const valor = input.value.trim();
  const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

  if (valor === "" || !regex.test(valor) || valor.indexOf(" ") === -1) {
    return marcarInvalido(input);
  }
  return marcarValido(input);
}

if (formulario) {
  formulario.addEventListener("submit", enviar);
}

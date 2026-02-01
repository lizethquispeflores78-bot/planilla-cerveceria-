const form = document.getElementById("formulario");
const tabla = document.getElementById("tabla");

let editIndex = null;
let indexAEliminar = null;

// ===============================
// ENVIAR / EDITAR FORMULARIO
// ===============================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const registro = {
    fecha: fecha.value,
    cliente: cliente.value,
    producto: producto.value,
    cantidad: cantidad.value,
    total: total.value,
    pagado: pagado.value,
    observaciones: observaciones.value
  };

  // EDITAR
  if (editIndex !== null) {
    await fetch(`/api/registros/${editIndex}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registro)
    });

    editIndex = null;
    form.querySelector("button").innerText = "Agregar";
  } 
  // AGREGAR
  else {
    await fetch("/api/registros", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registro)
    });
  }

  form.reset();
  cargarRegistros();
});

// ===============================
// CARGAR REGISTROS
// ===============================
async function cargarRegistros() {
  const res = await fetch("/api/registros");

  if (res.status === 401) {
    window.location.href = "/login.html";
    return;
  }

  const datos = await res.json();
  tabla.innerHTML = "";

  datos.forEach((r, index) => {
    const fila = document.createElement("tr");

    if (r.pagado === "NO") {
      fila.classList.add("no-pagado");
    }

    fila.innerHTML = `
      <td>${r.fecha}</td>
      <td>${r.cliente}</td>
      <td>${r.producto}</td>
      <td>${r.cantidad}</td>
      <td>${r.total}</td>
      <td>${r.pagado}</td>
      <td>${r.observaciones}</td>
      <td>
        <button onclick="editar(${index})">✏️</button>
        <button onclick="confirmarEliminar(${index})">🗑️</button>
      </td>
    `;

    tabla.appendChild(fila);
  });
}

// ===============================
// EDITAR REGISTRO
// ===============================
async function editar(index) {
  const res = await fetch("/api/registros");
  const datos = await res.json();
  const r = datos[index];

  fecha.value = r.fecha;
  cliente.value = r.cliente;
  producto.value = r.producto;
  cantidad.value = r.cantidad;
  total.value = r.total;
  pagado.value = r.pagado;
  observaciones.value = r.observaciones;

  editIndex = index;
  form.querySelector("button").innerText = "Guardar cambios";
}

// ===============================
// MODAL ELIMINAR
// ===============================
function confirmarEliminar(index) {
  indexAEliminar = index;
  document.getElementById("modalEliminar").style.display = "flex";
}

function cancelarEliminar() {
  indexAEliminar = null;
  document.getElementById("modalEliminar").style.display = "none";
}

async function confirmarEliminarDefinitivo() {
  if (indexAEliminar !== null) {
    await eliminar(indexAEliminar);
    cancelarEliminar();
  }
}

// ===============================
// ELIMINAR REGISTRO
// ===============================
async function eliminar(index) {
  await fetch(`/api/registros/${index}`, {
    method: "DELETE"
  });
  cargarRegistros();
}

// ===============================
// INICIAR
// ===============================
cargarRegistros();

// ===============================
// IMPORTACIONES
// ===============================
const express = require("express");
const path = require("path");
const session = require("express-session");
const fs = require("fs");
const PDFDocument = require("pdfkit");

// ===============================
// APP
// ===============================
const app = express();
const PORT = 3000;

// ===============================
// CONFIGURACIÓN
// ===============================
const PASSWORD = "Cerve2026.";
const DATA_FILE = path.join(__dirname, "registros.json");

// ===============================
// MIDDLEWARES
// ===============================
app.use(express.json());

app.use(
  session({
    secret: "cerveceria_secreta_2026",
    resave: false,
    saveUninitialized: false,
  })
);

// ===============================
// PROTECCIÓN
// ===============================
function proteger(req, res, next) {
  if (req.session.autorizado) {
    next();
  } else {
    res.redirect("/login.html");
  }
}

// ===============================
// CARGAR REGISTROS
// ===============================
let registros = [];

if (fs.existsSync(DATA_FILE)) {
  try {
    registros = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    registros = [];
  }
}

// ===============================
// GUARDAR REGISTROS
// ===============================
function guardarRegistros() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(registros, null, 2));
}

// ===============================
// LOGIN
// ===============================
app.get("/login.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.post("/login", (req, res) => {
  const { password } = req.body;

  if (password === PASSWORD) {
    req.session.autorizado = true;
    res.json({ ok: true });
  } else {
    res.json({ ok: false });
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login.html");
  });
});

// ===============================
// PÁGINA PRINCIPAL
// ===============================
app.get("/", proteger, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ===============================
// ARCHIVOS ESTÁTICOS
// ===============================
app.use(express.static("public"));

// ===============================
// API REGISTROS
// ===============================
app.get("/api/registros", proteger, (req, res) => {
  res.json(registros);
});

app.post("/api/registros", proteger, (req, res) => {
  registros.push(req.body);
  guardarRegistros();
  res.json({ ok: true });
});

app.put("/api/registros/:index", proteger, (req, res) => {
  registros[req.params.index] = req.body;
  guardarRegistros();
  res.json({ ok: true });
});

app.delete("/api/registros/:index", proteger, (req, res) => {
  registros.splice(req.params.index, 1);
  guardarRegistros();
  res.json({ ok: true });
});

// ===============================
// 👀 VER DEUDORES POR AÑO
// ===============================
app.get("/api/deudores/:anio", proteger, (req, res) => {
  const anio = req.params.anio;

  const deudores = registros.filter(r => {
    if (!r.fecha) return false;

    return (
      new Date(r.fecha).getFullYear().toString() === anio &&
      r.pagado === "NO"
    );
  });

  res.json(deudores);
});

// ===============================
// 📄 EXPORTAR PDF DE DEUDORES
// ===============================
app.get("/api/deudores/pdf/:anio", proteger, (req, res) => {
  const anio = req.params.anio;

  const deudores = registros.filter(r => {
    if (!r.fecha) return false;

    return (
      new Date(r.fecha).getFullYear().toString() === anio &&
      r.pagado === "NO"
    );
  });

  const doc = new PDFDocument({ margin: 40 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=deudores_${anio}.pdf`
  );

  doc.pipe(res);

  doc
    .fontSize(18)
    .text(`Lista de Deudores - Año ${anio}`, { align: "center" })
    .moveDown();

  if (deudores.length === 0) {
    doc.fontSize(12).text("No existen deudores para este año.");
  } else {
    deudores.forEach((r, i) => {
      doc
        .fontSize(11)
        .text(
`${i + 1}. Cliente: ${r.cliente}
Producto: ${r.producto}
Fecha: ${r.fecha}
Monto: ${r.total} Bs
-----------------------------`
        )
        .moveDown(0.5);
    });
  }

  doc.end();
});

// ===============================
// INICIAR SERVIDOR
// ===============================
app.listen(PORT, () => {
  console.log(`Servidor activo en http://localhost:${PORT}`);
});

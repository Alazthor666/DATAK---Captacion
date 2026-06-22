// ============================================================
// Colonias reales de la Comarca Lagunera (Gómez Palacio, Lerdo, Torreón)
// Fuente: listados públicos municipales / INEGI. Lista base de partida;
// la app permite agregar colonias nuevas si no aparecen aquí, y esas
// quedan guardadas en el teléfono para futuras sugerencias.
// ============================================================

const COLONIAS_BASE = {
  "Gómez Palacio": [
    "Centro", "Cuauhtémoc", "Del Bosque", "Del Valle", "Deportiva",
    "División del Norte", "Dolores", "Doroteo Arango", "Ejidal",
    "El Campestre", "El Cariño", "El Castillo", "El Centenario",
    "El Consuelo", "El Dorado", "El Fénix", "El Manantial", "El Paraíso",
    "El Refugio", "El Retoño", "El Rincón de Santa Cruz", "El Triunfo",
    "El Vergel", "Emiliano Zapata", "Felipe Ángeles", "Felipe Carrillo Puerto",
    "Fidel Velázquez", "Filadelfia", "Flores Magón", "Floresta",
    "FOVISSSTE", "Francisco González de la Vega", "Eureka de Media Luna",
    "Expo Gómez Palacio", "Establera San Francisco", "Competencia", "Cuba",
    "Dinamita", "El Amigo", "El Barro", "El Compás", "El Junco",
    "El Polvorón", "El Quemado", "El Recuerdo", "El Vergelito",
    "Ernesto Herrera Zavala"
  ],
  "Lerdo": [
    "Ciudad Lerdo Centro", "18 de Julio", "1 de Mayo", "20 de Noviembre",
    "5 de Mayo", "28 de Mayo", "Ampliación Las Flores", "Ampliación San Isidro",
    "Arboledas", "Armando del Castillo Franco", "Benito Juárez",
    "Carmen Carreón", "Castilagua", "Cerro de la Cruz", "Cesar G. Meraz",
    "Cipreses", "Constituyentes", "Del Parque", "Del Valle", "Duranguito",
    "El Amparo", "El Cambio", "El Edén", "El Huarache", "El Polvorín",
    "Emiliano Zapata", "Francisco Sarabia", "Francisco Villa Norte",
    "Francisco Villa Sur", "Genaro Vázquez", "Independencia",
    "Infonavit Jardín", "Jardines de Lerdo", "Jardines del Periférico",
    "Jerusalén", "José Revueltas", "Juárez Centro", "La Loma Centro",
    "Antonio Simón Zamora", "División del Norte", "Doctores", "Dos Puentes",
    "Ejido la Goma", "Ejido los Ángeles", "Hijos de Ejidatarios",
    "Héctor Mayagoitia", "Brisas del Sur"
  ],
  "Torreón": [
    "Centro", "Torreón Jardín", "Torreón Residencial", "Torreón Viejo",
    "Pedregal del Valle", "Perla del Mar del Norte", "Perla del Oriente",
    "Plan de Ayala", "Plan de San Luis", "Polvorera", "Puerta Real",
    "Quintas Anna", "Quintas del Nazas", "Quintas Isabela", "Quintas Laguna",
    "Quintas la Merced", "Quintas la Perla", "Quintas los Nogales",
    "Quintas San Antonio", "Residencial el Fresno", "Residencial Florida Blanca",
    "Residencial Frondoso", "San Marcos", "San Marino", "Santa Anita",
    "Santa Bárbara", "Santa Elena", "Santa Fe", "Santa María", "Santa Sofía",
    "Satélite de la Laguna", "Sol de Oriente", "Tierra y Libertad",
    "Valle Oriente", "Valle Revolución", "Valle Verde", "Valles del Nazas",
    "Veinte de Noviembre", "Nueva Aurora", "Nueva California",
    "Nueva Corona", "Nueva Creación", "Nueva los Ángeles", "Nueva Merced",
    "Nuevo Zaragoza", "Nazario Ortiz Garza", "Jardines de California",
    "Jardines del Sol", "Jardines Universidad", "Jesús García Corona",
    "Jacarandas", "Horizonte", "Hogares Ferrocarrileros",
    "Infonavit Nueva California", "Senderos", "Las Villas",
    "Parque Industrial Las Américas", "Parque Industrial la Amistad",
    "Palmas Aeropuerto", "Oscar Flores Tapia"
  ]
};

const CIUDADES_BASE = ["Gómez Palacio", "Lerdo", "Torreón"];

// Construye una lista plana { label, ciudad } para autocompletar
function buildColoniaIndex() {
  const extra = JSON.parse(localStorage.getItem("datak_colonias_extra") || "[]");
  const flat = [];
  for (const ciudad in COLONIAS_BASE) {
    COLONIAS_BASE[ciudad].forEach(c => flat.push({ label: c, ciudad }));
  }
  extra.forEach(c => flat.push({ label: c.label, ciudad: c.ciudad || "" }));
  return flat;
}

function addColoniaExtra(label, ciudad) {
  if (!label) return;
  const extra = JSON.parse(localStorage.getItem("datak_colonias_extra") || "[]");
  const exists = extra.some(c => c.label.toLowerCase() === label.toLowerCase());
  const inBase = Object.values(COLONIAS_BASE).flat().some(c => c.toLowerCase() === label.toLowerCase());
  if (!exists && !inBase) {
    extra.push({ label, ciudad: ciudad || "" });
    localStorage.setItem("datak_colonias_extra", JSON.stringify(extra));
  }
}

function totalColoniasCount() {
  const extra = JSON.parse(localStorage.getItem("datak_colonias_extra") || "[]");
  const base = Object.values(COLONIAS_BASE).flat().length;
  return base + extra.length;
}

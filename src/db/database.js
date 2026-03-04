import Dexie from 'dexie';

const db = new Dexie('OcularKidsDB');

db.version(1).stores({
  // Configuración del médico (singleton)
  medico: '++id, nombre, matriculaNacional, cuit',

  // Pacientes
  pacientes: '++id, apellido, nombre, dni, fechaNacimiento, createdAt',

  // Tutores / responsables legales (relación con paciente)
  tutores: '++id, pacienteId, nombre, apellido, dni, telefono, relacion',

  // Coberturas médicas del paciente
  coberturas: '++id, pacienteId, tipo, osNombre, plan, nroAfiliado, estado',

  // Consultas médicas
  consultas: '++id, pacienteId, fecha, motivo, diagnostico, estado, medicoId',

  // Resultados de tests visuales (referenciados a consulta)
  resultadosTests: '++id, consultaId, tipoTest, resultado, fecha',

  // Prestaciones realizadas en una consulta
  prestaciones: '++id, consultaId, codigo, descripcion, montoOs, coseguro, montoParticular',

  // Pagos registrados
  pagos: '++id, consultaId, monto, metodo, fecha, estado',

  // Autorizaciones de obras sociales
  autorizaciones: '++id, consultaId, osNombre, nroAutorizacion, estado, vencimiento',

  // Turnos de agenda
  turnos: '++id, pacienteId, fecha, hora, tipo, duracion, estado',

  // Vademécum — medicamentos oftálmicos pediátricos
  medicamentos: '++id, nombreGenerico, *nombreComercial, grupo, *indicaciones',

  // Catálogo de obras sociales argentinas
  obrasSociales: '++id, nombre, abreviatura, provincia, requiereAutorizacion',

  // Catálogo de prestaciones (nomenclador AMFa/FEMECA)
  prestacionesCatalogo: '++id, codigo, descripcion, montoBase',

  // Atlas de enfermedades (cache de APIs médicas)
  atlasEnfermedades: '++id, nombre, codigoCIE10, fuenteUrl, ultimaActualizacion',

  // Historial del chat IA (por consulta)
  chatHistorial: '++id, consultaId, fecha, pregunta, respuesta',

  // Notas del chat guardadas en consulta
  notasConsulta: '++id, consultaId, texto, origen, fecha',

  // Consentimientos informados firmados
  consentimientos: '++id, pacienteId, consultaId, tipo, fechaFirma, pdfBlob',

  // Lista de espera (pacientes sin turno)
  listaEspera: '++id, pacienteId, fecha, motivo, estado',

  // Fotos y archivos adjuntos a consultas
  archivos: '++id, consultaId, tipo, nombre, blob, fecha',
});

// ============================================================
// DATOS INICIALES
// ============================================================

db.on('populate', async () => {
  // Obras sociales argentinas
  await db.obrasSociales.bulkAdd([
    // Nacionales
    { nombre: 'OSDE', abreviatura: 'OSDE', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Swiss Medical', abreviatura: 'SWISS', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Galeno', abreviatura: 'GALENO', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'IOMA', abreviatura: 'IOMA', provincia: 'Buenos Aires', requiereAutorizacion: true },
    { nombre: 'PAMI (INSSJP)', abreviatura: 'PAMI', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'OSECAC', abreviatura: 'OSECAC', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSPAT', abreviatura: 'OSPAT', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'Medifé', abreviatura: 'MEDIFE', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Hospital Alemán', abreviatura: 'H.ALEMAN', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Hospital Italiano', abreviatura: 'H.ITALIANO', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Accord Salud', abreviatura: 'ACCORD', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSUTHGRA', abreviatura: 'OSUTHGRA', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'Sancor Salud', abreviatura: 'SANCOR', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'Federada Salud', abreviatura: 'FEDERADA', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'Omint', abreviatura: 'OMINT', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'DOSEP', abreviatura: 'DOSEP', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'IOSE', abreviatura: 'IOSE', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'UPCN', abreviatura: 'UPCN', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSDOP', abreviatura: 'OSDOP', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSMATA', abreviatura: 'OSMATA', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSPE', abreviatura: 'OSPE', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSTEP', abreviatura: 'OSTEP', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'OSPIA', abreviatura: 'OSPIA', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'Obra Social del Poder Judicial', abreviatura: 'OSPJ', provincia: 'Nacional', requiereAutorizacion: true },
    { nombre: 'OSDIPP', abreviatura: 'OSDIPP', provincia: 'Nacional', requiereAutorizacion: false },
    // Provinciales
    { nombre: 'APROSS', abreviatura: 'APROSS', provincia: 'Córdoba', requiereAutorizacion: true },
    { nombre: 'IOSPER', abreviatura: 'IOSPER', provincia: 'Entre Ríos', requiereAutorizacion: true },
    { nombre: 'IPSST', abreviatura: 'IPSST', provincia: 'Tucumán', requiereAutorizacion: false },
    { nombre: 'APE', abreviatura: 'APE', provincia: 'Neuquén', requiereAutorizacion: true },
    { nombre: 'PROFE', abreviatura: 'PROFE', provincia: 'Nacional', requiereAutorizacion: false },
    { nombre: 'IASPEP', abreviatura: 'IASPEP', provincia: 'San Luis', requiereAutorizacion: false },
    { nombre: 'OMAS', abreviatura: 'OMAS', provincia: 'Mendoza', requiereAutorizacion: false },
    { nombre: 'OSEP', abreviatura: 'OSEP', provincia: 'Mendoza', requiereAutorizacion: false },
    { nombre: 'DASPU', abreviatura: 'DASPU', provincia: 'Santiago del Estero', requiereAutorizacion: false },
    { nombre: 'IPROSS', abreviatura: 'IPROSS', provincia: 'Río Negro', requiereAutorizacion: false },
    // Particulares
    { nombre: 'Particular', abreviatura: 'PART', provincia: '', requiereAutorizacion: false },
  ]);

  // Nomenclador de prestaciones oftalmológicas
  await db.prestacionesCatalogo.bulkAdd([
    { codigo: 'OFT001', descripcion: 'Consulta oftalmológica primera vez', montoBase: 0 },
    { codigo: 'OFT002', descripcion: 'Consulta oftalmológica control', montoBase: 0 },
    { codigo: 'OFT003', descripcion: 'Examen bajo anestesia (EBA)', montoBase: 0 },
    { codigo: 'OFT004', descripcion: 'Gonioscopía', montoBase: 0 },
    { codigo: 'OFT005', descripcion: 'Fondo de ojo con dilatación', montoBase: 0 },
    { codigo: 'OFT006', descripcion: 'Test ortóptico completo', montoBase: 0 },
    { codigo: 'OFT007', descripcion: 'Adaptación de lentes de contacto', montoBase: 0 },
    { codigo: 'OFT008', descripcion: 'Prescripción de anteojos', montoBase: 0 },
    { codigo: 'OFT009', descripcion: 'Retinografía', montoBase: 0 },
    { codigo: 'OFT010', descripcion: 'OCT (tomografía de coherencia óptica)', montoBase: 0 },
    { codigo: 'OFT011', descripcion: 'Campo visual computarizado', montoBase: 0 },
    { codigo: 'OFT012', descripcion: 'Sesión tratamiento ambliopía', montoBase: 0 },
    { codigo: 'OFT013', descripcion: 'Ecografía ocular', montoBase: 0 },
    { codigo: 'OFT014', descripcion: 'Paquimetría', montoBase: 0 },
    { codigo: 'OFT015', descripcion: 'Topografía corneal', montoBase: 0 },
  ]);

  // Vademécum — medicamentos oftálmicos pediátricos
  await db.medicamentos.bulkAdd([
    {
      nombreGenerico: 'Atropina sulfato 1%',
      nombreComercial: ['Atropina', 'Isopto Atropine'],
      grupo: 'Midriático/Ciclopléjico',
      indicaciones: ['Cicloplégico para refracción', 'Tratamiento ambliopía'],
      dosisPediatrica: '1 gota OD o OI 3 días antes de la refracción',
      contraindicaciones: ['Hipersensibilidad', 'Glaucoma de ángulo cerrado'],
      presentaciones: ['Colirio 1%'],
      requiereReceta: true,
      alertas: ['Vigilar signos de toxicidad sistémica en lactantes']
    },
    {
      nombreGenerico: 'Ciclopentolato 1%',
      nombreComercial: ['Ciclogyl', 'Ciclopentolato'],
      grupo: 'Midriático/Ciclopléjico',
      indicaciones: ['Cicloplégico para refracción pediátrica'],
      dosisPediatrica: '1 gota cada 5 minutos, 2 veces. Esperar 30-45 min',
      contraindicaciones: ['Hipersensibilidad'],
      presentaciones: ['Colirio 1%'],
      requiereReceta: true,
      alertas: ['Preferible en niños mayores de 6 meses']
    },
    {
      nombreGenerico: 'Tropicamida 1%',
      nombreComercial: ['Mydriacyl', 'Tropicamida'],
      grupo: 'Midriático',
      indicaciones: ['Midriasis diagnóstica', 'Fondo de ojo'],
      dosisPediatrica: '1-2 gotas, esperar 20 min',
      contraindicaciones: ['Hipersensibilidad', 'Glaucoma de ángulo cerrado'],
      presentaciones: ['Colirio 1%'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Fenilefrina 2.5%',
      nombreComercial: ['Fenilefrina', 'Neo-Synephrine'],
      grupo: 'Midriático simpaticomiméti­co',
      indicaciones: ['Midriasis diagnóstica (combinada con tropicamida)'],
      dosisPediatrica: '1 gota. En menores de 1 año usar al 2.5% (no 10%)',
      contraindicaciones: ['Hipertensión grave', 'Cardiopatía severa'],
      presentaciones: ['Colirio 2.5%', 'Colirio 10%'],
      requiereReceta: false,
      alertas: ['Contraindicada fenilefrina 10% en menores de 1 año']
    },
    {
      nombreGenerico: 'Timolol maleato',
      nombreComercial: ['Timolol', 'Timoptol'],
      grupo: 'Betabloqueante ocular',
      indicaciones: ['Glaucoma infantil/juvenil'],
      dosisPediatrica: '0.25% → 1 gota 2 veces/día (preferir en menores)',
      contraindicaciones: ['Asma', 'Bradicardia', 'Bloqueo AV', 'EPOC'],
      presentaciones: ['Colirio 0.25%', 'Colirio 0.5%'],
      requiereReceta: true,
      alertas: ['Riesgo de broncoespasmo en asmáticos', 'Monitorear FC en lactantes']
    },
    {
      nombreGenerico: 'Brimonidina 0.15%',
      nombreComercial: ['Alphagan', 'Brimonidina'],
      grupo: 'Agonista alfa-2 adrenérgico',
      indicaciones: ['Glaucoma en mayores de 2 años'],
      dosisPediatrica: '1 gota 2-3 veces/día. Solo en mayores de 2 años',
      contraindicaciones: ['Menores de 2 años', 'IMAO', 'Depresión del SNC'],
      presentaciones: ['Colirio 0.15%'],
      requiereReceta: true,
      alertas: ['CONTRAINDICADA en menores de 2 años — riesgo de depresión respiratoria']
    },
    {
      nombreGenerico: 'Dorzolamida 2%',
      nombreComercial: ['Trusopt', 'Dorzolamida'],
      grupo: 'Inhibidor de anhidrasa carbónica',
      indicaciones: ['Glaucoma pediátrico'],
      dosisPediatrica: '1 gota 2-3 veces/día',
      contraindicaciones: ['Alergia a sulfonamidas', 'Insuficiencia renal grave'],
      presentaciones: ['Colirio 2%'],
      requiereReceta: true,
      alertas: []
    },
    {
      nombreGenerico: 'Latanoprost 0.005%',
      nombreComercial: ['Xalatan', 'Latanoprost'],
      grupo: 'Análogo de prostaglandina',
      indicaciones: ['Glaucoma en mayores de 1 año'],
      dosisPediatrica: '1 gota al día (noche)',
      contraindicaciones: ['Hipersensibilidad'],
      presentaciones: ['Colirio 0.005%'],
      requiereReceta: true,
      alertas: ['Puede cambiar el color del iris (hipercromatosis del iris)']
    },
    {
      nombreGenerico: 'Tobramicina 0.3%',
      nombreComercial: ['Tobrex', 'Tobramicina'],
      grupo: 'Antibiótico aminoglucósido',
      indicaciones: ['Conjuntivitis bacteriana', 'Blefaritis bacteriana'],
      dosisPediatrica: '1-2 gotas cada 4-6 horas por 7 días',
      contraindicaciones: ['Hipersensibilidad a aminoglucósidos'],
      presentaciones: ['Colirio 0.3%', 'Ungüento 0.3%'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Ciprofloxacina oftálmica 0.3%',
      nombreComercial: ['Ciloxan', 'Ciprofloxacina'],
      grupo: 'Antibiótico fluoroquinolona',
      indicaciones: ['Conjuntivitis bacteriana', 'Úlcera corneal'],
      dosisPediatrica: '1-2 gotas cada 4-6 horas',
      contraindicaciones: ['Hipersensibilidad a quinolonas'],
      presentaciones: ['Colirio 0.3%'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Dexametasona 0.1%',
      nombreComercial: ['Maxidex', 'Dexametasona'],
      grupo: 'Corticoide ocular',
      indicaciones: ['Uveítis anterior', 'Inflamación ocular post-quirúrgica'],
      dosisPediatrica: '1-2 gotas 4-6 veces/día. Reducir gradualmente',
      contraindicaciones: ['Infección viral activa (herpes)', 'Glaucoma'],
      presentaciones: ['Colirio 0.1%', 'Ungüento 0.1%'],
      requiereReceta: true,
      alertas: ['Control de PIO obligatorio con uso prolongado']
    },
    {
      nombreGenerico: 'Ketotifeno 0.025%',
      nombreComercial: ['Zaditor', 'Ketotifeno'],
      grupo: 'Antihistamínico / Estabilizador mastocitos',
      indicaciones: ['Conjuntivitis alérgica'],
      dosisPediatrica: '1 gota 2 veces/día. Desde 3 años',
      contraindicaciones: [],
      presentaciones: ['Colirio 0.025%'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Olopatadina 0.1%',
      nombreComercial: ['Pataday', 'Olopatadina'],
      grupo: 'Antihistamínico ocular',
      indicaciones: ['Conjuntivitis alérgica'],
      dosisPediatrica: '0.1%: 1 gota 2 veces/día. Desde 3 años',
      contraindicaciones: [],
      presentaciones: ['Colirio 0.1%', 'Colirio 0.2%'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Carboximetilcelulosa 0.5%',
      nombreComercial: ['Refresh', 'Genteal', 'Lagrimas artificiales'],
      grupo: 'Lágrima artificial',
      indicaciones: ['Ojo seco', 'Protección corneal'],
      dosisPediatrica: '1-2 gotas según necesidad',
      contraindicaciones: [],
      presentaciones: ['Colirio multidosis', 'Monodosis'],
      requiereReceta: false,
      alertas: []
    },
    {
      nombreGenerico: 'Ibuprofeno oral',
      nombreComercial: ['Ibuprofeno', 'Nurofen'],
      grupo: 'AINE analgésico',
      indicaciones: ['Analgesia peri-procedimiento'],
      dosisPediatrica: '10 mg/kg/dosis cada 6-8 horas. Máx 40 mg/kg/día',
      contraindicaciones: ['Menores de 3 meses', 'Alergia AINEs', 'Insuficiencia renal'],
      presentaciones: ['Suspensión 200mg/5ml', 'Comprimidos 200mg, 400mg, 600mg'],
      requiereReceta: false,
      alertas: ['No usar en menores de 3 meses']
    },
    {
      nombreGenerico: 'Acetazolamida oral',
      nombreComercial: ['Acetazolamida', 'Diamox'],
      grupo: 'Inhibidor de anhidrasa carbónica sistémico',
      indicaciones: ['Glaucoma agudo', 'Control de PIO en crisis'],
      dosisPediatrica: '5-10 mg/kg/día dividido en 2-3 dosis',
      contraindicaciones: ['Alergia sulfonamidas', 'Hipokalemia', 'Cirrosis'],
      presentaciones: ['Comprimidos 250mg'],
      requiereReceta: true,
      alertas: ['Monitorear electrolitos con uso prolongado']
    },
  ]);

  // Atlas de enfermedades — entradas base (la info se carga desde APIs)
  await db.atlasEnfermedades.bulkAdd([
    { nombre: 'Ambliopía', codigoCIE10: 'H53.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Estrabismo', codigoCIE10: 'H49-H50', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Glaucoma congénito', codigoCIE10: 'Q15.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Catarata congénita', codigoCIE10: 'Q12.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Retinopatía del prematuro (ROP)', codigoCIE10: 'H35.1', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Blefaroptosis congénita', codigoCIE10: 'Q10.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Dacriocistoestenosis', codigoCIE10: 'H04.5', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Conjuntivitis neonatal', codigoCIE10: 'P39.1', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Leucocoria', codigoCIE10: 'H44.1', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Retinoblastoma', codigoCIE10: 'C69.2', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Coloboma', codigoCIE10: 'H21.2', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Nistagmo congénito', codigoCIE10: 'H55.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Neuropatía óptica', codigoCIE10: 'H46', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Celulitis orbitaria', codigoCIE10: 'H05.0', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Traumatismo ocular pediátrico', codigoCIE10: 'S05', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Uveítis pediátrica', codigoCIE10: 'H20', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Queratocono', codigoCIE10: 'H18.6', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Aniridia', codigoCIE10: 'Q13.1', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Albinismo ocular', codigoCIE10: 'E70.3', fuenteUrl: null, ultimaActualizacion: null, data: null },
    { nombre: 'Síndrome de Duane', codigoCIE10: 'H50.8', fuenteUrl: null, ultimaActualizacion: null, data: null },
  ]);
});

export default db;

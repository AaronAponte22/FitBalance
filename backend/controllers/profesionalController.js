const { query } = require('../models/dbModel');

async function ensureProfesionalRecord(id_usuario) {
  const rows = await query(
    'SELECT id_profesional FROM profesionales WHERE id_usuario = $1',
    [id_usuario]
  );
  if (rows.length > 0) return rows[0].id_profesional;

  const created = await query(
    `INSERT INTO profesionales (id_usuario, especialidad, modalidad)
     VALUES ($1, 'Entrenamiento personal', 'presencial')
     RETURNING id_profesional`,
    [id_usuario]
  );
  return created[0].id_profesional;
}

async function listar(req, res) {
  try {
    const rows = await query(`
      SELECT 
        p.id_profesional,
        u.nombre AS nombre_profesional,
        u.foto,
        p.especialidad,
        p.descripcion,
        p.experiencia,
        COALESCE(p.ubicacion, 'Nuevo Chimbote') AS ubicacion,
        COALESCE(p.calificacion_promedio, 5.0) AS calificacion_promedio,
        s.id_servicio,
        s.nombre_servicio,
        s.descripcion AS descripcion_servicio,
        s.precio,
        COALESCE(s.duracion_min, 60) AS duracion_min,
        COALESCE(s.tipo_servicio, p.modalidad, 'Presencial') AS modalidad
      FROM profesionales p
      INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
      LEFT JOIN servicios s ON s.id_profesional = p.id_profesional
      ORDER BY s.id_servicio DESC NULLS LAST, p.id_profesional DESC
    `);

    const mapped = rows.map((r) => {
      let ubicacionFinal = r.ubicacion || 'Nuevo Chimbote';
      const matchUbic = /\[Ubicación:\s*([^\]]+)\]/i.exec(r.descripcion_servicio || '');
      if (matchUbic && matchUbic[1]) {
        ubicacionFinal = matchUbic[1].trim();
      }
      return {
        ...r,
        ubicacion: ubicacionFinal,
      };
    });

    return res.json(mapped);
  } catch (err) {
    console.error('❌ Error en listar profesionales:', err);
    return res.status(500).json({ message: 'Error al listar profesionales' });
  }
}

async function obtenerPorId(req, res) {
  try {
    const { id } = req.params;

    const rows = await query(
      `SELECT 
        p.id_profesional,
        u.nombre,
        u.correo,
        u.foto,
        p.especialidad,
        p.descripcion,
        p.experiencia,
        COALESCE(p.ubicacion, 'Nuevo Chimbote') AS ubicacion,
        COALESCE(p.modalidad, 'Presencial') AS modalidad,
        COALESCE(p.calificacion_promedio, 5.0) AS calificacion_promedio
       FROM profesionales p
       INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
       WHERE p.id_profesional = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Profesional no encontrado' });
    }

    const servicios = await query(
      `SELECT id_servicio, nombre_servicio, descripcion, precio, duracion_min, tipo_servicio
       FROM servicios
       WHERE id_profesional = $1
       ORDER BY id_servicio DESC`,
      [id]
    );

    return res.json({
      ...rows[0],
      servicios,
    });
  } catch (err) {
    console.error('❌ Error en obtener profesional:', err);
    return res.status(500).json({ message: 'Error al obtener profesional' });
  }
}

async function resumen(req, res) {
  try {
    const id_profesional = await ensureProfesionalRecord(req.user.id_usuario);

    const services = await query(
      `SELECT id_servicio, nombre_servicio AS title, tipo_servicio AS modality,
              COALESCE(duracion_min, 60) AS duration_min, precio
       FROM servicios
       WHERE id_profesional = $1
       ORDER BY id_servicio DESC`,
      [id_profesional]
    );

    const bookings = await query(
      `SELECT r.id_reserva, r.id_usuario, r.fecha, r.hora, r.estado, r.monto,
              u.nombre AS client_name, u.correo AS client_email, s.nombre_servicio AS service_title
       FROM reservas r
       INNER JOIN servicios s ON s.id_servicio = r.id_servicio
       INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
       WHERE s.id_profesional = $1
       ORDER BY r.fecha DESC, r.hora DESC`,
      [id_profesional]
    );

    const clientProgress = await query(
      `SELECT DISTINCT ON (mc.id_medida)
              mc.id_medida, mc.fecha, mc.peso, mc.cintura, mc.grasa_corporal,
              u.nombre AS client_name, u.correo AS client_email
       FROM medidas_corporales mc
       INNER JOIN usuarios u ON u.id_usuario = mc.id_usuario
       INNER JOIN reservas r ON r.id_usuario = u.id_usuario
       INNER JOIN servicios s ON s.id_servicio = r.id_servicio
       WHERE s.id_profesional = $1
       ORDER BY mc.id_medida DESC, mc.fecha DESC
       LIMIT 20`,
      [id_profesional]
    );

    return res.json({ services, bookings, clientProgress });
  } catch (err) {
    console.error('❌ Error en coach/resumen:', err);
    return res.status(500).json({ message: 'Error al cargar datos del entrenador' });
  }
}

async function crearServicio(req, res) {
  try {
    const {
      title,
      modality = 'Presencial',
      location = 'Nuevo Chimbote',
      duration_min = 60,
      price,
    } = req.body;

    const numericPrice = Number(String(price).replace(/[^\d.]/g, ''));
    const cleanLocation = String(location || 'Nuevo Chimbote').trim();

    if (!title?.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Nombre y tarifa válida son obligatorios' });
    }

    const id_profesional = await ensureProfesionalRecord(req.user.id_usuario);

    await query(
      `UPDATE profesionales SET ubicacion = $1 WHERE id_profesional = $2`,
      [cleanLocation, id_profesional]
    );

    const created = await query(
      `INSERT INTO servicios (id_profesional, nombre_servicio, descripcion, precio, duracion_min, tipo_servicio)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id_servicio, nombre_servicio AS title, tipo_servicio AS modality, duracion_min, precio`,
      [
        id_profesional,
        title.trim(),
        `Servicio ${modality} en ${cleanLocation} [Ubicación: ${cleanLocation}]`,
        numericPrice,
        Number(duration_min) || 60,
        modality,
      ]
    );

    return res.status(201).json({
      service: {
        ...created[0],
        location: cleanLocation,
      },
    });
  } catch (err) {
    console.error('❌ Error al crear servicio:', err);
    return res.status(500).json({ message: 'Error al guardar el servicio' });
  }
}

async function registrarProgresoCliente(req, res) {
  try {
    const { client, peso, cintura, grasa_corporal, fecha } = req.body;

    if (!client?.trim() || !peso) {
      return res.status(400).json({ message: 'Cliente y peso son obligatorios' });
    }

    const users = await query(
      `SELECT id_usuario, nombre, correo
       FROM usuarios
       WHERE LOWER(correo) = LOWER($1) OR LOWER(nombre) = LOWER($1)
       LIMIT 1`,
      [client.trim()]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'No se encontró un usuario registrado con ese nombre o correo',
      });
    }

    const targetUser = users[0];

    const created = await query(
      `INSERT INTO medidas_corporales (id_usuario, peso, cintura, grasa_corporal, fecha)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE))
       RETURNING id_medida, peso, cintura, grasa_corporal, fecha`,
      [
        targetUser.id_usuario,
        Number(peso),
        cintura ? Number(cintura) : null,
        grasa_corporal ? Number(grasa_corporal) : null,
        fecha || null,
      ]
    );

    return res.status(201).json({
      message: 'Medidas registradas al cliente',
      record: {
        ...created[0],
        client_name: targetUser.nombre,
        client_email: targetUser.correo,
      },
    });
  } catch (err) {
    console.error('❌ Error al registrar progreso del cliente:', err);
    return res.status(500).json({ message: 'Error al guardar las medidas del cliente' });
  }
}

module.exports = {
  listar,
  obtenerPorId,
  resumen,
  crearServicio,
  registrarProgresoCliente,
};
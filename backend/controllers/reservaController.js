const { query } = require('../models/dbModel');

async function crear(req, res) {
  try {
    const id_usuario = req.user.id_usuario;
    const { id_servicio, fecha, hora, metodo_pago } = req.body;

    if (!id_servicio || !fecha || !hora) {
      return res.status(400).json({ message: 'id_servicio, fecha y hora son obligatorios' });
    }

    const servicio = await query(
      'SELECT id_servicio, precio FROM servicios WHERE id_servicio = $1',
      [id_servicio]
    );

    if (servicio.length === 0) {
      return res.status(404).json({ message: 'Servicio no encontrado' });
    }

    const monto = servicio[0].precio;

    const result = await query(
      `INSERT INTO reservas (id_usuario, id_servicio, fecha, hora, metodo_pago, monto, estado)
       VALUES ($1, $2, $3, $4, $5, $6, 'pendiente')
       RETURNING *`,
      [id_usuario, id_servicio, fecha, hora, metodo_pago || null, monto]
    );

    return res.status(201).json({
      message: 'Reserva creada correctamente',
      reserva: result[0],
    });
  } catch (err) {
    console.error('❌ Error al crear reserva:', err);
    return res.status(500).json({ message: 'Error al crear la reserva' });
  }
}

async function listarMias(req, res) {
  try {
    const id_usuario = req.user.id_usuario;

    const reservas = await query(
      `SELECT 
        r.id_reserva,
        r.fecha,
        r.hora,
        r.estado,
        r.metodo_pago,
        r.monto,
        s.nombre_servicio,
        s.duracion_min,
        u.nombre AS nombre_profesional,
        p.especialidad
       FROM reservas r
       INNER JOIN servicios s ON s.id_servicio = r.id_servicio
       INNER JOIN profesionales p ON p.id_profesional = s.id_profesional
       INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
       WHERE r.id_usuario = $1
       ORDER BY r.fecha DESC, r.hora DESC`,
      [id_usuario]
    );

    return res.json(reservas);
  } catch (err) {
    console.error('❌ Error al listar reservas:', err);
    return res.status(500).json({ message: 'Error al listar reservas' });
  }
}

async function cambiarEstado(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const { id_usuario, tipo_usuario } = req.user;

    const estadosPermitidos = ['pendiente', 'confirmada', 'cancelada', 'completada'];
    if (!estadosPermitidos.includes(estado)) {
      return res.status(400).json({ message: 'Estado no válido' });
    }

    const rows = await query(
      `SELECT r.id_reserva, r.id_usuario, p.id_usuario AS id_usuario_profesional
       FROM reservas r
       INNER JOIN servicios s ON s.id_servicio = r.id_servicio
       INNER JOIN profesionales p ON p.id_profesional = s.id_profesional
       WHERE r.id_reserva = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    const info = rows[0];
    const autorizado =
      info.id_usuario === id_usuario ||
      info.id_usuario_profesional === id_usuario ||
      tipo_usuario === 'admin';

    if (!autorizado) {
      return res.status(403).json({ message: 'No tienes permiso para cambiar esta reserva' });
    }

    const result = await query(
      `UPDATE reservas
       SET estado = $1
       WHERE id_reserva = $2
       RETURNING *`,
      [estado, id]
    );

    return res.json({
      message: 'Estado actualizado',
      reserva: result[0],
    });
  } catch (err) {
    console.error('❌ Error al cambiar estado:', err);
    return res.status(500).json({ message: 'Error al actualizar estado' });
  }
}

module.exports = { crear, listarMias, cambiarEstado };
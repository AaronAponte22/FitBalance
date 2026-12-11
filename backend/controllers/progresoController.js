const { query } = require('../models/dbModel');

async function listarMedidas(req, res) {
  try {
    const id_usuario = req.user.id_usuario;

    const medidas = await query(
      `SELECT *
       FROM medidas_corporales
       WHERE id_usuario = $1
       ORDER BY fecha DESC, id_medida DESC`,
      [id_usuario]
    );

    return res.json(medidas);
  } catch (err) {
    console.error('❌ Error al listar medidas:', err);
    return res.status(500).json({ message: 'Error al listar medidas' });
  }
}

async function agregarMedida(req, res) {
  try {
    const id_usuario = req.user.id_usuario;
    const { peso, cintura, cadera, brazo, muslo, grasa_corporal, masa_muscular, fecha } = req.body;

    if (!peso) {
      return res.status(400).json({ message: 'El peso es obligatorio' });
    }

    const result = await query(
      `INSERT INTO medidas_corporales 
        (id_usuario, peso, cintura, cadera, brazo, muslo, grasa_corporal, masa_muscular, fecha)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::date, CURRENT_DATE))
       RETURNING *`,
      [
        id_usuario,
        peso,
        cintura ?? null,
        cadera ?? null,
        brazo ?? null,
        muslo ?? null,
        grasa_corporal ?? null,
        masa_muscular ?? null,
        fecha || null,
      ]
    );

    return res.status(201).json({
      message: 'Medida registrada correctamente',
      medida: result[0],
    });
  } catch (err) {
    console.error('❌ Error al agregar medida:', err);
    return res.status(500).json({ message: 'Error al registrar medida' });
  }
}

async function listarEntrenamientos(req, res) {
  try {
    const id_usuario = req.user.id_usuario;

    const entrenamientos = await query(
      `SELECT 
        re.id_registro,
        re.fecha,
        re.series_realizadas,
        re.repeticiones_realizadas,
        re.peso_utilizado,
        e.nombre AS nombre_ejercicio,
        e.grupo_muscular,
        r.nombre_rutina
       FROM registro_entrenamiento re
       INNER JOIN rutina_ejercicios rej ON rej.id_rutina_ejercicio = re.id_rutina_ejercicio
       INNER JOIN ejercicios e ON e.id_ejercicio = rej.id_ejercicio
       INNER JOIN rutinas r ON r.id_rutina = rej.id_rutina
       WHERE re.id_usuario = $1
       ORDER BY re.fecha DESC, re.id_registro DESC
       LIMIT 50`,
      [id_usuario]
    );

    return res.json(entrenamientos);
  } catch (err) {
    console.error('❌ Error al listar entrenamientos:', err);
    return res.status(500).json({ message: 'Error al listar entrenamientos' });
  }
}

module.exports = { listarMedidas, agregarMedida, listarEntrenamientos };
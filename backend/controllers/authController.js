const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../models/dbModel');

function getSecret() {
  return process.env.JWT_SECRET;
}

function signToken(user) {
  return jwt.sign(
    {
      id_usuario: user.id_usuario,
      nombre: user.nombre,
      correo: user.correo,
      tipo_usuario: user.tipo_usuario,
    },
    getSecret(),
    { expiresIn: '7d' }
  );
}

async function register(req, res) {
  try {
    const { nombre, correo, password, tipo_usuario } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({ message: 'Nombre, correo y contraseña requeridos' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.status(400).json({ message: 'Correo inválido' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres' });
    }

    const existing = await query(
      'SELECT id_usuario FROM usuarios WHERE LOWER(correo) = LOWER($1)',
      [correo]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: 'El correo ya está registrado' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rol = tipo_usuario === 'profesional' ? 'profesional' : 'usuario';

    const result = await query(
      `INSERT INTO usuarios (nombre, correo, password, tipo_usuario)
       VALUES ($1, $2, $3, $4)
       RETURNING id_usuario, nombre, correo, tipo_usuario, foto`,
      [nombre.trim(), correo.trim().toLowerCase(), passwordHash, rol]
    );

    const user = result[0];

    if (rol === 'profesional') {
      await query(
        `INSERT INTO profesionales (id_usuario, especialidad, modalidad)
         VALUES ($1, 'Entrenamiento personal', 'presencial')`,
        [user.id_usuario]
      );
    }

    const token = signToken(user);

    return res.status(201).json({
      message: 'Usuario registrado correctamente',
      user,
      token,
    });
  } catch (err) {
    console.error('❌ Error en register:', err);
    return res.status(500).json({ message: 'Error al registrar usuario' });
  }
}

async function login(req, res) {
  try {
    const { correo, password } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ message: 'Correo y contraseña requeridos' });
    }

    const users = await query(
      `SELECT id_usuario, nombre, correo, password, tipo_usuario, foto
       FROM usuarios
       WHERE LOWER(correo) = LOWER($1)`,
      [correo]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const user = users[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const token = signToken(user);
    const { password: _, ...safeUser } = user;

    return res.json({
      message: 'Inicio de sesión exitoso',
      user: safeUser,
      token,
    });
  } catch (err) {
    console.error('❌ Error en login:', err);
    return res.status(500).json({ message: 'Error al iniciar sesión' });
  }
}

async function me(req, res) {
  try {
    const users = await query(
      'SELECT id_usuario, nombre, correo, tipo_usuario, foto FROM usuarios WHERE id_usuario = $1',
      [req.user.id_usuario]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    return res.json(users[0]);
  } catch (err) {
    console.error('❌ Error en me:', err);
    return res.status(500).json({ message: 'Error al obtener perfil' });
  }
}

async function actualizarFoto(req, res) {
  try {
    const { foto } = req.body;
    const id_usuario = req.user.id_usuario;

    if (!foto || typeof foto !== 'string' || !foto.startsWith('data:image/')) {
      return res.status(400).json({ message: 'Debes seleccionar una imagen válida' });
    }

    if (foto.length > 3_500_000) {
      return res.status(400).json({ message: 'La imagen es muy pesada (máx. ~2.5 MB)' });
    }

    const updated = await query(
      `UPDATE usuarios
       SET foto = $1
       WHERE id_usuario = $2
       RETURNING id_usuario, nombre, correo, tipo_usuario, foto`,
      [foto, id_usuario]
    );

    if (updated.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    return res.json({
      message: 'Foto de perfil actualizada',
      user: updated[0],
    });
  } catch (err) {
    console.error('❌ Error al actualizar foto:', err);
    return res.status(500).json({ message: 'Error al guardar la foto de perfil' });
  }
}

module.exports = { register, login, me, actualizarFoto };